import { getAuthorizedJsonHeaders } from '../lib/firebase';
import {
  ActivityPost,
  AttendanceRecord,
  FeeInvoice,
  PickupEvent,
  PortalAccount,
  SchoolClass,
  SchoolNotice,
  Student,
  UserRole,
} from '../types/school';
import { getStudentsWithBirthdayThisWeek } from './birthdayLogic';
import { getStoredStaffMembers } from './staffManagementLogic';

export const AI_AGENT_ALLOWED_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'director',
  'principal',
  'teacher',
  'accountant',
];

export const AI_AGENT_ADMIN_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'director',
  'principal',
];

export function canAccessPortalAiAgent(role: UserRole, account: PortalAccount | null): boolean {
  if (!account) return false;
  return AI_AGENT_ALLOWED_ROLES.includes(role);
}

export function isAdminLevelAgentRole(role: UserRole): boolean {
  return AI_AGENT_ADMIN_ROLES.includes(role);
}

export type PortalAgentActionType =
  | 'navigate'
  | 'publish_notice'
  | 'add_diary_post'
  | 'mark_attendance'
  | 'send_broadcast'
  | 'draft_sms';

export interface PortalAgentAction {
  id: string;
  type: PortalAgentActionType;
  labelBn: string;
  requiresConfirmation: boolean;
  params: Record<string, any>;
  status?: 'pending' | 'executed' | 'cancelled' | 'failed';
  resultNoteBn?: string;
}

export interface PortalAgentMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  viaVoice?: boolean;
  provider?: 'gemini' | 'smart_local';
  actions?: PortalAgentAction[];
  suggestions?: string[];
}

export interface PortalAgentLiveData {
  students: Student[];
  invoices: FeeInvoice[];
  attendanceRecords: AttendanceRecord[];
  notices: SchoolNotice[];
  activityPosts: ActivityPost[];
  pickupLogs: PickupEvent[];
  currentRole: UserRole;
  loggedInAccount: PortalAccount;
  currentTab: string;
}

export interface PortalAgentApiResult {
  transcriptBn?: string;
  replyBn: string;
  replyAudioBase64?: string;
  replyAudioMimeType?: string;
  actions: PortalAgentAction[];
  suggestions: string[];
  provider: 'gemini' | 'smart_local';
}

export const TAB_LABELS_BN: Record<string, string> = {
  overview: 'মূল ড্যাশবোর্ড',
  students: 'শিক্ষার্থী তালিকা',
  attendance: 'হাজিরা ও বায়োমেট্রিক',
  fees: 'ফি ও হিসাব বিভাগ',
  notices: 'নোটিশ বোর্ড',
  diary: 'ডিজিটাল ডায়েরি',
  homework: 'হোমওয়ার্ক চেকলিস্ট',
  routine: 'ক্লাস রুটিন',
  results: 'পরীক্ষার ফলাফল',
  health: 'শিশু স্বাস্থ্য',
  pickup: 'নিরাপদ পিকআপ গেট',
  messages: 'অভিভাবক চ্যাট',
  staff: 'শিক্ষক ও স্টাফ',
  idcards: 'আইডি কার্ড',
  admissions: 'অনলাইন ভর্তি',
  calendar: 'অ্যাকাডেমিক ক্যালেন্ডার',
  inventory: 'স্কুল সম্পদ ও ইনভেন্টরি',
  gallery: 'সাংস্কৃতিক গ্যালারি',
  skills: 'দক্ষতা মূল্যায়ন',
  workspace: 'গুগল ওয়ার্কস্পেস',
};

export const CLASS_LABELS_BN: Record<string, string> = {
  HateKhori: 'হাতেখড়ি',
  Play: 'প্লে',
  Nursery: 'নার্সারি',
  KG: 'কেজি',
  'Class-1': 'ক্লাস ওয়ান',
  'Class-2': 'ক্লাস টু',
  Playgroup: 'প্লে',
  'KG-1': 'কেজি-১',
  'KG-2': 'কেজি-২',
};

export function toBnDigits(num: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bn[Number(d)] ?? d);
}

export function getTodayBnDate(): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString('bn-BD');
  }
}

export function detectClassFromText(text: string, fallbackClass?: string): SchoolClass {
  const lower = text.toLowerCase();
  if (/হাতেখড়ি|হাতের ঘড়ি|হাতে খড়ি|hatekhori|hate khori/i.test(lower)) return 'HateKhori';
  if (/প্লে|play/i.test(lower)) return 'Play';
  if (/নার্সারি|নার্সারী|nursery/i.test(lower)) return 'Nursery';
  if (/কেজি|kg/i.test(lower)) return 'KG';
  if (/ক্লাস\s*(ওয়ান|ওয়ান|১|1|one)|প্রথম\s*শ্রেণি|class[\s-]*1/i.test(lower)) return 'Class-1';
  if (/ক্লাস\s*(টু|২|2|two)|দ্বিতীয়\s*শ্রেণি|class[\s-]*2/i.test(lower)) return 'Class-2';
  if (fallbackClass && CLASS_LABELS_BN[fallbackClass]) {
    return fallbackClass as SchoolClass;
  }
  return 'Nursery';
}

