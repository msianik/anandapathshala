import React, { useState, useEffect } from 'react';
import {
  Student,
  ActivityPost,
  PickupEvent,
  FeeInvoice,
  AttendanceRecord,
  SkillAssessment,
  FcmNotification,
  PortalAccount,
  ClassRoutinePeriod,
  DayOfWeek,
  SchoolClass,
  WeeklyClassProgressRecord,
} from '../../types/school';
import { calculateAttendanceStats, getSchoolClassNameBn, toBengaliNumber, isSameSchoolClass, normalizeIdentifier } from '../../utils/schoolLogic';
import {
  getClassRoutines,
  getPeriodsForClass,
  getPeriodsForTeacher,
  getTodayDayOfWeek,
  getDayNameBn,
  getPeriodLiveStatus,
  isFridayToday,
  ROUTINE_UPDATE_EVENT,
  DAYS_OF_WEEK_CONFIG,
  exportClassRoutineToCsv,
  downloadClassRoutineCsv,
  getClassWeeklyProgress,
  WEEKLY_PROGRESS_UPDATE_EVENT,
  getHomeworkSubmissionTypeLabelBn,
  getResourceById,
} from '../../utils/routineLogic';
import { getDaysUntilDueDate } from '../../utils/feeReminderLogic';
import {
  getStudentFeeConfig,
  getStudentCompleteInvoicesList,
  STUDENT_FEE_CONFIG_EVENT,
} from '../../utils/feeManagementLogic';
import { getStudentHomeworkRecordForDate } from '../../utils/homeworkChecklistLogic';
import {
  downloadInvoicePdfReceipt,
  getReceiptPdfFileName,
} from '../../utils/pdfReceiptGenerator';
import {
  getStudentBirthdayInfo,
  getStudentsWithBirthdayThisWeek,
  StudentBirthdayMatch,
} from '../../utils/birthdayLogic';
import { BirthdayCelebrationWidget } from '../BirthdayCelebrationWidget';
import { SCHOOL_TEACHERS } from '../../data/mockData';
import { getStoredStaffMembers, TEACHERS_UPDATED_EVENT, STAFF_CHANGE_EVENT } from '../../utils/staffManagementLogic';
import { ClassroomAttendanceOverviewChart } from '../ClassroomAttendanceOverviewChart';
import { getBiometricLogs, isTimestampOrDateToday } from '../../utils/biometricAttendanceLogic';
import {
  BookOpen,
  CalendarCheck,
  Award,
  ShieldAlert,
  BellRing,
  CheckCircle2,
  ArrowRight,
  Heart,
  ShieldCheck,
  CreditCard,
  Clock,
  Phone,
  Sparkles,
  Send,
  AlertTriangle,
  Smile,
  UserCheck,
  FileSpreadsheet,
  Calendar,
  Printer,
  RefreshCw,
  Eye,
  Coffee,
  X,
  GraduationCap,
  MapPin,
  ClipboardList,
  Download,
  FileText,
  BadgeCheck,
  Receipt,
  Cake,
  PartyPopper,
  Gift,
  IdCard,
  MessageSquare,
  Building2,
  LayoutGrid,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  StudentPortalThemeId,
  getStoredTeacherPortalTheme,
  getPortalThemeInfo,
  TEACHER_PORTAL_THEME_CHANGE_EVENT,
} from '../../utils/studentPortalTheme';

interface TeacherPortalDashboardProps {
  account: PortalAccount;
  students: Student[];
  invoices?: FeeInvoice[];
  activityPosts: ActivityPost[];
  attendanceRecords: AttendanceRecord[];
  fcmNotifications: FcmNotification[];
  onNavigateTab: (tab: string) => void;
  onOpenNotifications: () => void;
  onMarkNotificationRead: (id: string) => void;
}

