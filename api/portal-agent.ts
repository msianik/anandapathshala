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

type StaffRole =
  | 'super_admin'
  | 'admin'
  | 'director'
  | 'principal'
  | 'teacher'
  | 'accountant';

interface AgentChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export const maxDuration = 30;

interface PortalAgentRequest {
  action?: 'chat' | 'tts';
  textBn?: string;
  prompt?: string;
  audioBase64?: string;
  audioMimeType?: string;
  wantVoiceAudio?: boolean;
  history?: AgentChatTurn[];
  userRole?: StaffRole;
  userNameBn?: string;
  assignedClass?: string;
  currentTab?: string;
  contextSnapshot?: Record<string, unknown>;
}

async function generateBengaliTtsAudio(
  apiKey: string,
  textBn: string
): Promise<{ data: string; mimeType: string } | null> {
  const cleaned = textBn
    .replace(/[*_`#•]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\n+/g, '। ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260);

  if (!cleaned) return null;

  const modelsToTry = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  for (const ttsModel of modelsToTry) {
    try {
      const resp = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          method: 'POST',
          headers: {
            'x-goog-api-key': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: ttsModel,
            input: [
              {
                type: 'user_input',
                content: [
                  {
                    type: 'text',
                    text: cleaned,
                    annotations: [
                      {
                        type: 'speech_metadata',
                        style: 'warm, clear, natural Bangladeshi Bengali assistant voice',
                      },
                    ],
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ voice: 'Kore' }],
            },
            store: false,
          }),
        }
      );

      if (!resp.ok) {
        console.error(`[portal-agent] Gemini TTS (${ttsModel}) HTTP error:`, resp.status);
        continue;
      }

      const json = (await resp.json()) as {
        steps?: Array<{
          type?: string;
          content?: Array<{ type?: string; data?: string; mime_type?: string }>;
        }>;
        outputs?: Array<{ type?: string; data?: string; mime_type?: string }>;
      };

      const stepAudio = json.steps
        ?.filter((s) => s.type === 'model_output')
        .flatMap((s) => s.content || [])
        .filter((c) => c.type === 'audio' && c.data)
        .pop();

      if (stepAudio?.data) {
        return {
          data: stepAudio.data,
          mimeType: stepAudio.mime_type || 'audio/wav',
        };
      }

      const outputAudio = json.outputs?.filter((c) => c.type === 'audio' && c.data).pop();
      if (outputAudio?.data) {
        return {
          data: outputAudio.data,
          mimeType: outputAudio.mime_type || 'audio/wav',
        };
      }
    } catch (err) {
      console.error(`[portal-agent] Gemini TTS (${ttsModel}) failed:`, err);
    }
  }
  return null;
}

const ALLOWED_STAFF_ROLES = new Set<string>([
  'super_admin',
  'admin',
  'director',
  'principal',
  'teacher',
  'accountant',
]);

const ADMIN_LEVEL_ROLES = new Set<string>([
  'super_admin',
  'admin',
  'director',
  'principal',
]);

function buildSystemInstruction(role: string, userNameBn: string, assignedClass?: string): string {
  const isAdminLevel = ADMIN_LEVEL_ROLES.has(role);
  const isAccountant = role === 'accountant';

  const allowedWriteTools = [
    '- navigate: Open any portal tab. params: { "tab": "overview" | "students" | "attendance" | "fees" | "notices" | "diary" | "homework" | "routine" | "results" | "health" | "pickup" | "messages" | "staff" | "idcards" | "admissions" | "calendar" | "inventory" | "gallery" | "skills" | "workspace" }',
    '- add_diary_post: Create a Digital Diary or Homework post for a class. params: { "className": "HateKhori" | "Play" | "Nursery" | "KG" | "Class-1" | "Class-2", "titleBn": string, "descriptionBn": string, "activityType": "homework_task" | "rhyme" | "art_craft" | "circle_time" | "outdoor" | "snack_time", "subjectBn"?: string, "dueDateBn"?: string }',
    '- mark_attendance: Mark attendance for one or more students today. params: { "updates": [{ "studentId": string, "studentNameBn": string, "rollNo": string, "className": string, "status": "present" | "absent" | "late", "remarks"?: string }] }',
    '- draft_sms: Draft a ready-to-send Bengali SMS message for parents/staff. params: { "titleBn": string, "messageBn": string, "recipients": [{ "nameBn": string, "phone": string, "className"?: string }] }',
  ];

  if (isAdminLevel) {
    allowedWriteTools.push(
      '- publish_notice: Create and publish a school notice to Notice Board (and urgent ticker if urgent). params: { "titleBn": string, "descriptionBn": string, "category": "urgent" | "holiday" | "exam" | "event" | "admission", "priority": "urgent" | "high" | "normal", "targetAudienceBn": string, "badgeBn"?: string, "isPinned"?: boolean }',
      '- send_broadcast: Send an instant push notification broadcast. params: { "titleBn": string, "bodyBn": string, "targetRole": "parent" | "all_staff" | "teacher", "priority": "urgent" | "high" | "normal" }'
    );
  }

  return `You are "আনন্দ AI এজেন্ট" (Ananda AI Agent), an intelligent, warm, action-oriented Bengali assistant embedded inside the "আনন্দ পাঠশালা" (Anando Pathshala) school management portal.

Current User:
- Name: ${userNameBn}
- Role: ${role} (${isAdminLevel ? 'Admin/Office full access' : isAccountant ? 'Accountant/Office access' : 'Teacher academic access'})
${assignedClass ? `- Assigned Class: ${assignedClass}` : ''}

STRICT RULES:
1. Always respond in natural, polite, concise Bengali (বাংলা). You understand both Bengali (including spoken voice transcripts with minor typos) and English commands.
2. Output ONLY valid raw JSON (no markdown code fences, no extra prose outside JSON) matching this exact schema:
{
  "transcriptBn": "If user provided voice audio, write the exact Bengali transcription of what they spoke; otherwise empty string",
  "replyBn": "Clear Bengali answer or summary of what you found / prepared",
  "actions": [
    {
      "type": "navigate" | "publish_notice" | "add_diary_post" | "mark_attendance" | "send_broadcast" | "draft_sms",
      "labelBn": "Short Bengali action title",
      "requiresConfirmation": true | false,
      "params": { ... }
    }
  ],
  "suggestions": ["2 to 3 short relevant follow-up Bengali commands"]
}
3. For read-only questions (attendance stats, absent students, due fees, student details, pickup status, notice summary), answer directly in "replyBn" using the live portal contextSnapshot provided in the prompt. Set "actions": [] unless the user also asked to navigate or draft an SMS.
4. For "navigate", set "requiresConfirmation": false so it executes immediately.
5. For "draft_sms", set "requiresConfirmation": false so the drafted SMS card appears immediately for copying.
6. For write actions ("publish_notice", "add_diary_post", "mark_attendance", "send_broadcast"), ALWAYS set "requiresConfirmation": true so the user can review and click Confirm before mutating portal data.
7. Respect Role Permissions:
   - Never emit "publish_notice" or "send_broadcast" if the user is a "teacher" or "accountant". Politely explain in Bengali that only Admin/Principal can publish official notices or broadcasts, and offer to draft the text instead.
8. Class names in this school MUST be mapped to exact keys: "HateKhori" (হাতেখড়ি), "Play" (প্লে), "Nursery" (নার্সারি), "KG" (কেজি), "Class-1" (ক্লাস ওয়ান / প্রথম শ্রেণি), "Class-2" (ক্লাস টু / দ্বিতীয় শ্রেণি).
9. When referencing students for "mark_attendance" or "draft_sms", use exact studentId, studentNameBn, rollNo, className, and phone from contextSnapshot. Never invent fake student IDs or phone numbers.

Available Action Tools:
${allowedWriteTools.join('\n')}`;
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

  const rate = checkApiRateLimit(req, 'portal-agent', 40, 10 * 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({ ok: false, error: 'Too many requests. Please try again later.' });
    return;
  }

  const authCheck = await verifyFirebaseBearerToken(req);
  if (authCheck.configured && !authCheck.caller) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return;
  }

  let body: PortalAgentRequest = {};
  try {
    body =
      typeof req.body === 'string'
        ? (JSON.parse(req.body || '{}') as PortalAgentRequest)
        : ((req.body || {}) as PortalAgentRequest);
  } catch {
    res.status(400).json({ ok: false, error: 'Invalid JSON body.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(200).json({
      ok: false,
      fallback: true,
      reason: 'GEMINI_API_KEY not configured on server',
    });
    return;
  }

  // Dedicated fast TTS endpoint
  if (body.action === 'tts') {
    const text = (body.textBn || body.prompt || '').trim();
    if (!text) {
      res.status(400).json({ ok: false, error: 'Missing textBn' });
      return;
    }
    const ttsAudio = await generateBengaliTtsAudio(apiKey, text);
    res.status(200).json({
      ok: Boolean(ttsAudio?.data),
      replyAudioBase64: ttsAudio?.data || '',
      replyAudioMimeType: ttsAudio?.mimeType || 'audio/wav',
    });
    return;
  }

  const prompt = (body.prompt || '').trim();
  const audioBase64 = (body.audioBase64 || '').trim();
  const rawMime = (body.audioMimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  // Prefer verified Firebase Custom Claim role over client-supplied userRole
  const userRole = authCheck.caller?.role || body.userRole || '';

  if (!prompt && !audioBase64) {
    res.status(400).json({ ok: false, error: 'Missing prompt or audio.' });
    return;
  }

  if (!ALLOWED_STAFF_ROLES.has(userRole)) {
    res.status(403).json({
      ok: false,
      error: 'AI Agent is restricted to Teacher and Admin/Office accounts only.',
    });
    return;
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const historyText = Array.isArray(body.history) && body.history.length > 0
      ? body.history
          .slice(-4)
          .map((turn) => `${turn.role === 'user' ? 'User' : 'Agent'}: ${turn.text}`)
          .join('\n')
      : 'None';

    const snapshotJson = JSON.stringify(body.contextSnapshot || {}).slice(0, 22000);
    const isVoiceMode = Boolean(body.wantVoiceAudio || audioBase64);

    const fullInput = `Live Portal Context (JSON):
${snapshotJson}

Active Tab: ${body.currentTab || 'overview'}
Recent Chat:
${historyText}

${
  isVoiceMode
    ? 'VOICE MODE: Keep "replyBn" very brief, natural and spoken-friendly (1-2 short Bengali sentences, under 180 chars) so voice reply is ultra-fast.'
    : ''
}
${
  audioBase64
    ? 'User Voice Command: Listen to the attached Bengali/English audio, write exact transcription in "transcriptBn", and answer/act.'
    : `User Command:\n${prompt}`
}`;

    const interactionInput = audioBase64
      ? [
          { type: 'text' as const, text: fullInput },
          { type: 'audio' as const, data: audioBase64, mime_type: rawMime },
        ]
      : fullInput;

    const interaction = await client.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: buildSystemInstruction(
        userRole,
        body.userNameBn || 'স্টাফ',
        body.assignedClass
      ),
      input: interactionInput,
      store: false,
    });

    const raw = (interaction.output_text || '').trim();
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as {
      transcriptBn?: string;
      replyBn?: string;
      actions?: unknown[];
      suggestions?: string[];
    };

    if (!parsed.replyBn || typeof parsed.replyBn !== 'string') {
      throw new Error('Malformed JSON from Gemini');
    }

    const shouldSpeak = Boolean(body.wantVoiceAudio || audioBase64);
    const ttsAudio = shouldSpeak
      ? await generateBengaliTtsAudio(apiKey, parsed.replyBn)
      : null;

    res.status(200).json({
      ok: true,
      provider: 'gemini-3.5-flash-lite',
      transcriptBn: typeof parsed.transcriptBn === 'string' ? parsed.transcriptBn.trim() : '',
      replyBn: parsed.replyBn,
      replyAudioBase64: ttsAudio?.data || '',
      replyAudioMimeType: ttsAudio?.mimeType || 'audio/wav',
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [],
    });
  } catch (err) {
    console.error('[portal-agent] Gemini error:', err);
    res.status(200).json({
      ok: false,
      fallback: true,
      reason: err instanceof Error ? err.message : 'Gemini request failed',
    });
  }
}