export function buildPortalContextSnapshot(data: PortalAgentLiveData): Record<string, unknown> {
  const { students, invoices, attendanceRecords, notices, activityPosts, pickupLogs } = data;

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const currentMonth = now.getMonth() + 1;

  const presentRecords = attendanceRecords.filter((r) => r.status === 'present');
  const absentRecords = attendanceRecords.filter((r) => r.status === 'absent');
  const lateRecords = attendanceRecords.filter((r) => r.status === 'late');

  const paidInvoices = invoices.filter((i) => i.status === 'paid');
  const dueInvoices = invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const totalCollected = paidInvoices.reduce((s, i) => s + (i.netAmount || 0), 0);
  const totalDue = dueInvoices.reduce((s, i) => s + (i.netAmount || 0), 0);

  const studentPhoneMap = new Map<string, string>();
  students.forEach((s) => studentPhoneMap.set(s.id, s.emergencyPhone || ''));

  const classDistribution: Record<string, number> = {};
  students.forEach((s) => {
    classDistribution[s.className] = (classDistribution[s.className] || 0) + 1;
  });

  // Birthdays (today + next 7 days + current month)
  let weeklyBirthdays: ReturnType<typeof getStudentsWithBirthdayThisWeek> = [];
  try {
    weeklyBirthdays = getStudentsWithBirthdayThisWeek(students);
  } catch {}

  const todayBirthdays = weeklyBirthdays
    .filter((m) => m.isToday)
    .map((m) => ({
      studentId: m.student.id,
      nameBn: m.student.nameBn,
      rollNo: m.student.rollNo,
      className: m.student.className,
      birthDate: m.student.birthDate,
      turningAge: m.turningAge,
      phone: m.student.emergencyPhone,
    }));

  const upcomingBirthdays = weeklyBirthdays
    .filter((m) => !m.isToday)
    .map((m) => ({
      studentId: m.student.id,
      nameBn: m.student.nameBn,
      rollNo: m.student.rollNo,
      className: m.student.className,
      birthDate: m.student.birthDate,
      daysUntil: m.daysUntil,
      turningAge: m.turningAge,
      phone: m.student.emergencyPhone,
    }));

  const thisMonthBirthdays = students
    .filter((s) => {
      if (!s.birthDate) return false;
      const parts = s.birthDate.split('-');
      return parts.length === 3 && Number(parts[1]) === currentMonth;
    })
    .map((s) => ({
      nameBn: s.nameBn,
      className: s.className,
      rollNo: s.rollNo,
      birthDate: s.birthDate,
    }));

  // Staff / Teachers directory
  let staffList: Array<Record<string, unknown>> = [];
  try {
    staffList = getStoredStaffMembers().map((t: any) => ({
      id: t.id,
      nameBn: t.nameBn,
      designationBn: t.designationBn || t.roleBn || '',
      phone: t.phone || '',
      subjectBn: t.subjectBn || '',
      assignedClass: t.assignedClass || '',
      bloodGroup: t.bloodGroup || '',
    }));
  } catch {}

  return {
    todayIso,
    todayDateBn: getTodayBnDate(),
    summary: {
      totalStudents: students.length,
      totalStaff: staffList.length,
      classDistribution,
      attendance: {
        totalMarked: attendanceRecords.length,
        presentCount: presentRecords.length,
        absentCount: absentRecords.length,
        lateCount: lateRecords.length,
      },
      fees: {
        totalInvoices: invoices.length,
        paidCount: paidInvoices.length,
        dueCount: dueInvoices.length,
        totalCollectedBdt: totalCollected,
        totalDueBdt: totalDue,
      },
      birthdaysTodayCount: todayBirthdays.length,
      birthdaysThisWeekCount: upcomingBirthdays.length,
      noticesCount: notices.length,
      diaryPostsCount: activityPosts.length,
      todayPickupLogsCount: pickupLogs.length,
    },
    birthdays: {
      today: todayBirthdays,
      upcomingNext7Days: upcomingBirthdays,
      thisMonth: thisMonthBirthdays,
    },
    absentStudents: absentRecords.map((r) => ({
      studentId: r.studentId,
      nameBn: r.studentNameBn,
      rollNo: r.rollNo,
      className: r.className,
      phone: studentPhoneMap.get(r.studentId) || '',
      reason: r.absentReasonBn || '',
    })),
    lateStudents: lateRecords.map((r) => ({
      studentId: r.studentId,
      nameBn: r.studentNameBn,
      rollNo: r.rollNo,
      className: r.className,
      checkInTime: r.checkInTime || '',
    })),
    dueFeeInvoices: dueInvoices.map((i) => ({
      invoiceNo: i.invoiceNo,
      studentId: i.studentId,
      studentNameBn: i.studentNameBn,
      className: i.className,
      monthBn: i.monthBn,
      netAmount: i.netAmount,
      status: i.status,
      phone: studentPhoneMap.get(i.studentId) || '',
    })),
    studentsDirectory: students.map((s) => ({
      id: s.id,
      roll: s.rollNo,
      nameBn: s.nameBn,
      nameEn: s.nameEn,
      cls: s.className,
      sec: s.section,
      dob: s.birthDate,
      bg: s.bloodGroup,
      gender: s.gender,
      allergies: s.allergies || '',
      father: s.fatherNameBn,
      mother: s.motherNameBn,
      phone: s.emergencyPhone,
      addr: s.homeAddressBn || '',
      status: s.currentStatus,
      fee: s.monthlyFee || 0,
    })),
    staffDirectory: staffList,
    recentNotices: notices.slice(0, 10).map((n) => ({
      titleBn: n.titleBn,
      category: n.category,
      dateBn: n.dateBn,
      priority: n.priority,
      descriptionBn: (n.descriptionBn || '').slice(0, 180),
    })),
    recentDiaryPosts: activityPosts.slice(0, 10).map((p) => ({
      className: p.className,
      titleBn: p.titleBn,
      dateStr: p.dateStr,
      teacherNameBn: p.teacherNameBn,
      type: p.activityType,
      desc: (p.descriptionBn || '').slice(0, 140),
    })),
    recentPickups: pickupLogs.slice(0, 10).map((p) => ({
      studentNameBn: p.studentNameBn,
      className: p.className,
      pickupPersonNameBn: p.pickupPersonNameBn,
      relationBn: p.relationBn,
      time: p.timestamp,
      status: p.status,
    })),
  };
}