export const TeacherPortalDashboard: React.FC<TeacherPortalDashboardProps> = ({
  account,
  students,
  invoices = [],
  activityPosts,
  attendanceRecords,
  fcmNotifications,
  onNavigateTab,
  onOpenNotifications,
  onMarkNotificationRead,
}) => {
  const teacherAssignedClass: SchoolClass =
    (account.assignedClass as SchoolClass) || 'Nursery';

  const [liveFacultyList, setLiveFacultyList] = useState<TeacherMember[]>(() => getStoredStaffMembers());
  const [portalTheme, setPortalTheme] = useState<StudentPortalThemeId>(() =>
    getStoredTeacherPortalTheme()
  );

  useEffect(() => {
    const handleTeacherThemeSync = (e: Event) => {
      const next = (e as CustomEvent)?.detail?.theme || getStoredTeacherPortalTheme();
      setPortalTheme(next);
    };
    window.addEventListener(TEACHER_PORTAL_THEME_CHANGE_EVENT, handleTeacherThemeSync);
    window.addEventListener('storage', handleTeacherThemeSync);
    return () => {
      window.removeEventListener(TEACHER_PORTAL_THEME_CHANGE_EVENT, handleTeacherThemeSync);
      window.removeEventListener('storage', handleTeacherThemeSync);
    };
  }, []);

  const teacherHeroThemeClass: Record<StudentPortalThemeId, string> = {
    classic:
      'bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white border border-indigo-800/60 shadow-lg',
    bento:
      'bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 text-white border border-emerald-500/30 shadow-md',
    'smart-app':
      'bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 text-white border border-teal-300/40 shadow-lg',
    'elegant-split':
      'bg-gradient-to-br from-emerald-950 via-emerald-900 to-amber-800 text-white border-2 border-amber-400/50 shadow-xl',
    playful:
      'bg-gradient-to-br from-[#58CC02] via-[#1CB0F6] to-[#0284c7] text-white border-2 border-b-4 border-sky-200 shadow-lg',
    apple:
      'bg-gradient-to-br from-zinc-950 via-neutral-900 to-zinc-800 text-white border border-zinc-700/80 shadow-sm',
    'dark-glass':
      'bg-slate-900/75 backdrop-blur-xl text-white border border-emerald-400/30 shadow-[0_0_40px_-10px_rgba(16,185,129,0.35)]',
    illustrated:
      'bg-gradient-to-br from-rose-500 via-amber-500 to-emerald-600 text-white border-2 border-amber-200/70 shadow-lg',
  };

  const activeThemeInfo = getPortalThemeInfo(portalTheme);

  useEffect(() => {
    const handleSync = () => setLiveFacultyList(getStoredStaffMembers());
    window.addEventListener(TEACHERS_UPDATED_EVENT, handleSync);
    window.addEventListener(STAFF_CHANGE_EVENT, handleSync);
    window.addEventListener('ananda_staff_changed', handleSync);
    return () => {
      window.removeEventListener(TEACHERS_UPDATED_EVENT, handleSync);
      window.removeEventListener(STAFF_CHANGE_EVENT, handleSync);
      window.removeEventListener('ananda_staff_changed', handleSync);
    };
  }, []);
  const teacherClassStudents = React.useMemo(() => {
    const matched = students.filter((s) => s.className === teacherAssignedClass);
    return matched.length > 0 ? matched : students;
  }, [students, teacherAssignedClass]);

  const teacherClassDueRows = React.useMemo(() => {
    return teacherClassStudents.map((std) => {
      const stdInvs = getStudentCompleteInvoicesList(std, invoices);
      const unpaidInvs = stdInvs.filter((inv) => inv.status !== 'paid');
      const dueAmount = unpaidInvs.reduce((sum, inv) => sum + inv.netAmount, 0);
      return {
        student: std,
        unpaidInvoices: unpaidInvs,
        dueAmount,
        unpaidMonths: unpaidInvs.map((i) => i.monthBn),
      };
    });
  }, [teacherClassStudents, invoices]);

  const studentsWithDues = React.useMemo(
    () => teacherClassDueRows.filter((r) => r.dueAmount > 0),
    [teacherClassDueRows]
  );

  const totalClassDueAmount = React.useMemo(
    () => studentsWithDues.reduce((sum, r) => sum + r.dueAmount, 0),
    [studentsWithDues]
  );

  const attendanceStats = calculateAttendanceStats(attendanceRecords);
  const urgentPickups = fcmNotifications.filter((n) => n.type === 'urgent_pickup');
  const inClassStudents = teacherClassStudents.filter((s) => s.currentStatus === 'in_class');

  // Real-time Class Routines State
  const [allRoutines, setAllRoutines] = useState<ClassRoutinePeriod[]>(() => getClassRoutines());
  const [showWeeklyModal, setShowWeeklyModal] = useState<boolean>(false);
  const [selectedDayTab, setSelectedDayTab] = useState<DayOfWeek>(() => getTodayDayOfWeek());

  useEffect(() => {
    const handleRoutineSync = () => {
      setAllRoutines(getClassRoutines());
    };
    window.addEventListener(ROUTINE_UPDATE_EVENT, handleRoutineSync);
    return () => window.removeEventListener(ROUTINE_UPDATE_EVENT, handleRoutineSync);
  }, []);

  // Birthday Celebrations This Week State
  const classBirthdayMatches = React.useMemo(
    () => getStudentsWithBirthdayThisWeek(teacherClassStudents),
    [teacherClassStudents]
  );
  const allSchoolBirthdayMatches = React.useMemo(
    () => getStudentsWithBirthdayThisWeek(students),
    [students]
  );
  const [birthdayScope, setBirthdayScope] = useState<'class' | 'school'>('class');
  const [selectedBirthdayStudent, setSelectedBirthdayStudent] = useState<StudentBirthdayMatch | null>(null);
  const [customWishMessage, setCustomWishMessage] = useState<string>('');
  const [birthdayWishToast, setBirthdayWishToast] = useState<{
    studentName: string;
    message: string;
  } | null>(null);

  const todayDay = getTodayDayOfWeek();
  const isFriday = isFridayToday();

  // Find all periods for this teacher across all days
  const teacherPeriods = getPeriodsForTeacher(allRoutines, account.nameBn || account.username);
  const assignedClassPeriods = account.assignedClass
    ? getPeriodsForClass(allRoutines, account.assignedClass)
    : [];
  const effectiveTeacherPeriods = teacherPeriods.length > 0 ? teacherPeriods : assignedClassPeriods;
  const todayPeriods = effectiveTeacherPeriods.filter((p) => p.day === todayDay && !p.isBreak);
  const weeklyPeriodsForSelectedDay = effectiveTeacherPeriods.filter((p) => p.day === selectedDayTab);

  return (
    <div className="space-y-6">
      {/* Dedicated Teacher Classroom Banner (Theme-Aware across all 8 Portal Themes) */}
      <div
        className={`rounded-3xl p-5 sm:p-7 space-y-5 transition-all duration-300 ${teacherHeroThemeClass[portalTheme]}`}
      >
        {/* Top Row: Teacher Profile Header (Clean, Responsive, No Horizontal Squeeze) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/15">
          <div className="flex items-center gap-3.5 sm:gap-4.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={account.avatarUrl || '/assets/fb/photo-2.jpg'}
                alt={account.nameBn}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-amber-300 bg-white p-0.5 shadow-md"
              />
              <span
                className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-slate-900 rounded-full"
                title="সক্রিয় ও অনলাইন"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>শিক্ষক ক্লাসরুম পোর্টাল</span>
                </span>
                <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>সক্রিয় শিক্ষাবর্ষ ২০২৬</span>
                </span>
                {portalTheme !== 'classic' && (
                  <span className="inline-flex items-center gap-1 bg-white/15 text-white border border-white/25 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                    <span>{activeThemeInfo.emoji}</span>
                    <span>{activeThemeInfo.shortNameBn}</span>
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white truncate">
                স্বাগতম, {account.nameBn}
              </h2>

              <p className="text-xs sm:text-sm text-indigo-200/90 font-medium flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-white">{account.roleTitleBn}</span>
                <span>·</span>
                <span>
                  দায়িত্বপ্রাপ্ত শ্রেণি:{' '}
                  <strong className="text-amber-300 font-bold">
                    {getSchoolClassNameBn(teacherAssignedClass)}
                  </strong>
                </span>
                <span>·</span>
                <span className="text-indigo-300">আনন্দ পাঠশালা, কুষ্টিয়া</span>
              </p>
            </div>
          </div>

          {/* Quick Classroom Snapshot Stats on the Right */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-start md:self-center">
            <div className="px-3.5 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center min-w-[90px]">
              <div className="text-[10px] uppercase font-bold text-indigo-200">শ্রেণির শিক্ষার্থী</div>
              <div className="text-lg sm:text-xl font-black text-amber-300 font-mono">
                {toBengaliNumber(teacherClassStudents.length)} জন
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center min-w-[90px]">
              <div className="text-[10px] uppercase font-bold text-emerald-200">আজ উপস্থিত</div>
              <div className="text-lg sm:text-xl font-black text-emerald-300 font-mono">
                {toBengaliNumber(inClassStudents.length)} জন
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Dedicated Responsive Menus Underneath */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-200 px-0.5">
            <div className="flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4 text-amber-400" />
              <span className="text-white font-black text-xs sm:text-sm">শিক্ষক ক্লাসরুম অ্যাকশন মেনু</span>
            </div>
            <span className="text-[11px] text-indigo-300 hidden sm:inline">
              সরাসরি প্রয়োজনীয় মডিউলে কাজ করুন
            </span>
          </div>

          {/* 10 Action Buttons Arranged into a Beautiful 2/3/5 Responsive Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab('results')}
              className="p-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-emerald-500/40"
              title="পরীক্ষার বিষয়ভিত্তিক নম্বর এন্ট্রি ও শিক্ষার্থীদের রঙিন রিপোর্ট কার্ড তৈরি করুন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">ফলাফল ও মার্ক</div>
                <div className="text-[10px] text-emerald-100 truncate">নম্বর এন্ট্রি ও রিপোর্ট</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('homework')}
              className="p-3 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-amber-400"
              title="শিক্ষার্থীর খাতা মূল্যায়ন, হোমওয়ার্ক চেকলিস্ট ও স্টার রেটিং"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-amber-200" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">হোমওয়ার্ক চেকলিস্ট</div>
                <div className="text-[10px] text-amber-100 truncate">খাতা মূল্যায়ন ও স্টার</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('attendance')}
              className="p-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-amber-300"
              title="দৈনিক ক্লাসরুম হাজিরা নিন ও এসএমএস নিশ্চিত করুন"
            >
              <div className="w-8 h-8 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-4 h-4 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">ক্লাসরুম হাজিরা</div>
                <div className="text-[10px] text-slate-800 truncate">রোল কল ও এসএমএস</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('messages')}
              className="p-3 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-teal-400"
              title="অভিভাবকদের সাথে চ্যাট ও সরাসরি বার্তা বিনিময়"
            >
              <div className="w-8 h-8 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">অভিভাবক চ্যাট</div>
                <div className="text-[10px] text-slate-800 truncate">সরাসরি বার্তা বিনিময়</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('messages')}
              className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-indigo-400/40"
              title="সহকর্মী শিক্ষক ও স্টাফদের অভ্যন্তরীণ কমনরুম ও প্রক্সি সমন্বয়"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">শিক্ষক কমনরুম</div>
                <div className="text-[10px] text-indigo-200 truncate">সহকর্মী ও স্টাফ চ্যাট</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('health')}
              className="p-3 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-700 hover:from-rose-700 hover:to-pink-800 text-white flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-rose-500/40"
              title="শিশুদের উচ্চতা, ওজন, BMI ও জরুরি অ্যালার্জি রেকর্ড মনিটর করুন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">স্বাস্থ্য ও অ্যালার্জি</div>
                <div className="text-[10px] text-rose-100 truncate">BMI ও পুষ্টি প্রোফাইল</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('attendance')}
              className="p-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-emerald-400/40"
              title="মাসিক হাজিরা সামারি রিপোর্ট ও CSV এক্সপোর্ট করুন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">মাসিক হাজিরা CSV</div>
                <div className="text-[10px] text-emerald-100 truncate">মাসিক রিপোর্ট ডাউনলোড</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('diary')}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center gap-2.5 text-left transition-all cursor-pointer hover:scale-[1.02] border border-white/20 backdrop-blur-xs"
              title="ডিজিটাল ডায়েরিতে ছবি ও ক্লাসরুম আপডেট পোস্ট করুন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">ডিজিটাল ডায়েরি</div>
                <div className="text-[10px] text-indigo-200 truncate">ছবি ও ক্লাস অ্যাক্টিভিটি</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('fees')}
              className="p-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-2.5 text-left shadow-sm transition-all cursor-pointer hover:scale-[1.02] border border-rose-400/40"
              title="শ্রেণির ছাত্র-ছাত্রীদের বেতন বকেয়া স্ট্যাটাস দেখুন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">ক্লাস ফি বকেয়া</div>
                <div className="text-[10px] text-rose-200 truncate font-mono">
                  ৳{toBengaliNumber(totalClassDueAmount.toLocaleString())}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('skills')}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center gap-2.5 text-left transition-all cursor-pointer hover:scale-[1.02] border border-white/20 backdrop-blur-xs"
              title="শিশুদের সামাজিক ও সৃজনশীল স্কিল মূল্যায়ন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">স্কিল মূল্যায়ন</div>
                <div className="text-[10px] text-indigo-200 truncate">আচরণ ও মেধা রিপোর্ট</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('idcards')}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center gap-2.5 text-left transition-all cursor-pointer hover:scale-[1.02] border border-white/20 backdrop-blur-xs"
              title="শিক্ষার্থীদের স্মার্ট আইডি কার্ড ও কিউআর কোড প্রিন্ট করুন"
            >
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <IdCard className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black truncate">আইডি কার্ড প্রিন্ট</div>
                <div className="text-[10px] text-indigo-200 truncate">স্মার্ট কিউআর কার্ড</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Classroom Birthday Celebration Widget */}
      <BirthdayCelebrationWidget students={students} />

      {/* Teacher Classroom KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div
          onClick={() => onNavigateTab('attendance')}
          className="bg-white p-4 rounded-2xl border border-indigo-100 shadow-2xs hover:border-teal-400 hover:shadow-xs transition-all cursor-pointer group"
          title="হাজিরা মডিউলে যান ও মাসিক সামারি CSV ডাউনলোড করুন"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium group-hover:text-teal-700 transition-colors">শ্রেণিকক্ষে উপস্থিত শিশু</span>
            <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 group-hover:bg-teal-600 group-hover:text-white transition-colors">মাসিক CSV 📊</span>
          </div>
          <span className="text-2xl font-black text-indigo-700 font-mono mt-1 block">
            {inClassStudents.length} জন
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold">
            হাজিরা হার: {attendanceStats.presentRate}% · রিপোর্ট দেখুন
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">গেটে জরুরি পিক-আপ কল</span>
          <span className="text-2xl font-black text-rose-600 font-mono mt-1 block">
            {urgentPickups.filter((n) => !n.read).length} টি
          </span>
          <span className="text-[10px] text-rose-600 font-semibold">
            FCM তাৎক্ষণিক অ্যালার্ট সক্রিয়
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-indigo-100 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">আজকের ডায়েরি আপডেট</span>
          <span className="text-2xl font-black text-slate-900 font-mono mt-1 block">
            {activityPosts.length} টি
          </span>
          <span className="text-[10px] text-indigo-600 font-semibold">
            অভিভাবকদের ফিডে প্রকাশিত
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-indigo-100 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">নতুন ভর্তি আবেদন</span>
          <span className="text-2xl font-black text-emerald-700 font-mono mt-1 block">
            {fcmNotifications.filter((n) => n.type === 'admission_application').length} টি
          </span>
          <span className="text-[10px] text-slate-500">সাক্ষাৎকার ও যাচাইয়ের অপেক্ষায়</span>
        </div>

        {/* Birthday Celebrations KPI Card */}
        <div
          onClick={() => {
            const el = document.getElementById('teacher-birthday-celebrations-widget');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="bg-gradient-to-br from-pink-50 via-rose-50 to-amber-50 p-4 rounded-2xl border-2 border-pink-200 shadow-2xs hover:border-pink-400 hover:shadow-xs transition-all cursor-pointer group"
          title="চলতি সপ্তাহের জন্মদিন তালিকা দেখুন"
        >
          <div className="flex items-center justify-between text-pink-700">
            <span className="text-xs font-bold flex items-center gap-1 group-hover:text-pink-900 transition-colors">
              <Cake className="w-4 h-4 text-pink-600 animate-bounce" />
              <span>চলতি সপ্তাহে জন্মদিন</span>
            </span>
            <span className="text-[10px] font-black text-pink-800 bg-pink-100 px-2 py-0.5 rounded-full border border-pink-200">
              🎂 Party
            </span>
          </div>
          <span className="text-2xl font-black text-pink-700 font-mono mt-1 block">
            {toBengaliNumber(classBirthdayMatches.length)} জন
          </span>
          <span className="text-[10px] text-pink-800 font-bold block truncate">
            {classBirthdayMatches.length > 0
              ? `${classBirthdayMatches[0].student.nameBn} (${classBirthdayMatches[0].dayNameBn})`
              : allSchoolBirthdayMatches.length > 0
              ? `স্কুলে মোট ${toBengaliNumber(allSchoolBirthdayMatches.length)} জন`
              : 'চলতি সপ্তাহে নেই'}
          </span>
        </div>
      </div>

      {/* Classroom Attendance Overview Chart (Recharts Visualization of Daily Attendance % by Class) */}
      <ClassroomAttendanceOverviewChart
        students={students}
        attendanceRecords={attendanceRecords}
        onNavigateTab={onNavigateTab}
      />

      {/* Real-Time FCM Gate Pickup & Admission Alerts for Teachers */}
      <div className="bg-white rounded-3xl border-2 border-rose-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  🚨 শিক্ষকের তাৎক্ষণিক FCM অ্যালার্ট বোর্ড (জরুরি পিক-আপ ও নতুন ভর্তি)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                  LIVE FCM
                </span>
              </div>
              <p className="text-xs text-slate-500">
                গেটে অভিভাবক পৌঁছালে বা নতুন ভর্তির আবেদন জমা পড়লে শিক্ষকের স্ক্রিনে সাথে সাথে নোটিফিকেশন আসে
              </p>
            </div>
          </div>

          <button
            onClick={onOpenNotifications}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>সব FCM নোটিফিকেশন দেখুন</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fcmNotifications.slice(0, 4).map((notif) => {
            const isUrgent = notif.type === 'urgent_pickup';
            return (
              <div
                key={notif.id}
                className={`p-4 rounded-2xl border space-y-2.5 ${
                  isUrgent
                    ? 'bg-rose-50/70 border-rose-200'
                    : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isUrgent ? 'bg-rose-600 text-white' : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {isUrgent ? '🚨 জরুরি গেট পিক-আপ কল' : '🎓 নতুন ভর্তি আবেদন'}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">{notif.timestamp}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">{notif.titleBn}</h4>
                <p className="text-xs text-slate-700 leading-relaxed">{notif.bodyBn}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                  <span className="text-[11px] font-semibold text-slate-600">
                    অভিভাবক: {notif.guardianNameBn}
                  </span>
                  <div className="flex items-center gap-2">
                    {!notif.read && (
                      <button
                        onClick={() => onMarkNotificationRead(notif.id)}
                        className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        ✓ প্রস্তুতি সম্পন্ন
                      </button>
                    )}
                    <button
                      onClick={() => onNavigateTab(notif.actionTab)}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                    >
                      <span>বিস্তারিত</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Teacher Teaching Schedule & Live Routine Widget */}
      <div className="bg-white rounded-3xl border-2 border-indigo-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900">
                  📚 আজকের শিক্ষক ক্লাস শিডিউল ও পাঠদান সময়সূচি
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                  {getDayNameBn(todayDay)}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                শিক্ষক: <strong>{account.nameBn}</strong> · আজকের নির্ধারিত পাঠদান ও পিরিয়ড তালিকা ({todayPeriods.length} টি ক্লাস)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowWeeklyModal(true)}
              className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>সাপ্তাহিক রুটিন দেখুন</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('routine')}
              className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>রুটিন ম্যানেজার</span>
            </button>
          </div>
        </div>

        {/* Friday / Weekend Notice */}
        {isFriday && (
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300 text-xs text-amber-900 flex items-center gap-3">
            <span className="text-xl">🕌</span>
            <div>
              <p className="font-bold">আজ শুক্রবার (সাপ্তাহিক ছুটি)</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                স্কুলের সাপ্তাহিক ছুটি চলছে। আগামী শনিবারের পাঠদান সময়সূচি দেখতে উপরের &apos;সাপ্তাহিক রুটিন&apos; বোতামে ক্লিক করুন।
              </p>
            </div>
          </div>
        )}

        {/* Live Period Banner if any class is ongoing or next upcoming */}
        {(() => {
          const ongoing = todayPeriods.find((p) => getPeriodLiveStatus(p) === 'ongoing');
          const upcoming = todayPeriods.find((p) => getPeriodLiveStatus(p) === 'upcoming');

          if (ongoing) {
            return (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-300"></span>
                  </span>
                  <div>
                    <div className="inline-flex items-center gap-1.5 bg-white/20 px-2 py-0.5 rounded-md text-[10px] font-black uppercase">
                      🟢 বর্তমানে শ্রেণিকক্ষে পাঠদান চলছে
                    </div>
                    <h4 className="text-sm sm:text-base font-black mt-0.5">
                      {ongoing.subject} · {getSchoolClassNameBn(ongoing.className)} ({ongoing.room})
                    </h4>
                    <p className="text-xs text-emerald-100 font-medium">
                      সময়: {ongoing.startTime} - {ongoing.endTime} · আজকের বিষয়বস্তু: {ongoing.topic || 'নিয়মিত পাঠ'}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-white/20 rounded-xl text-xs font-bold text-white self-start sm:self-center">
                  পিরিয়ড #{ongoing.periodNo}
                </span>
              </div>
            );
          } else if (upcoming) {
            return (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-slate-900 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold text-amber-900">পরবর্তী আসন্ন ক্লাস: </span>
                    <strong className="text-slate-900 font-bold">{upcoming.subject}</strong> ({getSchoolClassNameBn(upcoming.className)}) — সময়: {upcoming.startTime} ({upcoming.room})
                  </div>
                </div>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md shrink-0">
                  আসন্ন
                </span>
              </div>
            );
          }
          return null;
        })()}

        {/* Today's Period Cards List */}
        {todayPeriods.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 space-y-2">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs font-bold text-slate-700">
              আজ {getDayNameBn(todayDay)} আপনার কোনো ক্লাস নির্ধারিত নেই।
            </p>
            <p className="text-[11px] text-slate-500">
              অন্যান্য দিনের ক্লাস দেখতে নিচের সাপ্তাহিক রুটিন বাটনে ক্লিক করুন।
            </p>
            <button
              type="button"
              onClick={() => setShowWeeklyModal(true)}
              className="mt-2 px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 cursor-pointer"
            >
              সাপ্তাহিক রুটিন দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {todayPeriods.map((period) => {
              const liveStatus = getPeriodLiveStatus(period);
              const isOngoing = liveStatus === 'ongoing';
              const isUpcoming = liveStatus === 'upcoming';

              return (
                <div
                  key={period.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${
                    isOngoing
                      ? 'bg-emerald-50/70 border-emerald-400 shadow-xs ring-2 ring-emerald-400/40'
                      : isUpcoming
                      ? 'bg-white border-indigo-100 hover:border-indigo-300'
                      : 'bg-slate-50/70 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">
                        পিরিয়ড {period.periodNo}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isOngoing
                            ? 'bg-emerald-600 text-white'
                            : isUpcoming
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isOngoing ? '🟢 লাইভ ক্লাস' : isUpcoming ? 'আসন্ন' : '✓ সমাপ্ত'}
                      </span>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 line-clamp-1">
                      {period.subject}
                    </h4>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {getSchoolClassNameBn(period.className)}
                      </span>
                      <span className="text-slate-500 font-medium flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {period.room}
                      </span>
                    </div>

                    {(period.topic || period.topicBn) && (
                      <p className="text-[11px] text-indigo-900 bg-indigo-50/70 p-2 rounded-xl border border-indigo-100 leading-relaxed">
                        📖 <strong>আজকের টপিক:</strong> {period.topicBn || period.topic}
                      </p>
                    )}

                    {(period.homeworkAssignmentBn || period.homeworkOrActivityBn) && (
                      <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-black text-amber-950 flex items-center gap-1">
                            <ClipboardList className="w-3 h-3 text-amber-700" />
                            <span>📚 বাড়ির কাজ (Homework):</span>
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950">
                            {period.homeworkDueDateBn || 'পরবর্তী ক্লাসে জমা'}
                          </span>
                        </div>
                        <p className="text-amber-950 font-semibold leading-relaxed line-clamp-2">
                          {period.homeworkAssignmentBn || period.homeworkOrActivityBn}
                        </p>
                      </div>
                    )}

                    {period.lessonPlanSummaryBn && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-[11px]">
                        <span className="font-bold text-slate-800 block">
                          📝 দৈনিক পাঠ পরিকল্পনা সারসংক্ষেপ:
                        </span>
                        <p className="text-slate-600 leading-relaxed line-clamp-2">
                          {period.lessonPlanSummaryBn}
                        </p>
                      </div>
                    )}

                    {period.resources && period.resources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-[10px]">
                        <span className="font-bold text-slate-500">🏫 সম্পদ:</span>
                        {period.resources.map((resId) => {
                          const res = getResourceById(resId);
                          return (
                            <span
                              key={resId}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold"
                              title={res?.descriptionBn}
                            >
                              <span>{res?.icon || '📦'}</span>
                              <span>{res?.nameBn.split(' (')[0] || resId}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold text-slate-700 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      {period.startTime} - {period.endTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('routine')}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-[10px] transition-colors cursor-pointer"
                    >
                      📚 বাড়ির কাজ ও পাঠ পরিকল্পনা
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Teacher's Full Weekly Timetable Modal */}
      {showWeeklyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200 overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-indigo-900 via-violet-800 to-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-amber-300">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    সাপ্তাহিক পাঠদান রুটিন — {account.nameBn}
                  </h3>
                  <p className="text-xs text-indigo-100">
                    আনন্দ পাঠশালা, কুষ্টিয়া · মোট পাঠদান পিরিয়ড: {effectiveTeacherPeriods.length} টি
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWeeklyModal(false)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Day Switcher Tabs */}
            <div className="p-3 sm:px-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1.5">
                {DAYS_OF_WEEK_CONFIG.map((d) => {
                  const dayPeriodsCount = effectiveTeacherPeriods.filter((p) => p.day === d.id).length;
                  const isActive = selectedDayTab === d.id;
                  const isCultural = d.id === 'tuesday';
                  const isWeekend = !d.isSchoolDay;

                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDayTab(d.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? isCultural
                            ? 'bg-rose-600 text-white shadow-xs'
                            : isWeekend
                            ? 'bg-slate-700 text-white shadow-xs'
                            : 'bg-indigo-700 text-white shadow-xs'
                          : isCultural
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200'
                          : isWeekend
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-500 border border-dashed border-slate-200'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {isCultural && <span>🎨</span>}
                      {isWeekend && <span>🏖️</span>}
                      <span>{d.nameBn}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                          isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {dayPeriodsCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span>প্রিন্ট</span>
              </button>
            </div>

            {/* Modal Body / Periods for Selected Day */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-3">
              {/* Cultural Day Banner for Tuesday */}
              {selectedDayTab === 'tuesday' && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-950 font-bold">
                  <span className="text-xl">🎨</span>
                  <div>
                    <span>মঙ্গলবার: কালচারাল ডে (Cultural Day)</span>
                    <span className="block text-[11px] font-normal text-slate-600">
                      সৃজনশীল মেধা বিকাশ, চারু-কারুকলা, সমবেত সঙ্গীত ও আনন্দময় কার্যক্রমের দিন।
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-600 pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-900">
                  {getDayNameBn(selectedDayTab)}-এর ক্লাসের তালিকা
                </span>
                <span>মোট ক্লাস: {weeklyPeriodsForSelectedDay.length} টি</span>
              </div>

              {selectedDayTab === 'friday' || selectedDayTab === 'saturday' ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 space-y-2">
                  <span className="text-2xl">🏖️</span>
                  <p className="text-xs font-bold text-slate-800">
                    {getDayNameBn(selectedDayTab)} আনন্দ পাঠশালার সাপ্তাহিক ছুটি — স্কুল বন্ধ।
                  </p>
                  <p className="text-[11px] text-slate-500">
                    রবিবার থেকে বৃহস্পতিবার ৫ দিন নিয়মিত ক্লাস পরিচালিত হয়।
                  </p>
                </div>
              ) : weeklyPeriodsForSelectedDay.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500">
                  <p className="text-xs font-bold text-slate-700">
                    {getDayNameBn(selectedDayTab)} কোনো ক্লাস নির্ধারিত নেই।
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {weeklyPeriodsForSelectedDay.map((p) => (
                    <div
                      key={p.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        p.isBreak
                          ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {p.periodNo}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                              {p.subject}
                            </h4>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                              {getSchoolClassNameBn(p.className)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            রুম: {p.room} {p.topic && `· পাঠ: ${p.topic}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono font-bold text-slate-700 shrink-0 self-end sm:self-center">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{p.startTime} - {p.endTime}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          ({p.durationMinutes} মি.)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500 text-[11px]">
                আনন্দ পাঠশালা স্মার্ট রুটিন সিস্টেম · কুষ্টিয়া
              </span>
              <button
                type="button"
                onClick={() => setShowWeeklyModal(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer transition-colors"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Teacher Class Due Data View Widget (শুধুমাত্র শিক্ষকের ক্লাসের ডিউ সংক্রান্ত তথ্য) */}
      <div className="bg-white rounded-3xl border-2 border-rose-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-slate-900">
                  📊 আমার ক্লাসের ({getSchoolClassNameBn(teacherAssignedClass)}) ডিউ / বকেয়া ফি ডাটা ভিউ
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">
                  শুধুমাত্র ক্লাসের ডিউ তথ্য
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                শিক্ষক পোর্টালে শুধুমাত্র আপনার দায়িত্বপ্রাপ্ত শ্রেণির ({getSchoolClassNameBn(teacherAssignedClass)}) শিক্ষার্থীদের বকেয়া ফি সংক্রান্ত তথ্য প্রদর্শিত হচ্ছে
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('fees')}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 transition cursor-pointer"
          >
            <span>পূর্ণাঙ্গ ক্লাস ডিউ ডাটা ভিউ দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
            <span className="text-xs font-bold text-indigo-800 block">
              নির্ধারিত শ্রেণির মোট শিক্ষার্থী
            </span>
            <span className="text-xl font-black text-indigo-950 font-mono mt-1 block">
              {toBengaliNumber(teacherClassStudents.length)} জন ({getSchoolClassNameBn(teacherAssignedClass)})
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
            <span className="text-xs font-bold text-rose-800 block">
              বকেয়া (Due) থাকা শিক্ষার্থী
            </span>
            <span className="text-xl font-black text-rose-700 font-mono mt-1 block">
              {toBengaliNumber(studentsWithDues.length)} জন শিক্ষার্থী
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200">
            <span className="text-xs font-bold text-amber-900 block">
              ক্লাসের মোট বকেয়া অর্থ (Class Due)
            </span>
            <span className="text-xl font-black text-rose-700 font-mono mt-1 block">
              ৳ {toBengaliNumber(totalClassDueAmount.toLocaleString())}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {studentsWithDues.map((row) => (
            <div
              key={row.student.id}
              className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/30 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-slate-900">{row.student.nameBn}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    রোল {toBengaliNumber(row.student.rollNo)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  অভিভাবক: {row.student.fatherNameBn} · 📞 {row.student.emergencyPhone}
                </p>
                <p className="text-[10px] text-rose-700 font-bold mt-0.5">
                  বকেয়া মাস: {row.unpaidMonths.join(', ')}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] font-bold text-rose-700 block">মোট ডিউ</span>
                <span className="text-base font-black font-mono text-rose-700">
                  ৳ {toBengaliNumber(row.dueAmount.toLocaleString())}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dedicated Birthday Celebrations This Week Showcase Widget */}
      <div
        id="teacher-birthday-celebrations-widget"
        className="bg-gradient-to-br from-pink-50/90 via-rose-50/70 to-amber-50/80 rounded-3xl border-2 border-pink-300 p-6 shadow-xs space-y-4 relative overflow-hidden"
      >
        {/* Decorative background element */}
        <div className="absolute top-2 right-4 text-7xl select-none opacity-10 pointer-events-none">
          🎂
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-pink-200 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-400 text-white flex items-center justify-center shadow-xs shrink-0">
              <Cake className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>🎂 চলতি সপ্তাহের জন্মদিন উদযাপন ও শুভেচ্ছা বোর্ড</span>
                  <span className="text-xs font-black text-white bg-gradient-to-r from-pink-600 to-amber-500 px-2.5 py-0.5 rounded-full shadow-2xs">
                    Birthday Celebrations
                  </span>
                </h3>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                চলতি সপ্তাহে আপনার ক্লাসের এবং আনন্দ পাঠশালার যেসব প্রিয় ক্ষুদে শিক্ষার্থীর জন্মদিন তাদের বিশেষ সেলিব্রেশন ব্যাজ ও তালিকা
              </p>
            </div>
          </div>

          {/* Toggle between Teacher Class vs All School */}
          <div className="flex items-center gap-1.5 bg-white/80 p-1 rounded-2xl border border-pink-200 shrink-0 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setBirthdayScope('class')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                birthdayScope === 'class'
                  ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-pink-50'
              }`}
            >
              <span>আমার শ্রেণি ({getSchoolClassNameBn(teacherAssignedClass)})</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  birthdayScope === 'class' ? 'bg-white/20 text-white' : 'bg-pink-100 text-pink-800'
                }`}
              >
                {toBengaliNumber(classBirthdayMatches.length)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBirthdayScope('school')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                birthdayScope === 'school'
                  ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-pink-50'
              }`}
            >
              <span>সমগ্র স্কুল</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  birthdayScope === 'school' ? 'bg-white/20 text-white' : 'bg-pink-100 text-pink-800'
                }`}
              >
                {toBengaliNumber(allSchoolBirthdayMatches.length)}
              </span>
            </button>
          </div>
        </div>

        {/* Celebrations Grid or Empty State */}
        {(() => {
          const currentList = birthdayScope === 'class' ? classBirthdayMatches : allSchoolBirthdayMatches;

          if (currentList.length === 0) {
            return (
              <div className="p-8 text-center bg-white/80 rounded-2xl border border-dashed border-pink-300 text-slate-500 space-y-2">
                <span className="text-3xl block">🎈</span>
                <p className="text-xs font-bold text-slate-700">
                  {birthdayScope === 'class'
                    ? `আপনার নির্ধারিত শ্রেণিতে (${getSchoolClassNameBn(teacherAssignedClass)}) চলতি সপ্তাহে কারো জন্মদিন নেই।`
                    : 'আনন্দ পাঠশালায় চলতি সপ্তাহে কারো জন্মদিন নির্ধারিত নেই।'}
                </p>
                {birthdayScope === 'class' && allSchoolBirthdayMatches.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBirthdayScope('school')}
                    className="text-xs font-bold text-pink-700 hover:underline"
                  >
                    সমগ্র স্কুলের {toBengaliNumber(allSchoolBirthdayMatches.length)} জন শিক্ষার্থীর জন্মদিন দেখুন →
                  </button>
                )}
              </div>
            );
          }

          return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
              {currentList.map((match) => {
                const std = match.student;
                return (
                  <div
                    key={std.id}
                    className="p-4 rounded-2xl bg-white border-2 border-pink-200/90 hover:border-pink-400 shadow-sm transition-all flex flex-col justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="relative shrink-0">
                        {std.photoUrl ? (
                          <img
                            src={std.photoUrl}
                            alt={std.nameBn}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-2xl object-cover border-2 border-pink-300 ring-2 ring-pink-100"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-400 to-amber-300 text-white flex items-center justify-center font-black text-xl border-2 border-pink-300">
                            {std.nameBn.charAt(0)}
                          </div>
                        )}
                        <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r from-pink-500 to-amber-500 text-white flex items-center justify-center text-xs shadow-md border-2 border-white">
                          🎂
                        </span>
                      </div>

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-slate-900 group-hover:text-pink-700 transition-colors">
                            {std.nameBn}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                            {getSchoolClassNameBn(std.className)} · রোল {toBengaliNumber(std.rollNo)}
                          </span>
                        </div>

                        {/* Birthday Celebration Badge */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 text-white text-[11px] font-black shadow-xs">
                            <Cake className="w-3.5 h-3.5" />
                            <span>Birthday Celebration</span>
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              match.isToday
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse'
                                : 'bg-pink-100 text-pink-800 border border-pink-200'
                            }`}
                          >
                            {match.isToday
                              ? '🎉 আজ জন্মদিন!'
                              : match.daysUntil > 0
                              ? `⏳ আর মাত্র ${toBengaliNumber(match.daysUntil)} দিন বাকি`
                              : 'চলতি সপ্তাহে'}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 flex items-center gap-2 pt-0.5">
                          <span>📅 তারিখ: <strong>{match.formattedDateBn}</strong></span>
                          <span>·</span>
                          <span className="text-amber-800 font-bold">
                            🎁 {match.ageTurningBn} পূর্ণ হচ্ছে
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-pink-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 truncate">
                        অভিভাবক: {std.fatherNameBn || std.motherNameBn} (📞 {std.emergencyPhone})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBirthdayStudent(match);
                          setCustomWishMessage(
                            `শুভ জন্মদিন প্রিয় ${std.nameBn}! আনন্দ পাঠশালা পরিবারের পক্ষ থেকে একরাশ ভালোবাসা, দোয়া ও শুভকামনা। বড় হয়ে অনেক বড় মানুষ হও!`
                          );
                        }}
                        className="px-3 py-1.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs transition cursor-pointer shrink-0"
                      >
                        <PartyPopper className="w-3.5 h-3.5" />
                        <span>শুভেচ্ছা জানান</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Classroom Students Live Status & Allergy Roster for Teacher (Scoped to Assigned Class) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {getSchoolClassNameBn(teacherAssignedClass)} শ্রেণিকক্ষের শিক্ষার্থীদের লাইভ রোস্টার ও স্বাস্থ্য/অ্যালার্জি সতর্কতা
            </h3>
            <p className="text-xs text-slate-500">
              টিফিন দেওয়ার সময় এবং ছুটির সময় শিক্ষকের বিশেষ চেকলিস্ট ({toBengaliNumber(teacherClassStudents.length)} জন)
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('pickup')}
            className="text-xs font-bold text-indigo-700 hover:underline flex items-center gap-1"
          >
            <span>গেট-পাস ভেরিফিকেশন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {teacherClassStudents.map((std) => {
            const bdayInfo = getStudentBirthdayInfo(std);
            const isBirthdayThisWeek = bdayInfo?.isThisWeek;

            return (
              <div
                key={std.id}
                className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                  isBirthdayThisWeek
                    ? 'border-2 border-pink-300 bg-gradient-to-br from-pink-50/70 via-white to-amber-50/50 shadow-xs ring-2 ring-pink-300/30'
                    : 'border-slate-200 hover:border-indigo-300 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative shrink-0">
                    {std.photoUrl ? (
                      <img
                        src={std.photoUrl}
                        alt={std.nameBn}
                        referrerPolicy="no-referrer"
                        className={`w-12 h-12 rounded-2xl object-cover shrink-0 ${
                          isBirthdayThisWeek
                            ? 'border-2 border-pink-400 ring-2 ring-pink-200'
                            : 'border border-indigo-200'
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold ${
                          isBirthdayThisWeek
                            ? 'bg-gradient-to-tr from-pink-400 to-amber-300 text-white border-2 border-pink-300'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {std.nameBn.charAt(0)}
                      </div>
                    )}
                    {isBirthdayThisWeek && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gradient-to-r from-pink-500 to-amber-500 text-white flex items-center justify-center text-[10px] shadow-sm border border-white">
                        🎂
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-slate-900">{std.nameBn}</h4>
                      <span className="text-[10px] font-semibold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                        {std.className} · রোল {std.rollNo}
                      </span>
                    </div>

                    {/* Prominent Birthday Celebration Badge if student's birthday is this week */}
                    {isBirthdayThisWeek && bdayInfo && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5 pb-0.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 text-white text-[11px] font-black shadow-2xs">
                          <Cake className="w-3.5 h-3.5 animate-bounce" />
                          <span>Birthday Celebration</span>
                          <span className="bg-white/20 px-1.5 py-0.2 rounded-sm text-[10px] font-bold">
                            {bdayInfo.isToday ? 'আজকে!' : bdayInfo.formattedDateBn}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBirthdayStudent(bdayInfo);
                            setCustomWishMessage(
                              `শুভ জন্মদিন প্রিয় ${std.nameBn}! আনন্দ পাঠশালা পরিবারের পক্ষ থেকে একরাশ ভালোবাসা, দোয়া ও শুভকামনা।`
                            );
                          }}
                          className="px-2 py-0.5 rounded-full bg-pink-100 hover:bg-pink-200 text-pink-800 text-[10px] font-black transition cursor-pointer border border-pink-200 flex items-center gap-1"
                        >
                          <PartyPopper className="w-3 h-3 text-pink-600" />
                          <span>শুভেচ্ছা পাঠান</span>
                        </button>
                      </div>
                    )}

                    <p className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/70 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>অ্যালার্জি: {std.allergies}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      পিতা/মাতা: {std.fatherNameBn} · জরুরি ফোন: {std.emergencyPhone}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                    std.currentStatus === 'picked_up'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {std.currentStatus === 'picked_up' ? '✓ ছুটি সম্পন্ন' : 'শ্রেণিকক্ষে আছে'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fellow Teachers & Head Teacher Roster */}
      <div className="bg-white rounded-3xl border border-indigo-100 p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-indigo-700" />
              <span>সহকর্মী শিক্ষক ও প্রধান শিক্ষক পর্ষদ ({liveFacultyList.length} জন)</span>
            </h3>
            <p className="text-xs text-slate-500">
              আনন্দ পাঠশালা কুষ্টিয়ার অফিশিয়াল শিক্ষক ও কর্মকর্তা তালিকা
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {liveFacultyList.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center gap-3"
            >
              <img
                src={t.photoUrl}
                alt={t.nameBn}
                referrerPolicy="no-referrer"
                className="w-12 h-14 rounded-xl object-cover border border-indigo-200 bg-white shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-indigo-700 block">
                  {t.designationBn}
                </span>
                <h4 className="text-xs font-bold text-slate-900 truncate">{t.nameBn}</h4>
                <span className="text-[10px] text-slate-500 block truncate">{t.departmentBn}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Birthday Celebration Greeting Modal */}
      {selectedBirthdayStudent && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border-2 border-pink-300 space-y-0">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 p-6 text-white relative">
              <button
                type="button"
                onClick={() => setSelectedBirthdayStudent(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 text-white flex items-center justify-center text-2xl shadow-inner shrink-0">
                  🎂
                </div>
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-pink-100 block">
                    Birthday Celebration · আনন্দ পাঠশালা
                  </span>
                  <h3 className="text-lg font-black text-white">
                    {selectedBirthdayStudent.student.nameBn}-কে জন্মদিনের শুভেচ্ছা
                  </h3>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50 to-amber-50 border border-pink-200 flex items-center gap-4">
                {selectedBirthdayStudent.student.photoUrl ? (
                  <img
                    src={selectedBirthdayStudent.student.photoUrl}
                    alt={selectedBirthdayStudent.student.nameBn}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-pink-400 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-pink-500 text-white flex items-center justify-center text-2xl font-black shrink-0">
                    {selectedBirthdayStudent.student.nameBn.charAt(0)}
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-slate-900">
                      {selectedBirthdayStudent.student.nameBn}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      রোল {toBengaliNumber(selectedBirthdayStudent.student.rollNo)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    শ্রেণি: <strong>{getSchoolClassNameBn(selectedBirthdayStudent.student.className)}</strong> · 
                    তারিখ: <strong className="text-pink-700">{selectedBirthdayStudent.formattedDateBn}</strong>
                  </p>
                  <p className="text-xs font-bold text-amber-900">
                    🎉 {selectedBirthdayStudent.ageTurningBn} পূর্ণ হচ্ছে!
                  </p>
                </div>
              </div>

              {/* Quick Preset Wish Messages */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  দ্রুত শুভেচ্ছা বার্তা নির্বাচন করুন:
                </label>
                <div className="space-y-1.5">
                  {[
                    `শুভ জন্মদিন প্রিয় ${selectedBirthdayStudent.student.nameBn}! আনন্দ পাঠশালা পরিবারের পক্ষ থেকে একরাশ ভালোবাসা, দোয়া ও শুভকামনা। মহান আল্লাহ তোমাকে সুস্থ রাখুন ও সুন্দর ভবিষ্যৎ দান করুন।`,
                    `Happy Birthday ${selectedBirthdayStudent.student.nameBn}! শ্রেণিকক্ষে তোমার হাসিমাখা উপস্থিতি আমাদের প্রতিদিন আনন্দ দেয়। অনেক বড় হও!`,
                    `জন্মদিনের অফুরন্ত আদর ও ভালোবাসা! তোমার নতুন বছরটি পড়াশোনা ও খেলায় আনন্দে কাটুক।`,
                  ].map((presetMsg, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCustomWishMessage(presetMsg)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs transition cursor-pointer ${
                        customWishMessage === presetMsg
                          ? 'border-pink-500 bg-pink-50 text-pink-900 font-bold'
                          : 'border-slate-200 hover:border-pink-300 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {presetMsg}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Editor */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  শুভেচ্ছা বার্তা (কাস্টমাইজ করুন):
                </label>
                <textarea
                  value={customWishMessage}
                  onChange={(e) => setCustomWishMessage(e.target.value)}
                  rows={3}
                  className="w-full p-3 rounded-xl border border-slate-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 text-xs text-slate-900 resize-none outline-none"
                  placeholder="আপনার আন্তরিক শুভেচ্ছা লিখুন..."
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedBirthdayStudent(null)}
                  className="w-full sm:w-auto px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const studentName = selectedBirthdayStudent.student.nameBn;
                    setBirthdayWishToast({
                      studentName,
                      message: customWishMessage || `শুভ জন্মদিন প্রিয় ${studentName}!`,
                    });
                    setSelectedBirthdayStudent(null);
                  }}
                  className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>শুভেচ্ছা পাঠান ও নোটিফিকেশন দিন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Birthday Wish Confirmation Toast */}
      {birthdayWishToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-white border-2 border-pink-400 p-4 rounded-2xl shadow-xl flex items-start gap-3 animate-in slide-in-from-bottom duration-300">
          <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center text-xl shrink-0">
            🎉
          </div>
          <div className="space-y-1 flex-1">
            <h4 className="text-xs font-black text-slate-900">
              জন্মদিনের শুভেচ্ছা সফলভাবে পাঠানো হয়েছে! 🎂
            </h4>
            <p className="text-[11px] text-slate-600 line-clamp-2">
              <strong>{birthdayWishToast.studentName}</strong>-এর জন্য বার্তা: &ldquo;{birthdayWishToast.message}&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBirthdayWishToast(null)}
            className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

