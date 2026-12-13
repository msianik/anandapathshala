import { GoogleGenAI } from '@google/genai';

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

interface KidsBondhuRequest {
  prompt?: string;
  audioBase64?: string;
  audioMimeType?: string;
  wantVoiceAudio?: boolean;
  history?: KidsChatTurn[];
  studentNameBn?: string;
  className?: string;
}

async function generateKidsBengaliTts(
  apiKey: string,
  textBn: string
): Promise<{ data: string; mimeType: string } | null> {
  const cleaned = textBn
    .replace(/\*\*/g, '')
    .replace(/[🎒🌟🎵📖✨😊🎉🌈🍎🐶🐱🎈🎤]/g, '')
    .replace(/\n+/g, '। ')
    .trim()
    .slice(0, 460);

  if (!cleaned) return null;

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
          model: 'gemini-3.8-flash-lite-tts',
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
      console.error('[kids-bondhu] Gemini TTS HTTP error:', resp.status);
      return null;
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
    console.error('[kids-bondhu] Gemini TTS failed:', err);
  }
  return null;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed. Use POST.' });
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

  const prompt = (body.prompt || '').trim();
  const audioBase64 = (body.audioBase64 || '').trim();
  const rawMime = (body.audioMimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';

  if (!prompt && !audioBase64) {
    res.status(400).json({ ok: false, error: 'Missing prompt or audio.' });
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

  const studentContext = body.studentNameBn
    ? `শিক্ষার্থীর নাম: ${body.studentNameBn}${body.className ? ` (শ্রেণি: ${body.className})` : ''}।`
    : '';

  const systemInstruction = `তুমি 'আনন্দ পাঠশালা' স্কুলের আদরের, নিরাপদ ও বন্ধুসুলভ AI শিক্ষক বন্ধু (আনন্দ AI বন্ধু)।
${studentContext}
তোমার কাজ:
1. ছোট বাচ্চাদের পড়াশোনা (বাংলা বর্ণমালা, ইংরেজি, গণিত, ছড়া, মজার গল্প, সাধারণ জ্ঞান, ভালো অভ্যাস) এবং অভিভাবকদের স্কুল-সংক্রান্ত সাধারণ প্রশ্নে সহজ, কোমল, প্রাণবন্ত ও আনন্দদায়ক বাংলায় ১ থেকে ৩ বাক্যে উত্তর দাও।
2. তোমার বলার ধরন হবে স্নেহময়, শিশু-বান্ধব ও উৎসাহদায়ক (কখনোই কর্কশ নয়)।
3. কখনোই অনুপযুক্ত, ভীতিকর, সহিংস বা বড়দের বিষয় নিয়ে কথা বলবে না। তোমার কোনো অ্যাডমিন, ফাইল বা সিস্টেম অ্যাক্সেস নেই।
4. শুধুমাত্র বৈধ raw JSON (কোনো markdown fence ছাড়া) রিটার্ন করো:
{
  "transcriptBn": "যদি ভয়েস অডিও দেওয়া হয় তবে যা বলা হয়েছে তার সঠিক বাংলা ট্রান্সক্রিপশন, নাহলে খালি স্ট্রিং",
  "replyBn": "সহজ ও আনন্দদায়ক বাংলায় ১-৩ বাক্যের উত্তর"
}`;

  try {
    const client = new GoogleGenAI({ apiKey });
    const historyText =
      Array.isArray(body.history) && body.history.length > 0
        ? body.history
            .slice(-6)
            .map((t) => `${t.role === 'user' ? 'শিশু/অভিভাবক' : 'আনন্দ AI বন্ধু'}: ${t.text}`)
            .join('\n')
        : 'নেই';

    const textPrompt = `সাম্প্রতিক কথোপকথন:\n${historyText}\n\n${
      audioBase64
        ? 'সংযুক্ত ভয়েস অডিওটি মনোযোগ দিয়ে শুনে "transcriptBn"-এ বাংলায় লেখো এবং "replyBn"-এ আদরের সাথে উত্তর দাও।'
        : `প্রশ্ন:\n${prompt}`
    }`;

    const interactionInput = audioBase64
      ? [
          { type: 'text' as const, text: textPrompt },
          { type: 'audio' as const, data: audioBase64, mime_type: rawMime },
        ]
      : textPrompt;

    const interaction = await client.interactions.create({
      model: 'gemini-4-hydrogen',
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
    try {
      const parsed = JSON.parse(cleaned) as { transcriptBn?: string; replyBn?: string };
      transcriptBn = typeof parsed.transcriptBn === 'string' ? parsed.transcriptBn.trim() : '';
      replyBn = typeof parsed.replyBn === 'string' ? parsed.replyBn.trim() : '';
    } catch {
      replyBn = cleaned;
    }

    if (!replyBn) {
      throw new Error('Empty reply from Gemini');
    }

    const shouldSpeak = Boolean(body.wantVoiceAudio || audioBase64);
    const ttsAudio = shouldSpeak ? await generateKidsBengaliTts(apiKey, replyBn) : null;

    res.status(200).json({
      ok: true,
      transcriptBn,
      replyBn,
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
