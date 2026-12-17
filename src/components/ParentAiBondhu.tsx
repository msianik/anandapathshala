import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { getAuthorizedJsonHeaders } from '../lib/firebase';
import {
  Sparkles,
  Mic,
  MicOff,
  Send,
  X,
  Volume2,
  VolumeX,
  Loader2,
} from 'lucide-react';
import {
  ActivityPost,
  AttendanceRecord,
  FeeInvoice,
  PickupEvent,
  PortalAccount,
  SchoolNotice,
  SchoolProfile,
  SkillAssessment,
  Student,
  UserRole,
} from '../types/school';
import { CLASS_LABELS_BN, getTodayBnDate, toBnDigits } from '../utils/portalAgentEngine';
import { getClassRoutines } from '../utils/routineLogic';
import { getStoredAcademicEvents } from '../utils/calendarStorage';

interface ParentAiBondhuProps {
  currentRole: UserRole;
  loggedInAccount: PortalAccount | null;
  students?: Student[];
  invoices?: FeeInvoice[];
  attendanceRecords?: AttendanceRecord[];
  notices?: SchoolNotice[];
  activityPosts?: ActivityPost[];
  pickupLogs?: PickupEvent[];
  assessments?: Record<string, SkillAssessment>;
  schoolProfile?: SchoolProfile;
  onNavigateTab?: (tab: string) => void;
}

interface KidsMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

