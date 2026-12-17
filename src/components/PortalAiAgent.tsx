import React, { useState, useRef, useEffect, useCallback } from 'react';
import { getAuthorizedJsonHeaders } from '../lib/firebase';
import {
  Sparkles,
  Mic,
  MicOff,
  Send,
  X,
  Volume2,
  VolumeX,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Navigation,
  Megaphone,
  BookOpen,
  ClipboardCheck,
  Bell,
  MessageSquareText,
  Loader2,
} from 'lucide-react';
import {
  ActivityPost,
  AttendanceRecord,
  FcmNotification,
  FeeInvoice,
  PickupEvent,
  PortalAccount,
  SchoolClass,
  SchoolNotice,
  Student,
  UserRole,
} from '../types/school';
import {
  CLASS_LABELS_BN,
  PortalAgentAction,
  PortalAgentMessage,
  TAB_LABELS_BN,
  canAccessPortalAiAgent,
  getTodayBnDate,
  isAdminLevelAgentRole,
  runPortalAgentAudioCommand,
  runPortalAgentCommand,
  toBnDigits,
} from '../utils/portalAgentEngine';

interface PortalAiAgentProps {
  students: Student[];
  invoices: FeeInvoice[];
  attendanceRecords: AttendanceRecord[];
  notices: SchoolNotice[];
  activityPosts: ActivityPost[];
  pickupLogs: PickupEvent[];
  currentRole: UserRole;
  loggedInAccount: PortalAccount | null;
  currentTab: string;
  onNavigateTab: (tab: string) => void;
  onPublishNotice: (notice: SchoolNotice) => void;
  onAddPost: (post: ActivityPost) => void;
  onUpdateAttendance: (records: AttendanceRecord[]) => void;
  onSendBroadcastNotification: (notif: FcmNotification) => void;
}

function getSpeechRecognitionCtor(): (new () => any) | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function formatNowTimeBn(): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return 'এখন';
  }
}

function renderFormattedText(text: string): React.ReactNode {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <div key={lineIdx} className={line.trim() === '' ? 'h-1' : 'leading-relaxed'}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-bold text-slate-950">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </div>
    );
  });
}