function makeAction(
  type: PortalAgentActionType,
  labelBn: string,
  params: Record<string, any>,
  requiresConfirmation: boolean
): PortalAgentAction {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    labelBn,
    params,
    requiresConfirmation,
    status: 'pending',
  };
}

export function runLocalAgentFallback(
  prompt: string,
  data: PortalAgentLiveData
): PortalAgentApiResult {
  const text = prompt.trim();
  const lower = text.toLowerCase();
  const isAdmin = isAdminLevelAgentRole(data.currentRole);
  const { students, invoices, attendanceRecords, notices, activityPosts } = data;

  // 1. Publish Notice intent
  if (/(নোটিশ|notice).*(দাও|তৈরি|পাবলিশ|লিখ|কর|জারি|বানাও|publish|create)|(স্কুল বন্ধ|ছুটি).*(নোটিশ|ঘোষণা)/i.test(text)) {
    if (!isAdmin) {
      return {
        provider: 'smart_local',
        replyBn:
          'অফিসিয়াল নোটিশ পাবলিশ করার অনুমতি শুধুমাত্র অ্যাডমিন, প্রিন্সিপাল বা পরিচালকের রয়েছে। তবে আমি আপনার জন্য একটি সুন্দর SMS বা ডায়েরি বার্তা ড্রাফট করে দিতে পারি!',
        actions: [],
        suggestions: ['ডিজিটাল ডায়েরিতে হোমওয়ার্ক লেখো', 'আজকের হাজিরার রিপোর্ট দাও'],
      };
    }

    const isHoliday = /বন্ধ|ছুটি|বৃষ্টি|দুর্যোগ|holiday/i.test(text);
    const isExam = /পরীক্ষা|exam|রেজাল্ট/i.test(text);
    const isUrgent = /জরুরি|আগামীকাল|বন্ধ|বৃষ্টি|urgent/i.test(text);

    const category = isUrgent ? 'urgent' : isHoliday ? 'holiday' : isExam ? 'exam' : 'event';
    const titleBn = isHoliday
      ? 'স্কুল বন্ধ ও ছুটি সংক্রান্ত জরুরি নোটিশ'
      : isExam
      ? 'পরীক্ষা সংক্রান্ত গুরুত্বপূর্ণ নোটিশ'
      : 'আনন্দ পাঠশালা — গুরুত্বপূর্ণ অফিসিয়াল নোটিশ';

    const descriptionBn = `সম্মানিত অভিভাবক ও শিক্ষার্থীগণ, জানানো যাচ্ছে যে — ${text.replace(/(একটি|একটা)?\s*(নোটিশ|notice)\s*(দাও|পাবলিশ করো|পাবলিশ কর|লিখে দাও|তৈরি করো|জারি করো)/gi, '').trim() || 'পরবর্তী নির্দেশনা না দেওয়া পর্যন্ত স্কুলের সময়সূচি অনুযায়ী কার্যক্রম চলবে'}। সকলকে প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য অনুরোধ করা হলো। — কর্তৃপক্ষ, আনন্দ পাঠশালা।`;

    return {
      provider: 'smart_local',
      replyBn: `আমি আপনার নির্দেশনা অনুযায়ী একটি নোটিশ প্রস্তুত করেছি। নিচের প্রিভিউ দেখে **"নিশ্চিত করুন"** বাটনে ক্লিক করলেই এটি নোটিশ বোর্ডে পাবলিশ হয়ে যাবে।`,
      actions: [
        makeAction(
          'publish_notice',
          'নোটিশ বোর্ডে পাবলিশ করুন',
          {
            titleBn,
            descriptionBn,
            category,
            priority: isUrgent ? 'urgent' : 'high',
            targetAudienceBn: 'সকল শিক্ষার্থী, অভিভাবক ও শিক্ষক',
            badgeBn: isUrgent ? 'জরুরি নোটিশ' : isHoliday ? 'ছুটির নোটিশ' : 'অফিসিয়াল নোটিশ',
            isPinned: isUrgent,
          },
          true
        ),
      ],
      suggestions: ['নোটিশ বোর্ড খোলো', 'অভিভাবকদের জরুরি ব্রডকাস্ট পাঠাও'],
    };
  }

  // 2. Digital Diary / Homework post intent
  if (/(ডায়েরি|ডায়েরি|হোমওয়ার্ক|হোমওয়ার্ক|বাড়ির কাজ|বাড়ির কাজ|diary|homework).*(দাও|লেখ|লিখ|অ্যাড|যোগ|পোস্ট|কর|add|post)/i.test(text)) {
    const className = detectClassFromText(text, data.loggedInAccount.assignedClass);
    const classBn = CLASS_LABELS_BN[className] || className;
    const isHomework = /হোমওয়ার্ক|হোমওয়ার্ক|বাড়ির কাজ|বাড়ির কাজ|পড়া|homework/i.test(text);

    const cleanedBody = text
      .replace(/(ডায়েরিতে|ডায়েরিতে|ডায়েরি|ডায়েরি|হোমওয়ার্ক|হোমওয়ার্ক|অ্যাড করো|অ্যাড কর|পোস্ট করো|পোস্ট কর|লিখে দাও|দাও)/gi, '')
      .trim();

    return {
      provider: 'smart_local',
      replyBn: `${classBn} শ্রেণির জন্য ${isHomework ? 'বাড়ির কাজ (হোমওয়ার্ক)' : 'ডিজিটাল ডায়েরি পোস্ট'} প্রস্তুত করেছি। নিচে দেখে কনফার্ম করুন।`,
      actions: [
        makeAction(
          'add_diary_post',
          `${classBn} — ডায়েরি পোস্ট করুন`,
          {
            className,
            titleBn: isHomework
              ? `${classBn} — আজকের বাড়ির কাজ (হোমওয়ার্ক)`
              : `${classBn} — আজকের শ্রেণি কার্যক্রম`,
            descriptionBn:
              cleanedBody || `${classBn} শ্রেণির আজকের নির্ধারিত পাঠ ও বাসার অনুশীলন সম্পন্ন করতে হবে।`,
            activityType: isHomework ? 'homework_task' : 'circle_time',
            subjectBn: /বাংলা/i.test(text)
              ? 'বাংলা'
              : /গণিত|অংক|অঙ্ক/i.test(text)
              ? 'গণিত'
              : /ইংরেজি|english/i.test(text)
              ? 'ইংরেজি'
              : 'সমন্বিত পাঠ',
            dueDateBn: 'আগামী ক্লাস',
          },
          true
        ),
      ],
      suggestions: ['ডিজিটাল ডায়েরি পেজে যাও', 'আজকের হাজিরা দেখাও'],
    };
  }

  // 3. Broadcast notification intent
  if (/(ব্রডকাস্ট|নোটিফিকেশন|অ্যালার্ট|broadcast|notification).*(পাঠাও|দাও|কর|send)/i.test(text)) {
    if (!isAdmin) {
      return {
        provider: 'smart_local',
        replyBn: 'সকল অভিভাবককে সরাসরি ব্রডকাস্ট পাঠানোর অনুমতি শুধুমাত্র অ্যাডমিন ও প্রিন্সিপালের রয়েছে।',
        actions: [],
        suggestions: ['বকেয়া ফির SMS ড্রাফট করো', 'আজকের হাজিরা দেখাও'],
      };
    }
    return {
      provider: 'smart_local',
      replyBn: 'সকল অভিভাবক ও স্টাফের জন্য পুশ নোটিফিকেশন ব্রডকাস্ট প্রস্তুত করেছি। কনফার্ম করলেই পাঠানো হবে।',
      actions: [
        makeAction(
          'send_broadcast',
          'পুশ ব্রডকাস্ট পাঠান',
          {
            titleBn: '🔔 আনন্দ পাঠশালা — জরুরি ঘোষণা',
            bodyBn: text,
            targetRole: /স্টাফ|শিক্ষক|staff|teacher/i.test(text) ? 'all_staff' : 'parent',
            priority: 'high',
          },
          true
        ),
      ],
      suggestions: ['নোটিশ বোর্ড খোলো'],
    };
  }

  // 4. SMS Draft intent (Due fee or absent reminder)
  if (/(sms|এসএমএস|মেসেজ).*(ড্রাফট|লিখ|তৈরি|বানাও|রিমাইন্ডার|draft)/i.test(text)) {
    const isAbsentSms = /অনুপস্থিত|হাজিরা|absent/i.test(text);
    if (isAbsentSms) {
      const absentList = attendanceRecords.filter((r) => r.status === 'absent');
      const recipients = absentList.slice(0, 15).map((r) => {
        const st = students.find((s) => s.id === r.studentId);
        return {
          nameBn: r.studentNameBn,
          phone: st?.emergencyPhone || 'নম্বর নেই',
          className: CLASS_LABELS_BN[r.className] || r.className,
        };
      });
      return {
        provider: 'smart_local',
        replyBn: `আজ অনুপস্থিত ${toBnDigits(absentList.length)} জন শিক্ষার্থীর অভিভাবকের জন্য SMS ড্রাফট তৈরি করেছি। এক ক্লিকে কপি করে ব্যবহার করতে পারবেন।`,
        actions: [
          makeAction(
            'draft_sms',
            'অনুপস্থিতি রিমাইন্ডার SMS',
            {
              titleBn: 'অনুপস্থিত শিক্ষার্থীদের অভিভাবকের জন্য SMS',
              messageBn:
                'আসসালামু আলাইকুম। আনন্দ পাঠশালা থেকে জানানো যাচ্ছে যে আপনার সন্তান আজ স্কুলে অনুপস্থিত রয়েছে। কোনো সমস্যা থাকলে অনুগ্রহ করে শ্রেণি শিক্ষকের সাথে যোগাযোগ করুন। ধন্যবাদ।',
              recipients,
            },
            false
          ),
        ],
        suggestions: ['হাজিরা মডিউলে যাও', 'বকেয়া ফির তালিকা দেখাও'],
      };
    }

    const dueList = invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
    const recipients = dueList.slice(0, 15).map((inv) => {
      const st = students.find((s) => s.id === inv.studentId);
      return {
        nameBn: inv.studentNameBn,
        phone: st?.emergencyPhone || 'নম্বর নেই',
        className: CLASS_LABELS_BN[inv.className] || inv.className,
      };
    });

    return {
      provider: 'smart_local',
      replyBn: `বকেয়া ফি থাকা ${toBnDigits(dueList.length)} জন শিক্ষার্থীর অভিভাবকের জন্য বিনীত SMS রিমাইন্ডার ড্রাফট তৈরি করেছি।`,
      actions: [
        makeAction(
          'draft_sms',
          'বকেয়া ফি রিমাইন্ডার SMS',
          {
            titleBn: 'বকেয়া টিউশন ফি রিমাইন্ডার SMS',
            messageBn:
              'আসসালামু আলাইকুম। সম্মানিত অভিভাবক, আনন্দ পাঠশালার চলতি মাসের টিউশন ফি অনুগ্রহ করে দ্রুত পরিশোধ করার জন্য অনুরোধ করা হলো। ইতিমধ্যে পরিশোধ করে থাকলে এই বার্তাটি উপেক্ষা করুন। ধন্যবাদ।',
            recipients,
          },
          false
        ),
      ],
      suggestions: ['ফি ও হিসাব বিভাগে যাও', 'আজকের সারসংক্ষেপ দাও'],
    };
  }

  // 4.5 Birthday Query
  if (/জন্মদিন|বার্থডে|birthday|bday/i.test(text)) {
    let matches: ReturnType<typeof getStudentsWithBirthdayThisWeek> = [];
    try {
      matches = getStudentsWithBirthdayThisWeek(students);
    } catch {}
    const todayList = matches.filter((m) => m.isToday);
    const upcomingList = matches.filter((m) => !m.isToday);

    let reply = '';
    if (todayList.length > 0) {
      reply += `🎂 **আজকে যাদের জন্মদিন (${toBnDigits(todayList.length)} জন):**\n` +
        todayList
          .map(
            (m, i) =>
              `${toBnDigits(i + 1)}. ${m.student.nameBn} (${CLASS_LABELS_BN[m.student.className] || m.student.className}, রোল ${toBnDigits(m.student.rollNo)})`
          )
          .join('\n');
    } else {
      reply += 'আজকে কোনো শিক্ষার্থীর জন্মদিন নেই।';
    }

    if (upcomingList.length > 0) {
      reply += `\n\n🎈 **আগামী ৭ দিনের জন্মদিন (${toBnDigits(upcomingList.length)} জন):**\n` +
        upcomingList
          .slice(0, 6)
          .map(
            (m, i) =>
              `${toBnDigits(i + 1)}. ${m.student.nameBn} (${CLASS_LABELS_BN[m.student.className] || m.student.className}) — ${toBnDigits(m.daysUntil)} দিন পর`
          )
          .join('\n');
    }

    return {
      provider: 'smart_local',
      replyBn: reply,
      actions: [],
      suggestions: ['আজকের হাজিরা দেখাও', 'বকেয়া ফি তালিকা দেখাও'],
    };
  }

  // 5. Attendance Query
  if (/অনুপস্থিত|হাজিরা|উপস্থিত|দেরি|absent|present|attendance/i.test(text) && !/(পেজে যাও|মডিউলে যাও|খোলো|open|go to)/i.test(text)) {
    const filterClass = /(হাতেখড়ি|প্লে|নার্সারি|কেজি|ক্লাস|hatekhori|play|nursery|kg|class)/i.test(text)
      ? detectClassFromText(text)
      : null;

    const scoped = filterClass
      ? attendanceRecords.filter((r) => r.className === filterClass)
      : attendanceRecords;

    const present = scoped.filter((r) => r.status === 'present');
    const absent = scoped.filter((r) => r.status === 'absent');
    const late = scoped.filter((r) => r.status === 'late');

    const scopeTitle = filterClass ? `${CLASS_LABELS_BN[filterClass]} শ্রেণির` : 'সকল শ্রেণির';
    const absentNames =
      absent.length > 0
        ? `\n\n**অনুপস্থিত শিক্ষার্থী (${toBnDigits(absent.length)} জন):**\n` +
          absent
            .slice(0, 10)
            .map(
              (r, idx) =>
                `${toBnDigits(idx + 1)}. ${r.studentNameBn} (রোল ${toBnDigits(r.rollNo)}, ${CLASS_LABELS_BN[r.className] || r.className})`
            )
            .join('\n')
        : '\n\nআজ কোনো শিক্ষার্থী অনুপস্থিত নেই! 🎉';

    return {
      provider: 'smart_local',
      replyBn: `📊 **আজকের হাজিরা রিপোর্ট (${scopeTitle}):**\n• উপস্থিত: **${toBnDigits(present.length)} জন**\n• অনুপস্থিত: **${toBnDigits(absent.length)} জন**\n• দেরিতে এসেছে: **${toBnDigits(late.length)} জন**${absentNames}`,
      actions: [],
      suggestions: [
        'অনুপস্থিত অভিভাবকদের SMS ড্রাফট করো',
        'হাজিরা মডিউলে যাও',
        'বকেয়া ফি তালিকা দেখাও',
      ],
    };
  }

  // 6. Fee / Due Query
  if (/বকেয়া|বকেয়া|ফি|টাকা|আদায়|আদায়|ইনভয়েস|due|fee|unpaid|overdue/i.test(text) && !/(পেজে যাও|মডিউলে যাও|খোলো|open|go to)/i.test(text)) {
    const paid = invoices.filter((i) => i.status === 'paid');
    const due = invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
    const totalCollected = paid.reduce((sum, i) => sum + (i.netAmount || 0), 0);
    const totalDue = due.reduce((sum, i) => sum + (i.netAmount || 0), 0);

    const dueListStr =
      due.length > 0
        ? `\n\n**বকেয়া তালিকা (শীর্ষ ${toBnDigits(Math.min(due.length, 8))} জন):**\n` +
          due
            .slice(0, 8)
            .map(
              (inv, idx) =>
                `${toBnDigits(idx + 1)}. ${inv.studentNameBn} (${CLASS_LABELS_BN[inv.className] || inv.className}) — ৳${toBnDigits(inv.netAmount)} (${inv.monthBn})`
            )
            .join('\n')
        : '\n\nকোনো বকেয়া ফি নেই! ✅';

    return {
      provider: 'smart_local',
      replyBn: `💰 **ফি ও হিসাব সারসংক্ষেপ:**\n• মোট আদায়কৃত: **৳${toBnDigits(totalCollected.toLocaleString('en-US'))}** (${toBnDigits(paid.length)} টি ইনভয়েস)\n• মোট বকেয়া: **৳${toBnDigits(totalDue.toLocaleString('en-US'))}** (${toBnDigits(due.length)} টি ইনভয়েস)${dueListStr}`,
      actions: [],
      suggestions: ['বকেয়া ফির SMS ড্রাফট করো', 'ফি ও হিসাব বিভাগে যাও'],
    };
  }

  // 7. Navigation Intent
  const navMap: Array<{ pattern: RegExp; tab: string }> = [
    { pattern: /হাজিরা|বায়োমেট্রিক|attendance|biometric/i, tab: 'attendance' },
    { pattern: /ফি|হিসাব|টাকা|fee|account/i, tab: 'fees' },
    { pattern: /শিক্ষার্থী|স্টুডেন্ট|তালিকা|student|directory/i, tab: 'students' },
    { pattern: /নোটিশ|notice/i, tab: 'notices' },
    { pattern: /ডায়েরি|ডায়েরি|diary/i, tab: 'diary' },
    { pattern: /হোমওয়ার্ক|হোমওয়ার্ক|বাড়ির কাজ|homework/i, tab: 'homework' },
    { pattern: /রুটিন|routine/i, tab: 'routine' },
    { pattern: /রেজাল্ট|ফলাফল|পরীক্ষা|result|exam/i, tab: 'results' },
    { pattern: /স্বাস্থ্য|হেলথ|health/i, tab: 'health' },
    { pattern: /পিকআপ|গেট|pickup/i, tab: 'pickup' },
    { pattern: /চ্যাট|মেসেজ|chat|message/i, tab: 'messages' },
    { pattern: /স্টাফ|শিক্ষক|কর্মচারী|staff|teacher/i, tab: 'staff' },
    { pattern: /আইডি কার্ড|id\s*card/i, tab: 'idcards' },
    { pattern: /ভর্তি|অ্যাডমিশন|admission/i, tab: 'admissions' },
    { pattern: /ক্যালেন্ডার|calendar/i, tab: 'calendar' },
    { pattern: /সম্পদ|ইনভেন্টরি|inventory|asset/i, tab: 'inventory' },
    { pattern: /গ্যালারি|ছবি|gallery/i, tab: 'gallery' },
    { pattern: /মূল্যায়ন|স্কিল|skill/i, tab: 'skills' },
    { pattern: /ড্যাশবোর্ড|হোম|overview|dashboard|home/i, tab: 'overview' },
  ];

  if (/(যাও|খোলো|খুলো|দেখাও|নিয়ে যাও|নিয়ে যাও|ওপেন|পেজ|মডিউল|open|go to|navigate|show)/i.test(text)) {
    const matchedNav = navMap.find((n) => n.pattern.test(text));
    if (matchedNav) {
      const label = TAB_LABELS_BN[matchedNav.tab] || matchedNav.tab;
      return {
        provider: 'smart_local',
        replyBn: `ঠিক আছে! আপনাকে এখন **${label}** মডিউলে নিয়ে যাচ্ছি।`,
        actions: [
          makeAction('navigate', `${label} খুলুন`, { tab: matchedNav.tab }, false),
        ],
        suggestions: ['আজকের সারসংক্ষেপ দাও', 'আজ কে অনুপস্থিত আছে?'],
      };
    }
  }

  // 8. Student Lookup by Name or Roll
  const matchedStudent = students.find(
    (s) =>
      (s.nameBn && text.includes(s.nameBn)) ||
      (s.nameEn && lower.includes(s.nameEn.toLowerCase())) ||
      (s.rollNo && new RegExp(`রোল\\s*${s.rollNo}|roll\\s*${s.rollNo}`, 'i').test(text))
  );

  if (matchedStudent) {
    const stInvoices = invoices.filter(
      (i) => i.studentId === matchedStudent.id && (i.status === 'unpaid' || i.status === 'overdue')
    );
    const stDue = stInvoices.reduce((sum, i) => sum + (i.netAmount || 0), 0);
    const stAtt = attendanceRecords.find((r) => r.studentId === matchedStudent.id);
    const attStatusBn =
      stAtt?.status === 'present'
        ? 'উপস্থিত ✅'
        : stAtt?.status === 'absent'
        ? 'অনুপস্থিত ❌'
        : stAtt?.status === 'late'
        ? 'দেরি ⏰'
        : 'তথ্য নেই';

    return {
      provider: 'smart_local',
      replyBn: `🎓 **শিক্ষার্থীর তথ্য — ${matchedStudent.nameBn}**\n• শ্রেণি: **${CLASS_LABELS_BN[matchedStudent.className] || matchedStudent.className}** (রোল: ${toBnDigits(matchedStudent.rollNo)})\n• পিতা / মাতা: ${matchedStudent.fatherNameBn} / ${matchedStudent.motherNameBn}\n• জরুরি ফোন: **${matchedStudent.emergencyPhone}**\n• রক্তের গ্রুপ: ${matchedStudent.bloodGroup || 'উল্লেখ নেই'}\n• আজকের হাজিরা: **${attStatusBn}**\n• বকেয়া ফি: **৳${toBnDigits(stDue)}**`,
      actions: [],
      suggestions: ['শিক্ষার্থী তালিকায় যাও', 'আজকের হাজিরা দেখাও'],
    };
  }

  // 9. Daily School Summary (default helpful summary)
  const presentCount = attendanceRecords.filter((r) => r.status === 'present').length;
  const absentCount = attendanceRecords.filter((r) => r.status === 'absent').length;
  const dueInvoices = invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const totalDue = dueInvoices.reduce((sum, i) => sum + (i.netAmount || 0), 0);

  return {
    provider: 'smart_local',
    replyBn: `আসসালামু আলাইকুম **${data.loggedInAccount.nameBn}**! আজকের আনন্দ পাঠশালা সারসংক্ষেপ:\n• মোট শিক্ষার্থী: **${toBnDigits(students.length)} জন**\n• আজকের হাজিরা: উপস্থিত **${toBnDigits(presentCount)}**, অনুপস্থিত **${toBnDigits(absentCount)}**\n• বকেয়া ফি: **${toBnDigits(dueInvoices.length)} টি ইনভয়েস (৳${toBnDigits(totalDue.toLocaleString('en-US'))})**\n• সক্রিয় নোটিশ: **${toBnDigits(notices.length)} টি** · ডায়েরি পোস্ট: **${toBnDigits(activityPosts.length)} টি**\n\nআপনি মুখে বলে বা লিখে যেকোনো কমান্ড দিতে পারেন!`,
    actions: [],
    suggestions: isAdmin
      ? [
          'আজ কে অনুপস্থিত আছে?',
          'বকেয়া ফি তালিকা দেখাও',
          'আগামীকাল স্কুল বন্ধের নোটিশ তৈরি করো',
        ]
      : [
          'আজ কে অনুপস্থিত আছে?',
          'নার্সারি ক্লাসের ডায়েরিতে হোমওয়ার্ক অ্যাড করো',
          'হাজিরা মডিউলে যাও',
        ],
  };
}