function getSpeechRecognitionCtor(): (new () => any) | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function speakBengaliFallback(text: string, onStart?: () => void, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const voices = window.speechSynthesis.getVoices();
    const bnVoice =
      voices.find((v) => v.lang.toLowerCase().includes('bn-bd')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
    if (!bnVoice) return false;
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/\*\*/g, '').replace(/\n+/g, '। ').slice(0, 420);
    const u = new SpeechSynthesisUtterance(cleaned);
    u.lang = 'bn-BD';
    u.voice = bnVoice;
    u.rate = 1.0;
    u.onstart = () => onStart?.();
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export const ParentAiBondhu: React.FC<ParentAiBondhuProps> = ({
  currentRole,
  loggedInAccount,
  students = [],
  invoices = [],
  attendanceRecords = [],
  notices = [],
  activityPosts = [],
  pickupLogs = [],
  assessments = {},
  schoolProfile,
  onNavigateTab,
}) => {
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [messagesVisible, setMessagesVisible] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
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
  const [messages, setMessages] = useState<KidsMessage[]>([]);

  const childStudent = useMemo(() => {
    if (!loggedInAccount) return null;
    if (loggedInAccount.studentId) {
      const byId = students.find((s) => s.id === loggedInAccount.studentId);
      if (byId) return byId;
    }
    if (loggedInAccount.username) {
      const byUser = students.find((s) => s.username === loggedInAccount.username);
      if (byUser) return byUser;
    }
    if (loggedInAccount.phone) {
      const byPhone = students.find((s) => s.emergencyPhone === loggedInAccount.phone);
      if (byPhone) return byPhone;
    }
    return students[0] || null;
  }, [loggedInAccount, students]);

  const studentNameBn = childStudent?.nameBn || loggedInAccount?.nameBn || '';
  const studentClassBn = childStudent?.className
    ? CLASS_LABELS_BN[childStudent.className] || childStudent.className
    : '';

  const greetingCacheRef = useRef<{
    name: string;
    text: string;
    audioBase64: string;
    mimeType: string;
  } | null>(null);
  const hasGreetedRef = useRef<boolean>(false);

  // Pre-fetch personalized Salam + full name Bengali voice greeting so mic click speaks INSTANTLY
  useEffect(() => {
    if (currentRole !== 'parent' || !loggedInAccount || !studentNameBn) return;
    if (greetingCacheRef.current?.name === studentNameBn) return;

    let cancelled = false;
    getAuthorizedJsonHeaders()
      .then((headers) =>
        fetch('/api/kids-bondhu', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            action: 'greet',
            studentNameBn,
          }),
        })
      )
      .then((r) => r.json())
      .then((json: { ok?: boolean; replyBn?: string; replyAudioBase64?: string; replyAudioMimeType?: string }) => {
        if (!cancelled && json?.ok && json.replyAudioBase64) {
          greetingCacheRef.current = {
            name: studentNameBn,
            text: json.replyBn || `আসসালামু আলাইকুম ${studentNameBn}, তুমি কেমন আছো?`,
            audioBase64: json.replyAudioBase64,
            mimeType: json.replyAudioMimeType || 'audio/wav',
          };
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentRole, loggedInAccount, studentNameBn]);

  // Build read-only snapshot strictly scoped to what THIS parent/student can see in Parent Portal
  const buildParentPortalContext = useCallback((): Record<string, unknown> => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const childId = childStudent?.id;
    const childClass = childStudent?.className;

    const myInvoices = childId ? invoices.filter((i) => i.studentId === childId) : [];
    const paidInvoices = myInvoices.filter((i) => i.status === 'paid');
    const dueInvoices = myInvoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');

    const myAttendance = childId
      ? attendanceRecords.filter((r) => r.studentId === childId)
      : [];

    const myDiaryPosts = childClass
      ? activityPosts.filter((p) => p.className === childClass).slice(0, 12)
      : activityPosts.slice(0, 8);

    const myPickups = childId
      ? pickupLogs.filter((p) => p.studentId === childId).slice(0, 10)
      : [];

    const myAssessment = childId ? assessments[childId] || null : null;

    let myRoutine: Array<Record<string, unknown>> = [];
    try {
      const allRoutines = getClassRoutines();
      myRoutine = (childClass
        ? allRoutines.filter((r) => r.className === childClass)
        : allRoutines.slice(0, 15)
      ).map((r) => ({
        day: r.day,
        period: r.periodLabelBn,
        time: `${r.startTime} - ${r.endTime}`,
        subject: r.subjectBn,
        teacher: r.teacherNameBn,
        topic: r.topicBn || '',
        homework: r.homeworkAssignmentBn || '',
        dueDate: r.homeworkDueDateBn || '',
      }));
    } catch {}

    let calendarEvents: Array<Record<string, unknown>> = [];
    try {
      calendarEvents = getStoredAcademicEvents()
        .slice(0, 20)
        .map((e) => ({
          title: e.titleBn,
          category: e.category,
          startDate: e.startDate,
          endDate: e.endDate || '',
          time: e.timeBn || '',
          venue: e.venueBn || '',
          targetClasses: e.targetClassesBn || '',
          description: (e.descriptionBn || '').slice(0, 140),
        }));
    } catch {}

    return {
      todayIso,
      todayDateBn: getTodayBnDate(),
      schoolInfo: schoolProfile
        ? {
            nameBn: schoolProfile.nameBn,
            phone: schoolProfile.phoneBn,
            address: schoolProfile.addressBn,
            email: schoolProfile.email,
          }
        : undefined,
      childProfile: childStudent
        ? {
            nameBn: childStudent.nameBn,
            nameEn: childStudent.nameEn,
            rollNo: childStudent.rollNo,
            className: CLASS_LABELS_BN[childStudent.className] || childStudent.className,
            section: childStudent.section,
            shift: childStudent.shift || '',
            birthDate: childStudent.birthDate,
            bloodGroup: childStudent.bloodGroup,
            allergies: childStudent.allergies || 'নেই',
            heightCm: childStudent.heightCm,
            weightKg: childStudent.weightKg,
            regularMedications: childStudent.regularMedicationsBn || '',
            fatherNameBn: childStudent.fatherNameBn,
            motherNameBn: childStudent.motherNameBn,
            emergencyPhone: childStudent.emergencyPhone,
            homeAddressBn: childStudent.homeAddressBn,
            currentCampusStatus: childStudent.currentStatus,
            monthlyFee: childStudent.monthlyFee || 0,
            authorizedPickups: (childStudent.authorizedPickups || []).map((p) => ({
              nameBn: p.nameBn,
              relationBn: p.relationBn,
              phone: p.phone,
            })),
          }
        : null,
      attendance: myAttendance.map((a) => ({
        date: a.dateStr || todayIso,
        status: a.status,
        checkInTime: a.checkInTime || '',
        checkOutTime: a.checkOutTime || '',
        remarks: a.remarks || a.lateReasonBn || a.absentReasonBn || '',
      })),
      fees: {
        totalPaidBdt: paidInvoices.reduce((s, i) => s + (i.netAmount || 0), 0),
        totalDueBdt: dueInvoices.reduce((s, i) => s + (i.netAmount || 0), 0),
        dueInvoices: dueInvoices.map((i) => ({
          invoiceNo: i.invoiceNo,
          monthBn: i.monthBn,
          amount: i.netAmount,
          dueDate: i.dueDate,
          status: i.status,
        })),
        paidInvoices: paidInvoices.slice(0, 6).map((i) => ({
          invoiceNo: i.invoiceNo,
          monthBn: i.monthBn,
          amount: i.netAmount,
          paidAt: i.paidAt || '',
        })),
      },
      digitalDiaryAndHomework: myDiaryPosts.map((p) => ({
        title: p.titleBn,
        date: p.dateStr,
        type: p.activityType,
        teacher: p.teacherNameBn,
        description: (p.descriptionBn || '').slice(0, 200),
        homework: p.homeworkTask || null,
      })),
      classRoutine: myRoutine,
      skillAssessment: myAssessment,
      pickupLogs: myPickups.map((p) => ({
        pickupPerson: p.pickupPersonNameBn,
        relation: p.relationBn,
        time: p.timestamp,
        status: p.status,
      })),
      schoolNotices: notices.slice(0, 10).map((n) => ({
        title: n.titleBn,
        category: n.category,
        date: n.dateBn,
        priority: n.priority,
        description: (n.descriptionBn || '').slice(0, 200),
      })),
      academicCalendar: calendarEvents,
    };
  }, [
    activityPosts,
    assessments,
    attendanceRecords,
    childStudent,
    invoices,
    notices,
    pickupLogs,
    schoolProfile,
  ]);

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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isListening, voiceError, pendingVoiceReplay]);

  const unlockAudioElement = useCallback(() => {
    try {
      if (!audioPlayerRef.current) {
        audioPlayerRef.current = new Audio();
      }
      // Clear any previous handlers so silent unlock WAV NEVER triggers an old onended callback!
      audioPlayerRef.current.onplay = null;
      audioPlayerRef.current.onended = null;
      audioPlayerRef.current.onerror = null;
      audioPlayerRef.current.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = audioPlayerRef.current.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {}
  }, []);

  const stopAllAudio = useCallback(() => {
    try {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.onplay = null;
        audioPlayerRef.current.onended = null;
        audioPlayerRef.current.onerror = null;
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {}
    setIsSpeaking(false);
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
        stopAllAudio();
      } catch {}
    };
  }, [stopAllAudio, stopMediaStream]);

  const playVoiceReply = useCallback(
    async (
      replyBn: string,
      audioBase64?: string,
      mimeType = 'audio/wav',
      onFinished?: () => void
    ) => {
      stopAllAudio();
      setPendingVoiceReplay(null);

      let finalAudioBase64 = audioBase64;
      let finalMimeType = mimeType;

      // If inline TTS was empty, fetch dedicated fast Gemini Bengali TTS right away!
      if (!finalAudioBase64 && replyBn) {
        try {
          const ttsResp = await fetch('/api/kids-bondhu', {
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

      if (finalAudioBase64) {
        try {
          if (!audioPlayerRef.current) {
            audioPlayerRef.current = new Audio();
          }
          const player = audioPlayerRef.current;
          player.src = `data:${finalMimeType};base64,${finalAudioBase64}`;
          player.onplay = () => setIsSpeaking(true);
          player.onended = () => {
            player.onended = null;
            player.onerror = null;
            setIsSpeaking(false);
            onFinished?.();
          };
          player.onerror = () => {
            player.onended = null;
            player.onerror = null;
            setIsSpeaking(false);
            setPendingVoiceReplay({ text: replyBn, audioBase64: finalAudioBase64, mimeType: finalMimeType });
            onFinished?.();
          };
          await player.play();
          setIsSpeaking(true);
          return;
        } catch {
          setIsSpeaking(false);
          setPendingVoiceReplay({ text: replyBn, audioBase64: finalAudioBase64, mimeType: finalMimeType });
          onFinished?.();
          return;
        }
      }

      const spoke = speakBengaliFallback(
        replyBn,
        () => setIsSpeaking(true),
        () => {
          setIsSpeaking(false);
          onFinished?.();
        }
      );
      if (!spoke) {
        setPendingVoiceReplay({ text: replyBn });
        onFinished?.();
      }
    },
    [stopAllAudio]
  );

  const handleSendText = useCallback(
    async (rawText: string, viaVoice = false) => {
      const prompt = rawText.trim();
      if (!prompt || isLoading) return;

      setInputText('');
      setVoiceError(null);
      if (!viaVoice) setMessagesVisible(true);

      const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: prompt }]);
      setIsLoading(true);

      try {
        const resp = await fetch('/api/kids-bondhu', {
          method: 'POST',
          headers: await getAuthorizedJsonHeaders(),
          body: JSON.stringify({
            prompt,
            wantVoiceAudio: viaVoice || voiceReplyEnabled,
            history: historyPayload,
            studentNameBn,
            className: studentClassBn,
            parentPortalContext: buildParentPortalContext(),
          }),
        });
        const json = (await resp.json()) as {
          ok?: boolean;
          replyBn?: string;
          navigateTab?: string;
          replyAudioBase64?: string;
          replyAudioMimeType?: string;
          errorBn?: string;
        };

        if (json.ok && json.replyBn) {
          if (json.navigateTab && onNavigateTab) {
            onNavigateTab(json.navigateTab);
          }
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: 'assistant', text: json.replyBn! },
          ]);
          if (viaVoice || voiceReplyEnabled) {
            playVoiceReply(json.replyBn, json.replyAudioBase64, json.replyAudioMimeType);
          }
        } else {
          setVoiceError(json.errorBn || 'উত্তর পাওয়া যায়নি, আবার চেষ্টা করো!');
        }
      } catch {
        setVoiceError('সংযোগে সমস্যা হয়েছে, আবার চেষ্টা করো!');
      } finally {
        setIsLoading(false);
      }
    },
    [
      buildParentPortalContext,
      isLoading,
      messages,
      onNavigateTab,
      playVoiceReply,
      studentClassBn,
      studentNameBn,
      voiceReplyEnabled,
    ]
  );

  const handleSendAudio = useCallback(
    async (audioBlob: Blob, mimeType: string) => {
      if (isLoading) return;
      setVoiceError(null);
      setIsLoading(true);

      const placeholderId = `uv-${Date.now()}`;
      setMessages((prev) => [...prev, { id: placeholderId, role: 'user', text: '🎤 ভয়েস...' }]);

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

        const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
        const resp = await fetch('/api/kids-bondhu', {
          method: 'POST',
          headers: await getAuthorizedJsonHeaders(),
          body: JSON.stringify({
            audioBase64: base64,
            audioMimeType: mimeType,
            wantVoiceAudio: true,
            history: historyPayload,
            studentNameBn,
            className: studentClassBn,
            parentPortalContext: buildParentPortalContext(),
          }),
        });

        const json = (await resp.json()) as {
          ok?: boolean;
          transcriptBn?: string;
          replyBn?: string;
          navigateTab?: string;
          replyAudioBase64?: string;
          replyAudioMimeType?: string;
          errorBn?: string;
        };

        if (json.ok && json.replyBn) {
          if (json.navigateTab && onNavigateTab) {
            onNavigateTab(json.navigateTab);
          }
          const spoken = json.transcriptBn || '🎤 বাংলা ভয়েস';
          setMessages((prev) => [
            ...prev.map((m) => (m.id === placeholderId ? { ...m, text: spoken } : m)),
            { id: `a-${Date.now()}`, role: 'assistant', text: json.replyBn! },
          ]);
          playVoiceReply(json.replyBn, json.replyAudioBase64, json.replyAudioMimeType);
        } else {
          setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
          setVoiceError(json.errorBn || 'ভয়েস শোনা যায়নি, আবার বলো!');
        }
      } catch {
        setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
        setVoiceError('ভয়েস পাঠানো যায়নি, আবার চেষ্টা করো!');
      } finally {
        setIsLoading(false);
      }
    },
    [
      buildParentPortalContext,
      isLoading,
      messages,
      onNavigateTab,
      playVoiceReply,
      studentClassBn,
      studentNameBn,
    ]
  );

  const startMediaRecorder = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError('এই ব্রাউজারে মাইক্রোফোন সাপোর্ট নেই।');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const supported =
        types.find((t) => {
          try {
            return MediaRecorder.isTypeSupported(t);
          } catch {
            return false;
          }
        }) || '';

      const recorder = supported
        ? new MediaRecorder(stream, { mimeType: supported, audioBitsPerSecond: 16000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 16000 });

      audioChunksRef.current = [];
      cancelRecordingRef.current = false;

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const cancelled = cancelRecordingRef.current;
        const chunks = audioChunksRef.current;
        const mime = recorder.mimeType || supported || 'audio/webm';
        stopMediaStream();
        setIsListening(false);
        setVoiceMode(null);
        setRecordSeconds(0);

        if (!cancelled && chunks.length > 0) {
          const blob = new Blob(chunks, { type: mime });
          if (blob.size > 400) {
            handleSendAudio(blob, mime);
          } else {
            setVoiceError('অডিও খুব ছোট ছিল, আবার বলো!');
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
        setVoiceError('মাইক্রোফোনের অনুমতি (Allow) দাও।');
      } else {
        setVoiceError('মাইক্রোফোন চালু করা যায়নি।');
      }
    }
  }, [handleSendAudio, stopMediaStream]);

  const stopVoiceCapture = (cancel = false) => {
    if (!cancel) unlockAudioElement();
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
      if (cancel) recognitionRef.current?.abort?.();
      else recognitionRef.current?.stop?.();
    } catch {}
    setIsListening(false);
    setVoiceMode(null);
  };

  const beginListeningNow = useCallback(() => {
    setVoiceError(null);
    setLiveTranscript('');
    if (!isInputOpen) setMessagesVisible(false);

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor || preferMediaRecorderRef.current) {
      startMediaRecorder();
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = 'bn-BD';
      rec.interimResults = true;
      rec.continuous = false;

      let finalCaptured = '';
      let switched = false;

      rec.onstart = () => {
        setIsListening(true);
        setVoiceMode('speech');
      };

      rec.onresult = (event: any) => {
        let interim = '';
        let fin = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) fin += piece;
          else interim += piece;
        }
        if (fin) finalCaptured = `${finalCaptured} ${fin}`.trim();
        setLiveTranscript((finalCaptured || interim).trim());
      };

      rec.onerror = (event: any) => {
        const code = String(event?.error || '');
        if (
          code === 'network' ||
          code === 'service-not-allowed' ||
          code === 'language-not-supported' ||
          code === 'audio-capture'
        ) {
          switched = true;
          preferMediaRecorderRef.current = true;
          setIsListening(false);
          setVoiceMode(null);
          setLiveTranscript('');
          startMediaRecorder();
          return;
        }
        setIsListening(false);
        setVoiceMode(null);
        setLiveTranscript('');
        if (code === 'not-allowed') setVoiceError('মাইক্রোফোনের অনুমতি (Allow) দাও।');
        else if (code === 'no-speech') setVoiceError('কোনো কথা শোনা যায়নি, আবার বলো!');
        else if (code !== 'aborted') {
          switched = true;
          preferMediaRecorderRef.current = true;
          startMediaRecorder();
        }
      };

      rec.onend = () => {
        if (switched) return;
        setIsListening(false);
        setVoiceMode(null);
        const spoken = finalCaptured.trim();
        setLiveTranscript('');
        if (spoken) handleSendText(spoken, true);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      preferMediaRecorderRef.current = true;
      startMediaRecorder();
    }
  }, [handleSendText, isInputOpen, startMediaRecorder]);

  const toggleVoice = async () => {
    if (isListening) {
      stopVoiceCapture(false);
      return;
    }

    // If currently speaking the greeting/reply, tapping mic interrupts and starts listening immediately
    if (isSpeaking) {
      stopAllAudio();
      beginListeningNow();
      return;
    }

    stopAllAudio();
    unlockAudioElement();
    setPendingVoiceReplay(null);
    setVoiceError(null);
    setLiveTranscript('');
    if (!isInputOpen) setMessagesVisible(false);

    // First mic click in session: greet with Salam + Student's full name + "তুমি কেমন আছো?", then auto-listen!
    if (!hasGreetedRef.current) {
      hasGreetedRef.current = true;
      const fallbackGreetText = studentNameBn
        ? `আসসালামু আলাইকুম ${studentNameBn}, তুমি কেমন আছো?`
        : 'আসসালামু আলাইকুম ছোট্ট বন্ধু, তুমি কেমন আছো?';

      const cached = greetingCacheRef.current;
      if (cached && cached.name === studentNameBn && cached.audioBase64) {
        playVoiceReply(cached.text, cached.audioBase64, cached.mimeType, () => {
          beginListeningNow();
        });
        return;
      }

      setIsLoading(true);
      try {
        const resp = await fetch('/api/kids-bondhu', {
          method: 'POST',
          headers: await getAuthorizedJsonHeaders(),
          body: JSON.stringify({
            action: 'greet',
            studentNameBn,
          }),
        });
        const json = (await resp.json()) as {
          ok?: boolean;
          replyBn?: string;
          replyAudioBase64?: string;
          replyAudioMimeType?: string;
        };
        setIsLoading(false);
        if (json.ok && json.replyAudioBase64) {
          greetingCacheRef.current = {
            name: studentNameBn,
            text: json.replyBn || fallbackGreetText,
            audioBase64: json.replyAudioBase64,
            mimeType: json.replyAudioMimeType || 'audio/wav',
          };
          playVoiceReply(
            json.replyBn || fallbackGreetText,
            json.replyAudioBase64,
            json.replyAudioMimeType || 'audio/wav',
            () => beginListeningNow()
          );
          return;
        }
      } catch {
        setIsLoading(false);
      }

      playVoiceReply(fallbackGreetText, undefined, 'audio/wav', () => beginListeningNow());
      return;
    }

    beginListeningNow();
  };

  // Strictly visible ONLY when Parent / Student is logged in
  if (currentRole !== 'parent' || !loggedInAccount) {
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
      {/* Right-Aligned Compact Floating Bubbles (Shown when text mode clicked) */}
      {hasFloatingFeed && (
        <div className="w-full max-h-[50vh] overflow-y-auto flex flex-col items-end gap-1.5 pr-0.5 pointer-events-auto no-scrollbar">
          {messagesVisible && messages.length > 0 && (
            <div className="flex justify-end gap-1 sticky top-0 z-10">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceReplyEnabled;
                  setVoiceReplyEnabled(next);
                  if (!next) stopAllAudio();
                }}
                title={voiceReplyEnabled ? 'ভয়েস উত্তর বন্ধ' : 'ভয়েস উত্তর চালু'}
                className={`p-1 rounded-full backdrop-blur-md border shadow-xs transition cursor-pointer ${
                  voiceReplyEnabled
                    ? 'bg-fuchsia-600 text-white border-fuchsia-500'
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
                  stopAllAudio();
                }}
                title="লুকান"
                className="p-1 rounded-full bg-white/90 hover:bg-rose-50 text-slate-600 hover:text-rose-600 backdrop-blur-md border border-slate-200 shadow-xs transition cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          )}

          {messagesVisible &&
            messages.map((msg) => (
              <div key={msg.id} className="w-full flex flex-col items-end">
                <div
                  className={`max-w-[94%] rounded-2xl px-2.5 py-1.5 text-[11px] leading-snug text-right shadow-md backdrop-blur-md ${
                    msg.role === 'user'
                      ? 'bg-violet-600/95 text-white rounded-br-sm border border-violet-400/40'
                      : 'bg-white/95 text-slate-800 rounded-br-sm border border-fuchsia-200/90'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

          {isLoading && (
            <div className="bg-white/95 backdrop-blur-md border border-fuchsia-200 rounded-full px-2.5 py-1 text-[11px] text-slate-700 flex items-center gap-1.5 shadow-md">
              <Loader2 className="w-3 h-3 text-fuchsia-600 animate-spin" />
              <span>ভাবছে...</span>
            </div>
          )}

          {isSpeaking && !isListening && (
            <div className="bg-violet-700/95 backdrop-blur-md text-white rounded-full px-2.5 py-1 text-[11px] shadow-md flex items-center gap-1.5 border border-violet-400/40">
              <Volume2 className="w-3 h-3 text-amber-200 animate-pulse" />
              <span className="font-semibold">বলছে...</span>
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

          {pendingVoiceReplay && !isSpeaking && !isListening && !messagesVisible && (
            <div className="bg-white/95 backdrop-blur-md border border-fuchsia-200 text-slate-800 rounded-2xl px-2.5 py-1.5 text-[11px] shadow-md flex items-center gap-1.5 text-right max-w-[270px]">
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
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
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

          {isListening && (
            <div className="bg-rose-600/95 backdrop-blur-md text-white rounded-full px-2.5 py-1 text-[11px] shadow-md flex items-center gap-1.5 border border-rose-400/40">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
              <span className="font-bold max-w-[140px] truncate">
                {voiceMode === 'recorder'
                  ? `${toBnDigits(Math.floor(recordSeconds / 60))}:${toBnDigits(String(recordSeconds % 60).padStart(2, '0'))}`
                  : liveTranscript || 'শুনছি...'}
              </span>
              {voiceMode === 'recorder' ? (
                <>
                  <button
                    type="button"
                    onClick={() => stopVoiceCapture(false)}
                    className="px-2 py-0.5 rounded-full bg-white text-violet-800 text-[10px] font-black cursor-pointer"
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

      {/* Compact Right-Aligned Text Input Pill */}
      {isInputOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendText(inputText, false);
          }}
          className="pointer-events-auto w-[250px] sm:w-[270px] bg-white/95 backdrop-blur-md border border-fuchsia-200 rounded-full p-1 pl-3 shadow-lg flex items-center gap-1"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="প্রশ্ন লিখো (ছড়া, গণিত, গল্প)..."
            disabled={isLoading}
            className="flex-1 bg-transparent text-[11px] text-slate-800 placeholder:text-slate-400 outline-none min-w-0 text-right"
          />
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            title="পাঠাও"
            className="w-7 h-7 rounded-full bg-fuchsia-600 hover:bg-fuchsia-700 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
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

      {/* Minimal Floating Pill: "আনন্দ / AI বন্ধু" + Direct Voice Mic Button */}
      <div className="pointer-events-auto flex items-center gap-1 p-1 pl-1.5 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-600 to-amber-500 text-white shadow-lg shadow-fuchsia-900/25 border border-white/25">
        <button
          type="button"
          onClick={() => {
            setIsInputOpen((prev) => {
              const next = !prev;
              setMessagesVisible(next);
              if (next) window.setTimeout(() => inputRef.current?.focus(), 60);
              return next;
            });
          }}
          title="লিখে প্রশ্ন করো"
          className="flex items-center gap-1.5 pr-1.5 py-0.5 rounded-full hover:bg-white/10 transition cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/20 backdrop-blur-xs shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-100" />
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-lime-300 border border-fuchsia-700" />
          </span>
          <div className="text-left leading-none">
            <div className="text-[11px] font-black tracking-tight">আনন্দ</div>
            <div className="text-[9px] text-amber-100 font-semibold mt-0.5">AI বন্ধু</div>
          </div>
        </button>

        <button
          type="button"
          onClick={toggleVoice}
          disabled={isLoading}
          title={isListening ? 'কথা শেষ করে পাঠান' : 'সরাসরি কথা বলো'}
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
