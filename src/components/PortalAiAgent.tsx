import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  Trash2,
  Bot,
  Loader2,
  ShieldCheck,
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
      <div key={lineIdx} className={line.trim() === '' ? 'h-1.5' : 'leading-relaxed'}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-bold text-slate-900">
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

function speakBengali(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const cleaned = text
      .replace(/\*\*/g, '')
      .replace(/[📊💰🎓🔔🎉✅❌⏰•]/g, '')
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
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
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
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'speech' | 'recorder' | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
  const [copiedActionId, setCopiedActionId] = useState<string | null>(null);

  const isAdmin = isAdminLevelAgentRole(currentRole);
  const roleBadgeBn = isAdmin
    ? 'অ্যাডমিন / অফিস মোড'
    : currentRole === 'accountant'
    ? 'অ্যাকাউন্ট্যান্ট মোড'
    : 'শিক্ষক মোড';

  const quickCommands = isAdmin
    ? [
        'আজকের সারসংক্ষেপ দাও',
        'আজ কে অনুপস্থিত আছে?',
        'বকেয়া ফি তালিকা দেখাও',
        'আগামীকাল স্কুল বন্ধের নোটিশ তৈরি করো',
        'বকেয়া ফির SMS ড্রাফট করো',
      ]
    : currentRole === 'accountant'
    ? [
        'বকেয়া ফি তালিকা দেখাও',
        'বকেয়া ফির SMS ড্রাফট করো',
        'ফি ও হিসাব বিভাগে যাও',
        'আজকের সারসংক্ষেপ দাও',
      ]
    : [
        'আজ কে অনুপস্থিত আছে?',
        'নার্সারি ডায়েরিতে হোমওয়ার্ক অ্যাড করো',
        'অনুপস্থিত অভিভাবকদের SMS ড্রাফট করো',
        'হাজিরা মডিউলে যাও',
      ];

  const [messages, setMessages] = useState<PortalAgentMessage[]>(() => [
    {
      id: 'welcome-agent',
      role: 'assistant',
      text: `আসসালামু আলাইকুম **${loggedInAccount?.nameBn || 'সম্মানিত স্টাফ'}**! আমি আপনার **আনন্দ AI এজেন্ট**।\n\nআপনি নিচের **মাইক বাটনে চাপ দিয়ে বাংলায় মুখে বলে** অথবা লিখে যেকোনো কমান্ড দিন — আমি হাজিরা, বকেয়া ফি, শিক্ষার্থী তথ্য, ডায়েরি, SMS বা নোটিশ তৈরিতে সরাসরি সাহায্য করবো।`,
      timestamp: formatNowTimeBn(),
      suggestions: quickCommands.slice(0, 3),
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const cancelRecordingRef = useRef<boolean>(false);
  const preferMediaRecorderRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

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
          noteBn: `${TAB_LABELS_BN[tab] || tab} মডিউলে যাওয়া হয়েছে`,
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
        return { ok: true, noteBn: 'নোটিশ বোর্ডে সফলভাবে পাবলিশ হয়েছে' };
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
          noteBn: `${CLASS_LABELS_BN[className] || className} শ্রেণির ডিজিটাল ডায়েরিতে পোস্ট হয়েছে`,
        };
      }

      if (action.type === 'mark_attendance') {
        const updates: Array<Record<string, any>> = Array.isArray(p.updates) ? p.updates : [];
        if (updates.length === 0) {
          return { ok: false, noteBn: 'আপডেট করার মতো কোনো শিক্ষার্থী পাওয়া যায়নি' };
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
          noteBn: `${toBnDigits(applied)} জন শিক্ষার্থীর হাজিরা আপডেট হয়েছে`,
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
        return { ok: true, noteBn: 'পুশ নোটিফিকেশন ব্রডকাস্ট পাঠানো হয়েছে' };
      }

      if (action.type === 'draft_sms') {
        return { ok: true, noteBn: 'SMS ড্রাফট প্রস্তুত রয়েছে' };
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

      const userMsg: PortalAgentMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text: prompt,
        timestamp: formatNowTimeBn(),
        viaVoice,
      };

      const historyPayload = messages
        .filter((m) => m.id !== 'welcome-agent')
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const result = await runPortalAgentCommand(prompt, historyPayload, {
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

        // Auto-execute safe non-mutating actions (navigate, draft_sms)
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

        const assistantMsg: PortalAgentMessage = {
          id: `ast-${Date.now()}`,
          role: 'assistant',
          text: result.replyBn,
          timestamp: formatNowTimeBn(),
          provider: result.provider,
          actions: processedActions,
          suggestions: result.suggestions,
        };

        setMessages((prev) => [...prev, assistantMsg]);

        if (voiceReplyEnabled) {
          speakBengali(result.replyBn);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: 'দুঃখিত, এই মুহূর্তে কমান্ডটি প্রসেস করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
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
              ? { ...act, status: 'cancelled', resultNoteBn: 'বাতিল করা হয়েছে' }
              : act
          ),
        };
      })
    );
  };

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
          text: '🎤 বাংলা ভয়েস কমান্ড প্রক্রিয়াকরণ হচ্ছে...',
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
          .filter((m) => m.id !== 'welcome-agent')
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
            suggestions: result.suggestions,
          },
        ]);

        if (voiceReplyEnabled) {
          speakBengali(result.replyBn);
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
      setVoiceError('এই ডিভাইস বা ব্রাউজারে মাইক্রোফোন রেকর্ডিং সাপোর্ট পাওয়া যায়নি।');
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
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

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
            setVoiceError('অডিও খুব ছোট ছিল। মাইকে চাপ দিয়ে স্পষ্টভাবে বলুন।');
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
        setVoiceError(
          'মাইক্রোফোনের অনুমতি বন্ধ আছে। ব্রাউজারের অ্যাড্রেস বারে 🔒 আইকনে ক্লিক করে Microphone Allow করুন।'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setVoiceError('এই ডিভাইসে কোনো মাইক্রোফোন সংযুক্ত পাওয়া যায়নি।');
      } else {
        setVoiceError('মাইক্রোফোন চালু করা যায়নি। অনুগ্রহ করে অনুমতি যাচাই করুন।');
      }
    }
  }, [handleSendAudioCommand, stopMediaStream]);

  const stopVoiceCapture = (cancel = false) => {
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

    setVoiceError(null);
    setLiveTranscript('');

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
        // Automatically switch to MediaRecorder + Gemini Audio if browser speech service fails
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
          setVoiceError(
            'মাইক্রোফোনের অনুমতি বন্ধ আছে। অ্যাড্রেস বারে 🔒 আইকনে ক্লিক করে Microphone Allow করুন।'
          );
        } else if (errCode === 'no-speech') {
          setVoiceError('কোনো কথা শোনা যায়নি। মাইকে ক্লিক করে আবার বলুন।');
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

  const handleCopySms = (actionId: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedActionId(actionId);
    window.setTimeout(() => setCopiedActionId(null), 2000);
  };

  const handleClearChat = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: `চ্যাট রিসেট হয়েছে! **${loggedInAccount?.nameBn || ''}**, নতুন কোনো কমান্ড মুখে বলুন বা লিখুন।`,
        timestamp: formatNowTimeBn(),
        suggestions: quickCommands.slice(0, 3),
      },
    ]);
  };

  // Strictly restrict to Teachers & Admin/Office staff
  if (!canAccessPortalAiAgent(currentRole, loggedInAccount)) {
    return null;
  }

  return (
    <>
      {/* Floating AI Agent Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            window.setTimeout(() => inputRef.current?.focus(), 120);
          }}
          title="আনন্দ AI এজেন্ট খুলুন (Alt + A)"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 group flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white shadow-xl shadow-emerald-900/25 border border-white/25 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-white/20 backdrop-blur-xs">
            <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-lime-300 border-2 border-emerald-700" />
          </span>
          <div className="text-left leading-tight">
            <div className="text-xs font-black tracking-tight flex items-center gap-1">
              আনন্দ AI এজেন্ট
              <Mic className="w-3 h-3 text-emerald-100" />
            </div>
            <div className="text-[10px] text-emerald-100 font-medium hidden sm:block">
              মুখে বলুন বা কমান্ড দিন
            </div>
          </div>
        </button>
      )}

      {/* Backdrop on mobile/tablet */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-50 transition-opacity"
        />
      )}

      {/* Slide-Over AI Agent Command Drawer */}
      {isOpen && (
        <aside
          aria-label="আনন্দ AI এজেন্ট"
          className="fixed inset-y-0 right-0 z-50 w-full sm:w-[430px] max-w-full bg-white shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-emerald-200" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-black tracking-tight truncate">
                    আনন্দ AI এজেন্ট
                  </h2>
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-400/20 border border-emerald-300/30 text-[10px] font-bold text-emerald-100">
                    ভয়েস + কমান্ড
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-200/90 truncate">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {roleBadgeBn} · {loggedInAccount?.nameBn}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceReplyEnabled;
                  setVoiceReplyEnabled(next);
                  if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                title={voiceReplyEnabled ? 'ভয়েস উত্তর বন্ধ করুন' : 'ভয়েস উত্তর চালু করুন'}
                className={`p-2 rounded-xl transition cursor-pointer ${
                  voiceReplyEnabled
                    ? 'bg-emerald-500/30 text-amber-200 border border-emerald-300/40'
                    : 'hover:bg-white/10 text-emerald-100'
                }`}
              >
                {voiceReplyEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                title="নতুন কথোপকথন"
                className="p-2 rounded-xl hover:bg-white/10 text-emerald-100 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="বন্ধ করুন (Esc)"
                className="p-2 rounded-xl hover:bg-white/15 text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Command Ribbon */}
          <div className="px-3 py-2 bg-emerald-50/70 border-b border-emerald-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {quickCommands.map((cmd, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isLoading}
                onClick={() => handleSendCommand(cmd, false)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-white hover:bg-emerald-600 hover:text-white text-emerald-900 border border-emerald-200 text-[11px] font-semibold transition cursor-pointer shadow-2xs disabled:opacity-50"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 bg-slate-50/70">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] shadow-xs ${
                    msg.role === 'user'
                      ? 'bg-emerald-700 text-white rounded-br-sm'
                      : 'bg-white text-slate-700 border border-slate-200/90 rounded-bl-sm'
                  }`}
                >
                  {msg.viaVoice && msg.role === 'user' && (
                    <div className="flex items-center gap-1 text-[10px] text-emerald-200 mb-1 font-semibold">
                      <Mic className="w-3 h-3" /> বাংলা ভয়েস কমান্ড
                    </div>
                  )}

                  {msg.role === 'user' ? (
                    <div className="leading-relaxed font-medium">{msg.text}</div>
                  ) : (
                    <div className="space-y-0.5">{renderFormattedText(msg.text)}</div>
                  )}

                  {/* Action Cards */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-3 space-y-2.5">
                      {msg.actions.map((act) => (
                        <div
                          key={act.id}
                          className={`rounded-xl border p-3 text-xs ${
                            act.status === 'executed'
                              ? 'bg-emerald-50 border-emerald-200'
                              : act.status === 'cancelled'
                              ? 'bg-slate-100 border-slate-200 opacity-75'
                              : act.status === 'failed'
                              ? 'bg-rose-50 border-rose-200'
                              : 'bg-amber-50/80 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1.5 font-bold text-slate-800">
                              {act.type === 'navigate' && <Navigation className="w-3.5 h-3.5 text-emerald-600" />}
                              {act.type === 'publish_notice' && <Megaphone className="w-3.5 h-3.5 text-amber-600" />}
                              {act.type === 'add_diary_post' && <BookOpen className="w-3.5 h-3.5 text-teal-600" />}
                              {act.type === 'mark_attendance' && <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600" />}
                              {act.type === 'send_broadcast' && <Bell className="w-3.5 h-3.5 text-rose-600" />}
                              {act.type === 'draft_sms' && <MessageSquareText className="w-3.5 h-3.5 text-cyan-600" />}
                              <span>{act.labelBn}</span>
                            </div>
                            {act.status === 'executed' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                                <CheckCircle2 className="w-3 h-3" /> সম্পন্ন
                              </span>
                            )}
                            {act.status === 'cancelled' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full">
                                <XCircle className="w-3 h-3" /> বাতিল
                              </span>
                            )}
                          </div>

                          {/* Preview content by action type */}
                          {act.type === 'publish_notice' && (
                            <div className="bg-white/90 rounded-lg p-2 border border-amber-200/70 space-y-1 text-[11px] text-slate-700">
                              <div className="font-bold text-slate-900">{act.params.titleBn}</div>
                              <div className="leading-relaxed">{act.params.descriptionBn}</div>
                              <div className="text-[10px] text-slate-500">
                                লক্ষ্য: {act.params.targetAudienceBn || 'সকল শিক্ষার্থী ও অভিভাবক'}
                              </div>
                            </div>
                          )}

                          {act.type === 'add_diary_post' && (
                            <div className="bg-white/90 rounded-lg p-2 border border-amber-200/70 space-y-1 text-[11px] text-slate-700">
                              <div className="font-bold text-slate-900">
                                {CLASS_LABELS_BN[act.params.className] || act.params.className} — {act.params.titleBn}
                              </div>
                              <div className="leading-relaxed">{act.params.descriptionBn}</div>
                            </div>
                          )}

                          {act.type === 'send_broadcast' && (
                            <div className="bg-white/90 rounded-lg p-2 border border-amber-200/70 space-y-1 text-[11px] text-slate-700">
                              <div className="font-bold text-slate-900">{act.params.titleBn}</div>
                              <div>{act.params.bodyBn}</div>
                            </div>
                          )}

                          {act.type === 'mark_attendance' && Array.isArray(act.params.updates) && (
                            <div className="bg-white/90 rounded-lg p-2 border border-amber-200/70 space-y-1 text-[11px] text-slate-700">
                              {act.params.updates.slice(0, 6).map((u: any, i: number) => (
                                <div key={i} className="flex justify-between">
                                  <span>{u.studentNameBn}</span>
                                  <span className="font-bold">
                                    {u.status === 'present'
                                      ? 'উপস্থিত'
                                      : u.status === 'absent'
                                      ? 'অনুপস্থিত'
                                      : 'দেরি'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {act.type === 'draft_sms' && (
                            <div className="space-y-2 mt-1">
                              <div className="bg-white rounded-lg p-2.5 border border-emerald-200 text-[11px] text-slate-800 leading-relaxed select-all">
                                {act.params.messageBn}
                              </div>
                              {Array.isArray(act.params.recipients) && act.params.recipients.length > 0 && (
                                <div className="text-[10px] text-slate-600">
                                  প্রাপক ({toBnDigits(act.params.recipients.length)} জন):{' '}
                                  {act.params.recipients
                                    .slice(0, 4)
                                    .map((r: any) => `${r.nameBn} (${r.phone})`)
                                    .join(', ')}
                                  {act.params.recipients.length > 4 ? '...' : ''}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCopySms(act.id, String(act.params.messageBn || ''))}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition cursor-pointer"
                              >
                                {copiedActionId === act.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" /> কপি হয়েছে!
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" /> SMS কপি করুন
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          {/* Confirmation Buttons */}
                          {act.status === 'pending' && act.requiresConfirmation && (
                            <div className="flex items-center gap-2 mt-2.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg.id, act.id)}
                                className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer shadow-xs"
                              >
                                নিশ্চিত করুন ও কার্যকর করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelAction(msg.id, act.id)}
                                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold transition cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          )}

                          {act.resultNoteBn && act.status !== 'pending' && (
                            <div
                              className={`mt-1.5 text-[11px] font-semibold ${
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

                  {/* Follow-up Suggestion Chips */}
                  {msg.role === 'assistant' && msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {msg.suggestions.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleSendCommand(sug, false)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 border border-slate-200/80 text-[11px] font-medium transition cursor-pointer"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {msg.timestamp}
                  {msg.provider === 'gemini' ? ' · Gemini AI' : ''}
                </span>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2 shadow-xs">
                  <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                  <span>আনন্দ AI চিন্তা করছে ও ডেটা যাচাই করছে...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Live Voice Listening Banner */}
          {isListening && (
            <div className="px-3.5 py-2.5 bg-rose-50 border-t border-rose-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600" />
                </span>
                <span className="text-xs font-bold text-rose-800 truncate">
                  {voiceMode === 'recorder'
                    ? `রেকর্ড হচ্ছে (${toBnDigits(Math.floor(recordSeconds / 60))}:${toBnDigits(String(recordSeconds % 60).padStart(2, '0'))}) · কথা বলে 'পাঠান' চাপুন`
                    : liveTranscript
                    ? `“${liveTranscript}”`
                    : 'শুনছি... বাংলায় আপনার কমান্ড বলুন'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {voiceMode === 'recorder' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => stopVoiceCapture(false)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      পাঠান
                    </button>
                    <button
                      type="button"
                      onClick={() => stopVoiceCapture(true)}
                      className="px-2 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer"
                    >
                      বাতিল
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => stopVoiceCapture(false)}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    থামান
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Voice Error Banner */}
          {voiceError && (
            <div className="px-3.5 py-2 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-800 font-medium flex items-center justify-between gap-2 shrink-0">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="text-amber-600 hover:text-amber-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Input & Bangla Voice Command Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendCommand(inputText, false);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={toggleVoiceListening}
              disabled={isLoading}
              title={isListening ? 'ভয়েস বন্ধ করুন' : 'বাংলায় মুখে বলুন (Voice Command)'}
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/30 animate-pulse'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="বাংলায় লিখুন বা মাইকে বলুন..."
              disabled={isLoading}
              className="flex-1 bg-slate-100 focus:bg-white border border-slate-200 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 outline-none transition"
            />

            <button
              type="submit"
              disabled={isLoading || !inputText.trim()}
              title="পাঠান"
              className="w-10 h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
