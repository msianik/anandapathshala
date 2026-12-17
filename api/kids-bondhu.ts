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

interface KidsChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export const maxDuration = 30;

interface KidsBondhuRequest {
  action?: 'greet' | 'chat' | 'tts';
  textBn?: string;
  prompt?: string;
  audioBase64?: string;
  audioMimeType?: string;
  wantVoiceAudio?: boolean;
  history?: KidsChatTurn[];
  studentNameBn?: string;
  className?: string;
  parentPortalContext?: Record<string, unknown>;
}

async function generateKidsBengaliTts(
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
                        style:
                          'cheerful, warm, gentle, playful child-friendly Bangladeshi Bengali teacher friend',
                      },
                    ],
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ voice: 'Puck' }],
            },
            store: false,
          }),
        }
      );

      if (!resp.ok) {
        console.error(`[kids-bondhu] Gemini TTS (${ttsModel}) HTTP error:`, resp.status);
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
      console.error(`[kids-bondhu] Gemini TTS (${ttsModel}) failed:`, err);
    }
  }
  return null;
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

  const rate = checkApiRateLimit(req, 'kids-bondhu', 40, 10 * 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({ ok: false, errorBn: 'অনেক বেশি অনুরোধ পাঠানো হয়েছে, একটু পর আবার চেষ্টা করো!' });
    return;
  }

  const authCheck = await verifyFirebaseBearerToken(req);
  if (authCheck.configured && !authCheck.caller) {
    res.status(401).json({ ok: false, errorBn: 'এই ফিচারটি ব্যবহার করতে পোর্টালে লগইন করুন।' });
    return;
  }

  let body: KidsBondhuRequest = {};
  try {
    body =
      typeof req.body === 'string'
        ? (JSON.parse(req.body || '{}') as KidsBondhuRequest)
        : ((req.body || {}) as KidsBondhuRequest);
  } catch {
    res.status(400).json({ ok: false, error: 'Invalid JSON body.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(200).json({
      ok: false,
      errorBn: 'সার্ভারে GEMINI_API_KEY কনফিগার করা নেই।',
    });
    return;
  }

  // Fast dedicated TTS endpoint for guaranteed Bengali voice playback
  if (body.action === 'tts') {
    const text = (body.textBn || body.prompt || '').trim();
    if (!text) {
      res.status(400).json({ ok: false, error: 'Missing textBn' });
      return;
    }
    const ttsAudio = await generateKidsBengaliTts(apiKey, text);
    res.status(200).json({
      ok: Boolean(ttsAudio?.data),
      replyAudioBase64: ttsAudio?.data || '',
      replyAudioMimeType: ttsAudio?.mimeType || 'audio/wav',
    });
    return;
  }

  // Fast direct greeting TTS mode: Salam + Student's full name + "তুমি কেমন আছো?"
  if (body.action === 'greet') {
    const fullName = (body.studentNameBn || '').trim();
    const greetText = fullName
      ? `আসসালামু আলাইকুম ${fullName}, তুমি কেমন আছো?`
      : 'আসসালামু আলাইকুম ছোট্ট বন্ধু, তুমি কেমন আছো?';
    const ttsAudio = await generateKidsBengaliTts(apiKey, greetText);
    res.status(200).json({
      ok: true,
      replyBn: greetText,
      replyAudioBase64: ttsAudio?.data || '',
      replyAudioMimeType: ttsAudio?.mimeType || 'audio/wav',
    });
    return;
  }

  const prompt = (body.prompt || '').trim();
  const audioBase64 = (body.audioBase64 || '').trim();
  const rawMime = (body.audioMimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';

  if (!prompt && !audioBase64) {
    res.status(400).json({ ok: false, error: 'Missing prompt or audio.' });
    return;
  }

  const studentContext = body.studentNameBn
    ? `শিক্ষার্থীর নাম: ${body.studentNameBn}${body.className ? ` (শ্রেণি: ${body.className})` : ''}।`
    : '';

  const systemInstruction = `তুমি 'আনন্দ পাঠশালা' স্কুলের আদরের, নিরাপদ ও বন্ধুসুলভ AI শিক্ষক বন্ধু (আনন্দ AI বন্ধু)।
${studentContext}
তোমার কাজ:
1. ছোট বাচ্চাদের পড়াশোনা (বাংলা বর্ণমালা, ইংরেজি, গণিত, ছড়া, মজার গল্প, সাধারণ জ্ঞান, ভালো অভ্যাস) শেখাতে সহজ, কোমল ও আনন্দদায়ক বাংলায় সাহায্য করো।
2. অভিভাবক বা শিক্ষার্থী যদি তাদের নিজের পোর্টালের কোনো তথ্য জানতে চায় — যেমন সন্তানের আজকের হাজিরা, বকেয়া বা পরিশোধিত টিউশন ফি, আজকের হোমওয়ার্ক ও ডিজিটাল ডায়েরি, ক্লাস রুটিন, আসন্ন ছুটি বা পরীক্ষার ক্যালেন্ডার, স্কুলের নোটিশ, পিকআপ স্ট্যাটাস, দক্ষতা মূল্যায়ন, বা সন্তানের স্বাস্থ্য/প্রোফাইল তথ্য — তাহলে নিচে দেওয়া "Parent Portal Context" থেকে একদম সঠিক তথ্য খুঁজে বের করে সংক্ষেপে ও স্পষ্ট বাংলায় উত্তর দাও।
3. উত্তর সাধারণত ১ থেকে ৪ বাক্যের মধ্যে রাখো যাতে শুনতে ও পড়তে সহজ হয় (তালিকা থাকলে পরিষ্কারভাবে বলো)।
4. যদি অভিভাবক বা শিক্ষার্থী কোনো নির্দিষ্ট পেজ/মডিউল খুলতে বলে (যেমন: "ফি পেজে যাও", "রুটিন দেখাও", "ডায়েরি খোলো"), তাহলে "navigateTab"-এ সঠিক ট্যাব নাম দাও (allowed: "overview", "fees", "diary", "homework", "routine", "calendar", "results", "health", "pickup", "messages", "notices", "skills")।
5. কখনোই অনুপযুক্ত, ভীতিকর বা বড়দের বিষয় নিয়ে কথা বলবে না। কখনোই ভুল তথ্য বা কাল্পনিক সংখ্যা বানাবে না—ডেটা না থাকলে বিনয়ের সাথে জানাবে। তোমার কোনো ডেটা পরিবর্তন বা অ্যাডমিন অ্যাক্সেস নেই (শুধুমাত্র তথ্য দেখা ও বলা)।
6. শুধুমাত্র বৈধ raw JSON (কোনো markdown fence ছাড়া) রিটার্ন করো:
{
  "transcriptBn": "যদি ভয়েস অডিও দেওয়া হয় তবে যা বলা হয়েছে তার সঠিক বাংলা ট্রান্সক্রিপশন, নাহলে খালি স্ট্রিং",
  "replyBn": "সহজ, সঠিক ও আনন্দদায়ক বাংলায় উত্তর",
  "navigateTab": ""
}`;

  try {
    const client = new GoogleGenAI({ apiKey });
    const historyText =
      Array.isArray(body.history) && body.history.length > 0
        ? body.history
            .slice(-4)
            .map((t) => `${t.role === 'user' ? 'শিশু/অভিভাবক' : 'আনন্দ AI বন্ধু'}: ${t.text}`)
            .join('\n')
        : 'নেই';

    const portalContextJson = body.parentPortalContext
      ? JSON.stringify(body.parentPortalContext).slice(0, 12000)
      : '{}';

    const isVoiceMode = Boolean(body.wantVoiceAudio || audioBase64);

    const textPrompt = `Parent Portal Context:
${portalContextJson}

সাম্প্রতিক কথা:
${historyText}

${isVoiceMode ? 'ভয়েস মোড: উত্তর খুব সংক্ষিপ্ত ও মিষ্টি রাখো (১-২টি ছোট বাক্য, সর্বোচ্চ ১৮০ অক্ষর)।' : ''}
${
  audioBase64
    ? 'সংযুক্ত ভয়েস অডিও শুনে "transcriptBn"-এ বাংলায় লেখো এবং "replyBn"-এ আদরের সাথে উত্তর দাও।'
    : `প্রশ্ন:\n${prompt}`
}`;

    const interactionInput = audioBase64
      ? [
          { type: 'text' as const, text: textPrompt },
          { type: 'audio' as const, data: audioBase64, mime_type: rawMime },
        ]
      : textPrompt;

    const interaction = await client.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: systemInstruction,
      input: interactionInput,
      store: false,
    });

    const raw = (interaction.output_text || '').trim();
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    let transcriptBn = '';
    let replyBn = '';
    let navigateTab = '';
    try {
      const parsed = JSON.parse(cleaned) as {
        transcriptBn?: string;
        replyBn?: string;
        navigateTab?: string;
      };
      transcriptBn = typeof parsed.transcriptBn === 'string' ? parsed.transcriptBn.trim() : '';
      replyBn = typeof parsed.replyBn === 'string' ? parsed.replyBn.trim() : '';
      navigateTab = typeof parsed.navigateTab === 'string' ? parsed.navigateTab.trim() : '';
    } catch {
      replyBn = cleaned;
    }

    if (!replyBn) {
      throw new Error('Empty reply from Gemini');
    }

    const ALLOWED_PARENT_TABS = new Set([
      'overview',
      'fees',
      'diary',
      'homework',
      'routine',
      'calendar',
      'results',
      'health',
      'pickup',
      'messages',
      'notices',
      'skills',
    ]);
    const safeTab = ALLOWED_PARENT_TABS.has(navigateTab) ? navigateTab : '';

    const shouldSpeak = Boolean(body.wantVoiceAudio || audioBase64);
    const ttsAudio = shouldSpeak ? await generateKidsBengaliTts(apiKey, replyBn) : null;

    res.status(200).json({
      ok: true,
      transcriptBn,
      replyBn,
      navigateTab: safeTab,
      replyAudioBase64: ttsAudio?.data || '',
      replyAudioMimeType: ttsAudio?.mimeType || 'audio/wav',
    });
  } catch (err) {
    console.error('[kids-bondhu] Error:', err);
    res.status(200).json({
      ok: false,
      errorBn: 'এই মুহূর্তে উত্তর দেওয়া যায়নি, একটু পর আবার বলো!',
    });
  }
}