export async function runPortalAgentCommand(
  prompt: string,
  history: Array<{ role: 'user' | 'assistant'; text: string }>,
  data: PortalAgentLiveData,
  wantVoiceAudio = false
): Promise<PortalAgentApiResult> {
  const snapshot = buildPortalContextSnapshot(data);

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 18000);

    const response = await fetch('/api/portal-agent', {
      method: 'POST',
      headers: await getAuthorizedJsonHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        prompt,
        wantVoiceAudio,
        history: history.slice(-6),
        userRole: data.currentRole,
        userNameBn: data.loggedInAccount.nameBn,
        assignedClass: data.loggedInAccount.assignedClass,
        currentTab: data.currentTab,
        contextSnapshot: snapshot,
      }),
    });

    window.clearTimeout(timeoutId);

    if (response.ok) {
      const json = (await response.json()) as {
        ok?: boolean;
        fallback?: boolean;
        replyBn?: string;
        replyAudioBase64?: string;
        replyAudioMimeType?: string;
        actions?: Array<{
          type: PortalAgentActionType;
          labelBn?: string;
          requiresConfirmation?: boolean;
          params?: Record<string, any>;
        }>;
        suggestions?: string[];
      };

      if (json.ok && json.replyBn) {
        const actions: PortalAgentAction[] = (json.actions || []).map((a) => ({
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: a.type,
          labelBn: a.labelBn || 'কাজটি সম্পন্ন করুন',
          requiresConfirmation:
            a.type === 'navigate' || a.type === 'draft_sms'
              ? false
              : a.requiresConfirmation !== false,
          params: a.params || {},
          status: 'pending',
        }));

        return {
          provider: 'gemini',
          replyBn: json.replyBn,
          replyAudioBase64: json.replyAudioBase64 || undefined,
          replyAudioMimeType: json.replyAudioMimeType || undefined,
          actions,
          suggestions: Array.isArray(json.suggestions) ? json.suggestions.slice(0, 3) : [],
        };
      }
    }
  } catch {
    // Gracefully fall back to smart local Bangla command engine
  }

  return runLocalAgentFallback(prompt, data);
}

