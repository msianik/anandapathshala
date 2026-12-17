import { GoogleGenAI } from '@google/genai';
import {
  applyApiCors,
  checkApiRateLimit,
  verifyFirebaseBearerToken,
} from './_security';

declare const process: {
  env: Record<string, string | undefined>;
};

interface VercelReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

interface IncomingErrorReport {
  type?: string;
  message?: string;
  stack?: string;
  componentStack?: string;
  url?: string;
  pathname?: string;
  portalHint?: string;
  appVersion?: string;
  userAgent?: string;
  online?: boolean;
  isCacheOrChunkError?: boolean;
  autoHealAttempted?: boolean;
  autoHealSucceeded?: boolean;
  timestamp?: string;
}

interface AgentDiagnosis {
  severity: 'critical' | 'high' | 'medium' | 'low';
  summaryBn: string;
  probableCauseBn: string;
  suggestedFixBn: string;
  affectedArea: string;
}

// Warm-instance in-memory deduplication to prevent notification storms
const recentAlerts = new Map<string, number>();
const DEDUP_WINDOW_MS = 5 * 60_000;

function shouldSkipDuplicate(fingerprint: string): boolean {
  const now = Date.now();
  const prev = recentAlerts.get(fingerprint);
  if (prev && now - prev < DEDUP_WINDOW_MS) {
    return true;
  }
  recentAlerts.set(fingerprint, now);
  if (recentAlerts.size > 200) {
    for (const [key, ts] of recentAlerts.entries()) {
      if (now - ts >= DEDUP_WINDOW_MS) recentAlerts.delete(key);
    }
  }
  return false;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fallbackDiagnosis(report: IncomingErrorReport): AgentDiagnosis {
  if (report.isCacheOrChunkError) {
    return {
      severity: 'high',
      summaryBn: 'নতুন আপডেটের পর পুরোনো ক্যাশ বা JS চাঙ্ক লোড ব্যর্থ হয়েছে।',
      probableCauseBn:
        'PWA সার্ভিস ওয়ার্কার বা ব্রাউজার ক্যাশে পুরোনো index.html আটকে থাকার কারণে নতুন বিল্ডের JS/CSS ফাইল পাওয়া যায়নি।',
      suggestedFixBn:
        'Vercel ডিপ্লয়মেন্টে index.html-এ Cache-Control: no-cache নিশ্চিত করুন এবং public/version.json-এর ভার্সন আপডেট করুন।',
      affectedArea: report.portalHint || 'Frontend PWA / Routing',
    };
  }
  return {
    severity: 'high',
    summaryBn: 'পোর্টালে একটি অপ্রত্যাশিত রানটাইম এরর শনাক্ত হয়েছে।',
    probableCauseBn: report.message?.slice(0, 240) || 'অজানা জাভাস্ক্রিপ্ট ত্রুটি।',
    suggestedFixBn:
      'নিচের Stack Trace ও Component Stack দেখে সংশ্লিষ্ট কম্পোনেন্টে null-check বা এরর হ্যান্ডলিং যোগ করুন।',
    affectedArea: report.portalHint || report.pathname || 'Unknown Portal',
  };
}

async function diagnoseWithGemini(report: IncomingErrorReport): Promise<AgentDiagnosis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return fallbackDiagnosis(report);
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const prompt = `Analyze this production frontend error from "Anando Pathshala" (React 19 + Vite PWA + Firebase + Vercel) and respond ONLY with a valid JSON object matching this schema:
{
  "severity": "critical" | "high" | "medium" | "low",
  "summaryBn": "1 short Bengali sentence explaining what broke",
  "probableCauseBn": "1-2 concise Bengali sentences explaining the likely root cause",
  "suggestedFixBn": "1-2 actionable Bengali sentences for the developer on what to fix in code/config",
  "affectedArea": "Short area name (e.g. Admin Portal / Fee Module / PWA Cache)"
}

Error Payload:
- Type: ${report.type || 'unknown'}
- Portal: ${report.portalHint || 'unknown'}
- Path: ${report.pathname || '/'}
- App Version: ${report.appVersion || 'unknown'}
- Is Cache/Chunk Error: ${Boolean(report.isCacheOrChunkError)}
- Auto-Heal Attempted: ${Boolean(report.autoHealAttempted)}
- Message: ${report.message || 'N/A'}
- Stack: ${(report.stack || 'N/A').slice(0, 1500)}
- Component Stack: ${(report.componentStack || 'N/A').slice(0, 800)}`;

    const interaction = await client.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a senior reliability & self-healing monitoring agent for a school portal. Output strictly raw JSON with no markdown fences.',
      input: prompt,
      store: false,
    });

    const raw = (interaction.output_text || '').trim();
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Partial<AgentDiagnosis>;

    if (parsed.summaryBn && parsed.probableCauseBn && parsed.suggestedFixBn) {
      return {
        severity:
          parsed.severity && ['critical', 'high', 'medium', 'low'].includes(parsed.severity)
            ? parsed.severity
            : 'high',
        summaryBn: parsed.summaryBn,
        probableCauseBn: parsed.probableCauseBn,
        suggestedFixBn: parsed.suggestedFixBn,
        affectedArea: parsed.affectedArea || report.portalHint || 'Anando Pathshala',
      };
    }
  } catch (err) {
    console.error('[error-agent] Gemini diagnosis failed, using fallback:', err);
  }

  return fallbackDiagnosis(report);
}