function speakBengali(text: string, onStart?: () => void, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const cleaned = text
      .replace(/\*\*/g, '')
      .replace(/[📊💰🎓🔔🎉✅❌⏰•🎤]/g, '')
      .replace(/\n+/g, '। ')
      .slice(0, 420);
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = 'bn-BD';
    utterance.rate = 1.02;
    const voices = window.speechSynthesis.getVoices();
    const bnVoice =
      voices.find((v) => v.lang.toLowerCase().includes('bn-bd')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
    if (bnVoice) utterance.voice = bnVoice;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}

export const PortalAiAgent: React.FC<PortalAiAgentProps> = ({
  students,
  invoices,
  attendanceRecords,
  notices,
  activityPosts,
  pickupLogs,
  currentRole,
  loggedInAccount,
  currentTab,
  onNavigateTab,
  onPublishNotice,
  onAddPost,
  onUpdateAttendance,
  onSendBroadcastNotification,
}) => {
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [messagesVisible, setMessagesVisible] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pendingVoiceReplay, setPendingVoiceReplay] = useState<{
    text: string;
    audioBase64?: string;
    mimeType?: string;
  } | null>(null);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'speech' | 'recorder' | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
  const [copiedActionId, setCopiedActionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<PortalAgentMessage[]>([]);

  const isAdmin = isAdminLevelAgentRole(currentRole);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const cancelRecordingRef = useRef<boolean>(false);
  const preferMediaRecorderRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const unlockAudioElement = useCallback(() => {
    try {
      if (!audioPlayerRef.current) {
        audioPlayerRef.current = new Audio();
      }
      audioPlayerRef.current.onplay = null;
      audioPlayerRef.current.onended = null;
      audioPlayerRef.current.onerror = null;
      // Tiny silent wav unlocks audio playback on desktop/mobile browsers inside user click
      audioPlayerRef.current.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = audioPlayerRef.current.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {}
  }, []);

  const stopAllAudio = useCallback(() => {
    try {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {}
    setIsSpeaking(false);
  }, []);

  const playVoiceReply = useCallback(
    async (replyBn: string, audioBase64?: string, mimeType = 'audio/wav') => {
      stopAllAudio();
      setPendingVoiceReplay(null);

      let finalAudioBase64 = audioBase64;
      let finalMimeType = mimeType;

      // If inline TTS was empty, fetch dedicated fast Gemini Bengali TTS right away!
      if (!finalAudioBase64 && replyBn) {
        try {
          const ttsResp = await fetch('/api/portal-agent', {
            method: 'POST',
            headers: await getAuthorizedJsonHeaders(),
            body: JSON.stringify({ action: 'tts', textBn: replyBn }),
          });
          const ttsJson = (await ttsResp.json()) as {
            ok?: boolean;
            replyAudioBase64?: string;
            replyAudioMimeType?: string;
          };
          if (ttsJson.ok && ttsJson.replyAudioBase64) {
            finalAudioBase64 = ttsJson.replyAudioBase64;
            finalMimeType = ttsJson.replyAudioMimeType || 'audio/wav';
          }
        } catch {}
      }

      // 1. Prefer real Gemini Bengali WAV audio when available
      if (finalAudioBase64) {
        try {
          if (!audioPlayerRef.current) {
            audioPlayerRef.current = new Audio();
          }
          const player = audioPlayerRef.current;
          player.src = `data:${finalMimeType};base64,${finalAudioBase64}`;
          player.onplay = () => setIsSpeaking(true);
          player.onended = () => setIsSpeaking(false);
          player.onerror = () => {
            setIsSpeaking(false);
            setPendingVoiceReplay({ text: replyBn, audioBase64: finalAudioBase64, mimeType: finalMimeType });
          };
          await player.play();
          setIsSpeaking(true);
          return;
        } catch {
          setIsSpeaking(false);
          setPendingVoiceReplay({ text: replyBn, audioBase64: finalAudioBase64, mimeType: finalMimeType });
          return;
        }
      }

      // 2. Fallback to browser SpeechSynthesis (if Bengali voice exists)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        const hasBn = voices.some((v) => v.lang.toLowerCase().startsWith('bn'));
        if (hasBn) {
          speakBengali(
            replyBn,
            () => setIsSpeaking(true),
            () => setIsSpeaking(false)
          );
          return;
        }
      }

      // 3. Final safety net: never silently vanish — show replay/text pill
      setPendingVoiceReplay({ text: replyBn });
    },
    [stopAllAudio]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isListening, voiceError]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsInputOpen((prev) => {
          const next = !prev;
          if (next) {
            setMessagesVisible(true);
            window.setTimeout(() => inputRef.current?.focus(), 60);
          }
          return next;
        });
      } else if (e.key === 'Escape') {
        setIsInputOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stopMediaStream = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          cancelRecordingRef.current = true;
          mediaRecorderRef.current.stop();
        }
        stopMediaStream();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {}
    };
  }, [stopMediaStream]);

  const executeAction = useCallback(
    (action: PortalAgentAction): { ok: boolean; noteBn: string } => {
      const p = action.params || {};

      if (action.type === 'navigate') {
        const tab = String(p.tab || 'overview');
        onNavigateTab(tab);
        return {
          ok: true,
          noteBn: `${TAB_LABELS_BN[tab] || tab} খোলা হয়েছে`,
        };
      }

      if (action.type === 'publish_notice') {
        if (!isAdmin) {
          return { ok: false, noteBn: 'নোটিশ পাবলিশের অনুমতি নেই' };
        }
        const newNotice: SchoolNotice = {
          id: `notice-ai-${Date.now()}`,
          titleBn: p.titleBn || 'আনন্দ পাঠশালা — গুরুত্বপূর্ণ নোটিশ',
          category: (['urgent', 'admission', 'event', 'exam', 'holiday'].includes(p.category)
            ? p.category
            : 'urgent') as SchoolNotice['category'],
          dateBn: getTodayBnDate(),
          priority: (['urgent', 'high', 'normal'].includes(p.priority)
            ? p.priority
            : 'high') as SchoolNotice['priority'],
          badgeBn: p.badgeBn || 'AI নোটিশ',
          targetAudienceBn: p.targetAudienceBn || 'সকল শিক্ষার্থী ও অভিভাবক',
          descriptionBn: p.descriptionBn || '',
          isPinned: Boolean(p.isPinned),
          createdAt: new Date().toISOString(),
        };
        onPublishNotice(newNotice);
        return { ok: true, noteBn: 'নোটিশ বোর্ডে পাবলিশ হয়েছে' };
      }

      if (action.type === 'add_diary_post') {
        const className = (p.className || loggedInAccount?.assignedClass || 'Nursery') as SchoolClass;
        const isHw = p.activityType === 'homework_task';
        const post: ActivityPost = {
          id: `diary-ai-${Date.now()}`,
          className,
          titleBn: p.titleBn || `${CLASS_LABELS_BN[className] || className} — আজকের ডায়েরি`,
          dateStr: getTodayBnDate(),
          timeStr: formatNowTimeBn(),
          activityType: p.activityType || 'homework_task',
          mood: 'joyful',
          teacherNameBn: loggedInAccount?.nameBn || 'শ্রেণি শিক্ষক',
          descriptionBn: p.descriptionBn || '',
          illustrationTheme: isHw ? 'story' : 'painting',
          homeworkTask: isHw
            ? {
                subjectBn: p.subjectBn || 'সমন্বিত পাঠ',
                dueDateBn: p.dueDateBn || 'আগামী ক্লাস',
              }
            : undefined,
          likes: 0,
          comments: [],
        };
        onAddPost(post);
        return {
          ok: true,
          noteBn: `${CLASS_LABELS_BN[className] || className} ডায়েরিতে পোস্ট হয়েছে`,
        };
      }

      if (action.type === 'mark_attendance') {
        const updates: Array<Record<string, any>> = Array.isArray(p.updates) ? p.updates : [];
        if (updates.length === 0) {
          return { ok: false, noteBn: 'আপডেট করার মতো শিক্ষার্থী পাওয়া যায়নি' };
        }
        const todayIso = new Date().toISOString().slice(0, 10);
        const updatedMap = new Map<string, AttendanceRecord>();
        attendanceRecords.forEach((rec) => updatedMap.set(rec.studentId, rec));

        let applied = 0;
        for (const u of updates) {
          const st =
            students.find((s) => s.id === u.studentId) ||
            students.find((s) => s.nameBn === u.studentNameBn);
          if (!st) continue;
          const status = (['present', 'absent', 'late'].includes(u.status)
            ? u.status
            : 'present') as AttendanceRecord['status'];
          updatedMap.set(st.id, {
            studentId: st.id,
            studentNameBn: st.nameBn,
            rollNo: st.rollNo,
            className: st.className,
            status,
            dateStr: todayIso,
            checkInTime: status !== 'absent' ? formatNowTimeBn() : undefined,
            remarks: u.remarks || 'AI এজেন্টের মাধ্যমে আপডেটকৃত',
            checkInMethod: 'manual',
          });
          applied++;
        }

        if (applied === 0) {
          return { ok: false, noteBn: 'শিক্ষার্থী শনাক্ত করা যায়নি' };
        }
        onUpdateAttendance(Array.from(updatedMap.values()));
        return {
          ok: true,
          noteBn: `${toBnDigits(applied)} জনের হাজিরা আপডেট হয়েছে`,
        };
      }

      if (action.type === 'send_broadcast') {
        if (!isAdmin) {
          return { ok: false, noteBn: 'ব্রডকাস্ট পাঠানোর অনুমতি নেই' };
        }
        const notif: FcmNotification = {
          id: `fcm-ai-${Date.now()}`,
          type: 'broadcast_announcement',
          priority: (['urgent', 'high', 'normal'].includes(p.priority)
            ? p.priority
            : 'high') as FcmNotification['priority'],
          titleBn: p.titleBn || '🔔 আনন্দ পাঠশালা — ঘোষণা',
          bodyBn: p.bodyBn || '',
          targetRole: (['parent', 'all_staff', 'teacher'].includes(p.targetRole)
            ? p.targetRole
            : 'parent') as FcmNotification['targetRole'],
          studentOrApplicantNameBn: 'সকল শিক্ষার্থী ও অভিভাবক',
          className: 'Nursery',
          guardianNameBn: loggedInAccount?.nameBn || 'অ্যাডমিন',
          timestamp: 'এইমাত্র (AI Agent)',
          read: false,
          actionTab: 'overview',
          fcmMessageId: `ai-broadcast-${Date.now()}`,
        };
        onSendBroadcastNotification(notif);
        return { ok: true, noteBn: 'পুশ ব্রডকাস্ট পাঠানো হয়েছে' };
      }

      if (action.type === 'draft_sms') {
        return { ok: true, noteBn: 'SMS ড্রাফট প্রস্তুত' };
      }

      return { ok: false, noteBn: 'অজানা অ্যাকশন' };
    },
    [
      attendanceRecords,
      isAdmin,
      loggedInAccount,
      onAddPost,
      onNavigateTab,
      onPublishNotice,
      onSendBroadcastNotification,
      onUpdateAttendance,
      students,
    ]
  );

  const handleSendCommand = useCallback(
    async (rawText: string, viaVoice = false) => {
      const prompt = rawText.trim();
      if (!prompt || !loggedInAccount || isLoading) return;

      setInputText('');
      setVoiceError(null);
      if (!viaVoice) {
        setMessagesVisible(true);
      }

      const userMsg: PortalAgentMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text: prompt,
        timestamp: formatNowTimeBn(),
        viaVoice,
      };

      const historyPayload = messages
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const result = await runPortalAgentCommand(
          prompt,
          historyPayload,
          {
            students,
            invoices,
            attendanceRecords,
            notices,
            activityPosts,
            pickupLogs,
            currentRole,
            loggedInAccount,
            currentTab,
          },
          viaVoice || voiceReplyEnabled
        );

        const processedActions: PortalAgentAction[] = result.actions.map((act) => {
          if (!act.requiresConfirmation) {
            const exec = executeAction(act);
            return {
              ...act,
              status: exec.ok ? 'executed' : 'failed',
              resultNoteBn: exec.noteBn,
            };
          }
          return act;
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            text: result.replyBn,
            timestamp: formatNowTimeBn(),
            provider: result.provider,
            actions: processedActions,
          },
        ]);

        // Voice command ALWAYS answers by voice (using Gemini Bengali TTS audio!)
        if (viaVoice || voiceReplyEnabled) {
          playVoiceReply(result.replyBn, result.replyAudioBase64, result.replyAudioMimeType);
        }
        if (viaVoice && processedActions.some((a) => a.requiresConfirmation)) {
          setMessagesVisible(true);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: 'দুঃখিত, কমান্ডটি প্রসেস করা যায়নি। আবার চেষ্টা করুন।',
            timestamp: formatNowTimeBn(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [
      activityPosts,
      attendanceRecords,
      currentRole,
      currentTab,
      executeAction,
      invoices,
      isLoading,
      loggedInAccount,
      messages,
      notices,
      pickupLogs,
      students,
      voiceReplyEnabled,
    ]
  );

  const handleSendAudioCommand = useCallback(
    async (audioBlob: Blob, mimeType: string) => {
      if (!loggedInAccount || isLoading) return;
      setVoiceError(null);
      setIsLoading(true);

      const placeholderId = `usr-voice-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: placeholderId,
          role: 'user',
          text: '🎤 ভয়েস কমান্ড...',
          timestamp: formatNowTimeBn(),
          viaVoice: true,
        },
      ]);

      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const res = String(reader.result || '');
            const commaIdx = res.indexOf(',');
            resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
          };
          reader.onerror = reject;
          reader.readAsDataURL(audioBlob);
        });

        const historyPayload = messages
          .slice(-6)
          .map((m) => ({ role: m.role, text: m.text }));

        const result = await runPortalAgentAudioCommand(base64, mimeType, historyPayload, {
          students,
          invoices,
          attendanceRecords,
          notices,
          activityPosts,
          pickupLogs,
          currentRole,
          loggedInAccount,
          currentTab,
        });

        if (result.errorBn) {
          setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
          setVoiceError(result.errorBn);
          return;
        }

        const spokenText = result.transcriptBn || '🎤 বাংলা ভয়েস কমান্ড';
        const processedActions: PortalAgentAction[] = result.actions.map((act) => {
          if (!act.requiresConfirmation) {
            const exec = executeAction(act);
            return {
              ...act,
              status: exec.ok ? 'executed' : 'failed',
              resultNoteBn: exec.noteBn,
            };
          }
          return act;
        });

        setMessages((prev) => [
          ...prev.map((m) => (m.id === placeholderId ? { ...m, text: spokenText } : m)),
          {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            text: result.replyBn,
            timestamp: formatNowTimeBn(),
            provider: result.provider,
            actions: processedActions,
          },
        ]);

        // Voice command answers directly in natural Gemini Bengali voice
        playVoiceReply(result.replyBn, result.replyAudioBase64, result.replyAudioMimeType);
        if (processedActions.some((a) => a.requiresConfirmation)) {
          setMessagesVisible(true);
        }
      } catch {
        setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
        setVoiceError('ভয়েস অডিও প্রসেস করা যায়নি। আবার চেষ্টা করুন।');
      } finally {
        setIsLoading(false);
      }
    },
    [
      activityPosts,
      attendanceRecords,
      currentRole,
      currentTab,
      executeAction,
      invoices,
      isLoading,
      loggedInAccount,
      messages,
      notices,
      pickupLogs,
      students,
      voiceReplyEnabled,
    ]
  );

  const startMediaRecorderVoice = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError('এই ব্রাউজারে মাইক্রোফোন সাপোর্ট নেই।');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        preferredTypes.find((t) => {
          try {
            return MediaRecorder.isTypeSupported(t);
          } catch {
            return false;
          }
        }) || '';

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime, audioBitsPerSecond: 16000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 16000 });

      audioChunksRef.current = [];
      cancelRecordingRef.current = false;

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const wasCancelled = cancelRecordingRef.current;
        const chunks = audioChunksRef.current;
        const mime = recorder.mimeType || supportedMime || 'audio/webm';
        stopMediaStream();
        setIsListening(false);
        setVoiceMode(null);
        setRecordSeconds(0);

        if (!wasCancelled && chunks.length > 0) {
          const blob = new Blob(chunks, { type: mime });
          if (blob.size > 400) {
            handleSendAudioCommand(blob, mime);
          } else {
            setVoiceError('অডিও খুব ছোট ছিল। আবার বলুন।');
          }
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
      setVoiceMode('recorder');
      setRecordSeconds(0);
      setVoiceError(null);

      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 24) {
            try {
              recorder.stop();
            } catch {}
          }
          return s + 1;
        });
      }, 1000);
    } catch (err: any) {
      stopMediaStream();
      setIsListening(false);
      setVoiceMode(null);
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setVoiceError('মাইক্রোফোনের অনুমতি (Allow) চালু করুন।');
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setVoiceError('কোনো মাইক্রোফোন পাওয়া যায়নি।');
      } else {
        setVoiceError('মাইক্রোফোন চালু করা যায়নি।');
      }
    }
  }, [handleSendAudioCommand, stopMediaStream]);

  const stopVoiceCapture = (cancel = false) => {
    if (!cancel) {
      unlockAudioElement();
    }
    if (voiceMode === 'recorder') {
      cancelRecordingRef.current = cancel;
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        } else {
          stopMediaStream();
          setIsListening(false);
          setVoiceMode(null);
        }
      } catch {
        stopMediaStream();
        setIsListening(false);
        setVoiceMode(null);
      }
      return;
    }

    try {
      if (cancel) {
        recognitionRef.current?.abort?.();
      } else {
        recognitionRef.current?.stop?.();
      }
    } catch {}
    setIsListening(false);
    setVoiceMode(null);
  };

  const toggleVoiceListening = () => {
    if (isListening) {
      stopVoiceCapture(false);
      return;
    }

    stopAllAudio();
    unlockAudioElement();
    setPendingVoiceReplay(null);
    setVoiceError(null);
    setLiveTranscript('');
    // Keep text messages hidden in voice-only mode unless user explicitly opened text mode
    if (!isInputOpen) {
      setMessagesVisible(false);
    }

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor || preferMediaRecorderRef.current) {
      startMediaRecorderVoice();
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'bn-BD';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let finalCaptured = '';
      let switchedToRecorder = false;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceMode('speech');
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalText += piece;
          } else {
            interim += piece;
          }
        }
        if (finalText) {
          finalCaptured = `${finalCaptured} ${finalText}`.trim();
        }
        setLiveTranscript((finalCaptured || interim).trim());
      };

      recognition.onerror = (event: any) => {
        const errCode = String(event?.error || '');
        if (
          errCode === 'network' ||
          errCode === 'service-not-allowed' ||
          errCode === 'language-not-supported' ||
          errCode === 'audio-capture'
        ) {
          switchedToRecorder = true;
          preferMediaRecorderRef.current = true;
          setIsListening(false);
          setVoiceMode(null);
          setLiveTranscript('');
          startMediaRecorderVoice();
          return;
        }

        setIsListening(false);
        setVoiceMode(null);
        setLiveTranscript('');
        if (errCode === 'not-allowed') {
          setVoiceError('মাইক্রোফোনের অনুমতি (Allow) চালু করুন।');
        } else if (errCode === 'no-speech') {
          setVoiceError('কোনো কথা শোনা যায়নি। আবার বলুন।');
        } else if (errCode !== 'aborted') {
          switchedToRecorder = true;
          preferMediaRecorderRef.current = true;
          startMediaRecorderVoice();
        }
      };

      recognition.onend = () => {
        if (switchedToRecorder) return;
        setIsListening(false);
        setVoiceMode(null);
        const spoken = finalCaptured.trim();
        setLiveTranscript('');
        if (spoken) {
          handleSendCommand(spoken, true);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      preferMediaRecorderRef.current = true;
      startMediaRecorderVoice();
    }
  };

  const handleConfirmAction = (messageId: string, actionId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.actions) return msg;
        return {
          ...msg,
          actions: msg.actions.map((act) => {
            if (act.id !== actionId || act.status !== 'pending') return act;
            const res = executeAction(act);
            return {
              ...act,
              status: res.ok ? 'executed' : 'failed',
              resultNoteBn: res.noteBn,
            };
          }),
        };
      })
    );
  };

  const handleCancelAction = (messageId: string, actionId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.actions) return msg;
        return {
          ...msg,
          actions: msg.actions.map((act) =>
            act.id === actionId
              ? { ...act, status: 'cancelled', resultNoteBn: 'বাতিল হয়েছে' }
              : act
          ),
        };
      })
    );
  };

  const handleCopySms = (actionId: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedActionId(actionId);
    window.setTimeout(() => setCopiedActionId(null), 2000);
  };

  // Strictly restrict to Teachers & Admin/Office staff
  if (!canAccessPortalAiAgent(currentRole, loggedInAccount)) {
    return null;
  }

  const hasFloatingFeed =
    (messagesVisible && messages.length > 0) ||
    isLoading ||
    isListening ||
    isSpeaking ||
    Boolean(pendingVoiceReplay) ||
    Boolean(voiceError);

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-3 sm:right-5 z-40 flex flex-col items-end gap-1.5 max-w-[calc(100vw-1.5rem)] sm:max-w-[300px] pointer-events-none">
      {/* Floating Message Bubbles Stack (Right-aligned, small text, only shown when Agent is clicked) */}
      {hasFloatingFeed && (
        <div className="w-full max-h-[52vh] overflow-y-auto flex flex-col items-end gap-1.5 pr-0.5 pointer-events-auto no-scrollbar">
          {/* Tiny floating voice/close icons when text messages are visible */}
          {messagesVisible && messages.length > 0 && (
            <div className="flex justify-end gap-1 sticky top-0 z-10">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceReplyEnabled;
                  setVoiceReplyEnabled(next);
                  if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    setIsSpeaking(false);
                  }
                }}
                title={voiceReplyEnabled ? 'ভয়েস উত্তর বন্ধ' : 'ভয়েস উত্তর চালু'}
                className={`p-1 rounded-full backdrop-blur-md border shadow-xs transition cursor-pointer ${
                  voiceReplyEnabled
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-white/90 text-slate-600 border-slate-200 hover:bg-white'
                }`}
              >
                {voiceReplyEnabled ? <Volume2 className="w-2.5 h-2.5" /> : <VolumeX className="w-2.5 h-2.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessagesVisible(false);
                  setIsInputOpen(false);
                  setVoiceError(null);
                  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    setIsSpeaking(false);
                  }
                }}
                title="লুকান"
                className="p-1 rounded-full bg-white/90 hover:bg-rose-50 text-slate-600 hover:text-rose-600 backdrop-blur-md border border-slate-200 shadow-xs transition cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          )}

          {/* Individual Right-Aligned Compact Floating Message Bubbles */}
          {messagesVisible &&
            messages.map((msg) => (
              <div key={msg.id} className="w-full flex flex-col items-end">
                <div
                  className={`max-w-[94%] rounded-2xl px-2.5 py-1.5 text-[11px] leading-snug text-right shadow-md backdrop-blur-md ${
                    msg.role === 'user'
                      ? 'bg-emerald-700/95 text-white rounded-br-sm border border-emerald-500/40'
                      : 'bg-white/95 text-slate-800 rounded-br-sm border border-slate-200/90'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="font-medium">{msg.text}</div>
                  ) : (
                    <div className="space-y-0.5">{renderFormattedText(msg.text)}</div>
                  )}

                  {/* Compact Action Preview / Confirmation inside the floating bubble */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-1.5 space-y-1.5 text-left">
                      {msg.actions.map((act) => (
                        <div
                          key={act.id}
                          className={`rounded-xl border p-2 text-[10px] ${
                            act.status === 'executed'
                              ? 'bg-emerald-50 border-emerald-200'
                              : act.status === 'cancelled'
                              ? 'bg-slate-100 border-slate-200 opacity-75'
                              : act.status === 'failed'
                              ? 'bg-rose-50 border-rose-200'
                              : 'bg-amber-50/90 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            <div className="flex items-center gap-1 font-bold text-slate-800">
                              {act.type === 'navigate' && <Navigation className="w-3 h-3 text-emerald-600" />}
                              {act.type === 'publish_notice' && <Megaphone className="w-3 h-3 text-amber-600" />}
                              {act.type === 'add_diary_post' && <BookOpen className="w-3 h-3 text-teal-600" />}
                              {act.type === 'mark_attendance' && <ClipboardCheck className="w-3 h-3 text-indigo-600" />}
                              {act.type === 'send_broadcast' && <Bell className="w-3 h-3 text-rose-600" />}
                              {act.type === 'draft_sms' && <MessageSquareText className="w-3 h-3 text-cyan-600" />}
                              <span>{act.labelBn}</span>
                            </div>
                            {act.status === 'executed' && (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            )}
                            {act.status === 'cancelled' && (
                              <XCircle className="w-3 h-3 text-slate-500 shrink-0" />
                            )}
                          </div>

                          {act.type === 'publish_notice' && (
                            <div className="bg-white/90 rounded-lg p-1.5 border border-amber-200/70 space-y-0.5 text-slate-700">
                              <div className="font-bold text-slate-900">{act.params.titleBn}</div>
                              <div>{act.params.descriptionBn}</div>
                            </div>
                          )}

                          {act.type === 'add_diary_post' && (
                            <div className="bg-white/90 rounded-lg p-1.5 border border-amber-200/70 space-y-0.5 text-slate-700">
                              <div className="font-bold text-slate-900">
                                {CLASS_LABELS_BN[act.params.className] || act.params.className} — {act.params.titleBn}
                              </div>
                              <div>{act.params.descriptionBn}</div>
                            </div>
                          )}

                          {act.type === 'send_broadcast' && (
                            <div className="bg-white/90 rounded-lg p-1.5 border border-amber-200/70 space-y-0.5 text-slate-700">
                              <div className="font-bold text-slate-900">{act.params.titleBn}</div>
                              <div>{act.params.bodyBn}</div>
                            </div>
                          )}

                          {act.type === 'mark_attendance' && Array.isArray(act.params.updates) && (
                            <div className="bg-white/90 rounded-lg p-1.5 border border-amber-200/70 space-y-0.5 text-slate-700">
                              {act.params.updates.slice(0, 5).map((u: any, i: number) => (
                                <div key={i} className="flex justify-between">
                                  <span>{u.studentNameBn}</span>
                                  <span className="font-bold">
                                    {u.status === 'present' ? 'উপস্থিত' : u.status === 'absent' ? 'অনুপস্থিত' : 'দেরি'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {act.type === 'draft_sms' && (
                            <div className="space-y-1 mt-1">
                              <div className="bg-white rounded-lg p-1.5 border border-emerald-200 text-slate-800 select-all">
                                {act.params.messageBn}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopySms(act.id, String(act.params.messageBn || ''))}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold transition cursor-pointer"
                              >
                                {copiedActionId === act.id ? (
                                  <>
                                    <Check className="w-2.5 h-2.5" /> কপি হয়েছে
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-2.5 h-2.5" /> কপি করুন
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          {act.status === 'pending' && act.requiresConfirmation && (
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg.id, act.id)}
                                className="flex-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition cursor-pointer"
                              >
                                নিশ্চিত করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelAction(msg.id, act.id)}
                                className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold transition cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          )}

                          {act.resultNoteBn && act.status !== 'pending' && (
                            <div
                              className={`mt-1 font-semibold ${
                                act.status === 'executed'
                                  ? 'text-emerald-700'
                                  : act.status === 'failed'
                                  ? 'text-rose-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {act.resultNoteBn}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

          {/* Floating Loading Pill (Right-aligned) */}
          {isLoading && (
            <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-full px-2.5 py-1 text-[11px] text-slate-700 flex items-center gap-1.5 shadow-md">
              <Loader2 className="w-3 h-3 text-emerald-600 animate-spin" />
              <span>শুনছে...</span>
            </div>
          )}

          {/* Floating Speaking Pill (Voice Answer Active) */}
          {isSpeaking && !isListening && (
            <div className="bg-emerald-700/95 backdrop-blur-md text-white rounded-full px-2.5 py-1 text-[11px] shadow-md flex items-center gap-1.5 border border-emerald-400/40">
              <Volume2 className="w-3 h-3 text-amber-200 animate-pulse" />
              <span className="font-semibold">উত্তর দিচ্ছে...</span>
              <button
                type="button"
                onClick={stopAllAudio}
                className="p-0.5 rounded-full hover:bg-white/20 cursor-pointer"
                title="থামান"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Fallback Tap-to-Play Pill if browser blocked autoplay or TTS unavailable */}
          {pendingVoiceReplay && !isSpeaking && !isListening && !messagesVisible && (
            <div className="bg-white/95 backdrop-blur-md border border-emerald-200 text-slate-800 rounded-2xl px-2.5 py-1.5 text-[11px] shadow-md flex items-center gap-1.5 text-right max-w-[270px]">
              {pendingVoiceReplay.audioBase64 ? (
                <button
                  type="button"
                  onClick={() =>
                    playVoiceReply(
                      pendingVoiceReplay.text,
                      pendingVoiceReplay.audioBase64,
                      pendingVoiceReplay.mimeType
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
                >
                  <Volume2 className="w-3 h-3" /> শুনুন
                </button>
              ) : (
                <span className="line-clamp-3 leading-snug">{pendingVoiceReplay.text}</span>
              )}
              <button
                type="button"
                onClick={() => setPendingVoiceReplay(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                title="বন্ধ"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Floating Voice Recording Pill (Right-aligned) */}
          {isListening && (
            <div className="bg-rose-600/95 backdrop-blur-md text-white rounded-full px-2.5 py-1 text-[11px] shadow-md flex items-center gap-1.5 border border-rose-400/40">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
              <span className="font-bold max-w-[150px] truncate">
                {voiceMode === 'recorder'
                  ? `${toBnDigits(Math.floor(recordSeconds / 60))}:${toBnDigits(String(recordSeconds % 60).padStart(2, '0'))}`
                  : liveTranscript || 'শুনছি...'}
              </span>
              {voiceMode === 'recorder' ? (
                <>
                  <button
                    type="button"
                    onClick={() => stopVoiceCapture(false)}
                    className="px-2 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-black cursor-pointer"
                  >
                    পাঠান
                  </button>
                  <button
                    type="button"
                    onClick={() => stopVoiceCapture(true)}
                    className="p-0.5 rounded-full hover:bg-white/20 text-white cursor-pointer"
                    title="বাতিল"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => stopVoiceCapture(false)}
                  className="px-2 py-0.5 rounded-full bg-white text-rose-700 text-[10px] font-black cursor-pointer"
                >
                  থামান
                </button>
              )}
            </div>
          )}

          {/* Floating Voice Error Pill (Right-aligned) */}
          {voiceError && (
            <div className="bg-amber-50/95 backdrop-blur-md border border-amber-300 text-amber-900 rounded-2xl px-2.5 py-1.5 text-[10px] font-semibold shadow-md flex items-center gap-1.5 text-right">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="text-amber-700 hover:text-amber-950 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Floating Compact Text Input Pill (appears when clicking "আনন্দ / AI এজেন্ট") */}
      {isInputOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendCommand(inputText, false);
          }}
          className="pointer-events-auto w-[250px] sm:w-[270px] bg-white/95 backdrop-blur-md border border-emerald-200 rounded-full p-1 pl-3 shadow-lg flex items-center gap-1"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="কমান্ড লিখুন..."
            disabled={isLoading}
            className="flex-1 bg-transparent text-[11px] text-slate-800 placeholder:text-slate-400 outline-none min-w-0 text-right"
          />
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            title="পাঠান"
            className="w-7 h-7 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            <Send className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsInputOpen(false);
              setMessagesVisible(false);
            }}
            title="বন্ধ"
            className="w-6 h-6 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </form>
      )}

      {/* Minimal Floating Pill: "আনন্দ / AI এজেন্ট" + Direct Mic Button */}
      <div className="pointer-events-auto flex items-center gap-1 p-1 pl-1.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-lg shadow-emerald-900/25 border border-white/25">
        {/* Click Agent Name -> Toggle compact floating text input + right-aligned messages */}
        <button
          type="button"
          onClick={() => {
            setIsInputOpen((prev) => {
              const next = !prev;
              setMessagesVisible(next);
              if (next) {
                window.setTimeout(() => inputRef.current?.focus(), 60);
              }
              return next;
            });
          }}
          title="লিখে কমান্ড দিন (Alt + A)"
          className="flex items-center gap-1.5 pr-1.5 py-0.5 rounded-full hover:bg-white/10 transition cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/20 backdrop-blur-xs shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-lime-300 border border-emerald-700" />
          </span>
          <div className="text-left leading-none">
            <div className="text-[11px] font-black tracking-tight">আনন্দ</div>
            <div className="text-[9px] text-emerald-100 font-semibold mt-0.5">AI এজেন্ট</div>
          </div>
        </button>

        {/* Direct Voice Mic Button (Voice-only answer) */}
        <button
          type="button"
          onClick={toggleVoiceListening}
          disabled={isLoading}
          title={isListening ? 'কথা শেষ করে পাঠান' : 'সরাসরি কথা বলুন'}
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
            isListening
              ? 'bg-rose-500 text-white shadow-md animate-pulse ring-2 ring-white/60'
              : 'bg-white/20 hover:bg-white/30 text-white'
          }`}
        >
          {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