export async function runPortalAgentAudioCommand(
  audioBase64: string,
  audioMimeType: string,
  history: Array<{ role: 'user' | 'assistant'; text: string }>,
  data: PortalAgentLiveData
): Promise<PortalAgentApiResult & { errorBn?: string }> {
  const snapshot = buildPortalContextSnapshot(data);

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 28000);

    const response = await fetch('/api/portal-agent', {
      method: 'POST',
      headers: await getAuthorizedJsonHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        audioBase64,
        audioMimeType,
        wantVoiceAudio: true,
        history: history.slice(-6),
        userRole: data.currentRole,
        userNameBn: data.loggedInAccount.nameBn,
        assignedClass: data.loggedInAccount.assignedClass,
        currentTab: data.currentTab,
        contextSnapshot: snapshot,
      }),
    });

    window.clearTimeout(timeoutId);

    if (response.ok) {
      const json = (await response.json()) as {
        ok?: boolean;
        fallback?: boolean;
        reason?: string;
        transcriptBn?: string;
        replyBn?: string;
        replyAudioBase64?: string;
        replyAudioMimeType?: string;
        actions?: Array<{
          type: PortalAgentActionType;
          labelBn?: string;
          requiresConfirmation?: boolean;
          params?: Record<string, any>;
        }>;
        suggestions?: string[];
      };

      if (json.ok && json.replyBn) {
        const actions: PortalAgentAction[] = (json.actions || []).map((a) => ({
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: a.type,
          labelBn: a.labelBn || 'কাজটি সম্পন্ন করুন',
          requiresConfirmation:
            a.type === 'navigate' || a.type === 'draft_sms'
              ? false
              : a.requiresConfirmation !== false,
          params: a.params || {},
          status: 'pending',
        }));

        return {
          provider: 'gemini',
          transcriptBn: json.transcriptBn || '🎤 বাংলা ভয়েস কমান্ড',
          replyBn: json.replyBn,
          replyAudioBase64: json.replyAudioBase64 || undefined,
          replyAudioMimeType: json.replyAudioMimeType || undefined,
          actions,
          suggestions: Array.isArray(json.suggestions) ? json.suggestions.slice(0, 3) : [],
        };
      }

      if (json.fallback) {
        return {
          provider: 'smart_local',
          replyBn: '',
          actions: [],
          suggestions: [],
          errorBn: json.reason
            ? `AI ভয়েস ত্রুটি: ${json.reason.slice(0, 90)}`
            : 'সার্ভারে GEMINI_API_KEY কাজ করছে না। Vercel-এ Key যাচাই করুন।',
        };
      }
    }
  } catch {
    // Fall through to error message
  }

  return {
    provider: 'smart_local',
    replyBn: '',
    actions: [],
    suggestions: [],
    errorBn: 'ভয়েস অডিও সার্ভারে পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
  };
}