async function sendEmailAlert(
  report: IncomingErrorReport,
  diagnosis: AgentDiagnosis
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL_TO;
  const from = process.env.ALERT_EMAIL_FROM || 'Anando Pathshala Agent <onboarding@resend.dev>';

  if (!apiKey || !to) {
    return { sent: false, reason: 'RESEND_API_KEY or ALERT_EMAIL_TO not configured' };
  }

  const subject = `[${diagnosis.severity.toUpperCase()}] আনন্দ পাঠশালা Alert: ${diagnosis.affectedArea}`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;">
      <div style="background: #065f46; color: #ffffff; padding: 18px 22px;">
        <h2 style="margin: 0; font-size: 18px;">⚠️ আনন্দ পাঠশালা — Self-Healing Agent Alert</h2>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Severity: <strong>${escapeHtml(diagnosis.severity.toUpperCase())}</strong> • ${escapeHtml(diagnosis.affectedArea)}</p>
      </div>
      <div style="padding: 20px 22px; background: #ffffff; color: #0f172a; line-height: 1.6;">
        <p style="margin-top: 0;"><strong>সারসংক্ষেপ:</strong> ${escapeHtml(diagnosis.summaryBn)}</p>
        <p><strong>সম্ভাব্য কারণ:</strong> ${escapeHtml(diagnosis.probableCauseBn)}</p>
        <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 12px 14px; border-radius: 6px; margin: 14px 0;">
          <strong>AI প্রস্তাবিত সমাধান:</strong><br/>
          ${escapeHtml(diagnosis.suggestedFixBn)}
        </div>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
        <p style="font-size: 13px; margin: 4px 0;"><strong>Portal:</strong> ${escapeHtml(report.portalHint || 'Unknown')}</p>
        <p style="font-size: 13px; margin: 4px 0;"><strong>URL:</strong> ${escapeHtml(report.url || 'N/A')}</p>
        <p style="font-size: 13px; margin: 4px 0;"><strong>Auto-Heal Attempted:</strong> ${report.autoHealAttempted ? 'Yes (Reload failed to clear)' : 'No'}</p>
        <p style="font-size: 13px; margin: 4px 0;"><strong>Version:</strong> ${escapeHtml(report.appVersion || 'N/A')} • <strong>Time:</strong> ${escapeHtml(report.timestamp || new Date().toISOString())}</p>
        <p style="font-size: 13px; margin: 12px 0 4px;"><strong>Raw Error:</strong></p>
        <pre style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 8px; font-size: 12px; overflow-x: auto; white-space: pre-wrap;">${escapeHtml(report.message || 'N/A')}\n\n${escapeHtml((report.stack || '').slice(0, 1800))}</pre>
      </div>
    </div>
  `;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: to.split(',').map((addr) => addr.trim()).filter(Boolean),
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    return { sent: false, reason: `Resend HTTP ${response.status}: ${errText.slice(0, 160)}` };
  }

  return { sent: true };
}

async function sendWhatsAppAlert(
  report: IncomingErrorReport,
  diagnosis: AgentDiagnosis
): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = process.env.WHATSAPP_ALERT_TO;

  if (!token || !phoneNumberId || !to) {
    return {
      sent: false,
      reason: 'WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, or WHATSAPP_ALERT_TO not configured',
    };
  }

  const textBody = [
    `⚠️ *আনন্দ পাঠশালা Alert (${diagnosis.severity.toUpperCase()})*`,
    `📍 *এলাকা:* ${diagnosis.affectedArea}`,
    `🔗 *পেজ:* ${report.pathname || '/'}`,
    `🛠️ *অটো-রিকভারি:* ${report.autoHealAttempted ? 'চেষ্টা করা হয়েছিল (ব্যর্থ)' : 'প্রযোজ্য নয়'}`,
    `📌 *সমস্যা:* ${diagnosis.summaryBn}`,
    `💡 *সমাধান:* ${diagnosis.suggestedFixBn}`,
  ].join('\n');

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: to.replace(/[^\d]/g, ''),
        type: 'text',
        text: {
          preview_url: false,
          body: textBody.slice(0, 1000),
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    return { sent: false, reason: `WhatsApp HTTP ${response.status}: ${errText.slice(0, 160)}` };
  }

  return { sent: true };
}

async function sendWebhookAlert(
  report: IncomingErrorReport,
  diagnosis: AgentDiagnosis
): Promise<{ sent: boolean; reason?: string }> {
  const webhookUrl = process.env.ALERT_WEBHOOK_URL;
  if (!webhookUrl) {
    return { sent: false, reason: 'ALERT_WEBHOOK_URL not configured' };
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: 'ananda-pathshala-self-healing-agent',
      diagnosis,
      report,
    }),
  });

  if (!response.ok) {
    return { sent: false, reason: `Webhook HTTP ${response.status}` };
  }
  return { sent: true };
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const originAllowed = applyApiCors(req, res);

  if (req.method === 'OPTIONS') {
    res.status(originAllowed ? 204 : 403).end();
    return;
  }

  if (!originAllowed) {
    res.status(403).json({ ok: false, error: 'Origin not allowed.' });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed. Use POST.' });
    return;
  }

  const rate = checkApiRateLimit(req, 'error-agent', 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({ ok: false, error: 'Rate limit exceeded.' });
    return;
  }

  const body: IncomingErrorReport =
    typeof req.body === 'string'
      ? (JSON.parse(req.body || '{}') as IncomingErrorReport)
      : ((req.body || {}) as IncomingErrorReport);

  if (!body.message) {
    res.status(400).json({ ok: false, error: 'Missing error message.' });
    return;
  }

  if (body.type === 'manual_test') {
    const authCheck = await verifyFirebaseBearerToken(req);
    if (authCheck.configured && (!authCheck.caller || !authCheck.caller.isAdmin)) {
      res.status(403).json({ ok: false, error: 'Admin authentication required for manual test alerts.' });
      return;
    }
  }

  const fingerprint = `${body.type || 'err'}|${body.message.slice(0, 140)}|${body.pathname || '/'}`;
  if (body.type !== 'manual_test' && shouldSkipDuplicate(fingerprint)) {
    res.status(200).json({ ok: true, deduplicated: true });
    return;
  }

  const diagnosis = await diagnoseWithGemini(body);

  const [emailResult, whatsappResult, webhookResult] = await Promise.allSettled([
    sendEmailAlert(body, diagnosis),
    sendWhatsAppAlert(body, diagnosis),
    sendWebhookAlert(body, diagnosis),
  ]);

  res.status(200).json({
    ok: true,
    deduplicated: false,
    diagnosis,
    channels: {
      email:
        emailResult.status === 'fulfilled'
          ? emailResult.value
          : { sent: false, reason: String(emailResult.reason) },
      whatsapp:
        whatsappResult.status === 'fulfilled'
          ? whatsappResult.value
          : { sent: false, reason: String(whatsappResult.reason) },
      webhook:
        webhookResult.status === 'fulfilled'
          ? webhookResult.value
          : { sent: false, reason: String(webhookResult.reason) },
    },
  });
}
