import React, { useState } from 'react';
import {
  Student,
  ActivityPost,
  FeeInvoice,
  SkillAssessment,
  ClassRoutinePeriod,
  DayOfWeek,
  SchoolClass,
  WeeklyClassProgressRecord,
} from '../../types/school';
import { getSchoolClassNameBn, toBengaliNumber } from '../../utils/schoolLogic';
import {
  getDayNameBn,
  getPeriodLiveStatus,
  getHomeworkSubmissionTypeLabelBn,
} from '../../utils/routineLogic';
import { getStudentHomeworkRecordForDate } from '../../utils/homeworkChecklistLogic';
import {
  BookOpen,
  Award,
  ShieldCheck,
  CreditCard,
  Clock,
  RefreshCw,
  Calendar,
  Send,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  UserCheck,
  MapPin,
  ClipboardList,
  MessageSquare,
  IdCard,
  GraduationCap,
  BellRing,
  Sparkles,
} from 'lucide-react';

export type ModernPortalThemeId =
  | 'bento'
  | 'smart-app'
  | 'elegant-split'
  | 'playful'
  | 'apple'
  | 'dark-glass'
  | 'illustrated';

export interface StudentPortalThemeViewProps {
  theme: ModernPortalThemeId;
  myChild: Student;
  childGuardianName: string;
  childClass: SchoolClass;
  childClassTeacher: {
    nameBn: string;
    phone: string;
  };
  childAttendanceStats: {
    presentRate: number;
    presentDays: number;
    totalDays: number;
    recentCheckIn: string | null;
    checkOutTime: string | null;
    isBiometricSynced: boolean;
    punchDate?: string;
    hasPunchedToday: boolean;
  };
  liveChildStatusInfo: {
    text: string;
    dotColor: string;
    biometricBadge: string;
  };
  schoolTimeInfo: {
    isWeekend: boolean;
    isBeforeSchool: boolean;
    isSchoolRunning: boolean;
    isSchoolEnded: boolean;
    schoolStartStr: string;
    schoolEndStr: string;
  };
  unpaidInvoice?: FeeInvoice;
  allUnpaidChildInvoices: FeeInvoice[];
  totalUnpaidAmount: number;
  daysUntilDue: number | null;
  childTodayPeriods: ClassRoutinePeriod[];
  todayDay: DayOfWeek;
  isFriday: boolean;
  childWeeklyProgress: WeeklyClassProgressRecord;
  childDiaryPosts: ActivityPost[];
  childAssessment?: SkillAssessment;
  isManualSyncing: boolean;
  syncDoneFlash: boolean;
  onManualSync: () => void;
  parentPickupNote: string;
  setParentPickupNote: (v: string) => void;
  pickupSentBanner: boolean;
  setPickupSentBanner: (v: boolean) => void;
  onParentArrivedAtGate: (e: React.FormEvent) => void;
  onNavigateTab: (tab: string) => void;
  onOpenWeeklyModal: () => void;
  onSelectPeriod: (period: ClassRoutinePeriod) => void;
}

export const StudentPortalThemeViews: React.FC<StudentPortalThemeViewProps> = (props) => {
  const {
    theme,
    myChild,
    childGuardianName,
    childClass,
    childClassTeacher,
    childAttendanceStats,
    liveChildStatusInfo,
    schoolTimeInfo,
    unpaidInvoice,
    allUnpaidChildInvoices,
    totalUnpaidAmount,
    childTodayPeriods,
    todayDay,
    isFriday,
    childWeeklyProgress,
    childDiaryPosts,
    childAssessment,
    isManualSyncing,
    syncDoneFlash,
    onManualSync,
    parentPickupNote,
    setParentPickupNote,
    pickupSentBanner,
    setPickupSentBanner,
    onParentArrivedAtGate,
    onNavigateTab,
    onOpenWeeklyModal,
    onSelectPeriod,
  } = props;

  const [showPickupForm, setShowPickupForm] = useState(false);
  const [showHomeworkList, setShowHomeworkList] = useState(false);

  const ongoing = childTodayPeriods.find((p) => getPeriodLiveStatus(p) === 'ongoing' && !p.isBreak);
  const ongoingBreak = childTodayPeriods.find((p) => getPeriodLiveStatus(p) === 'ongoing' && p.isBreak);
  const upcoming = childTodayPeriods.find((p) => getPeriodLiveStatus(p) === 'upcoming' && !p.isBreak);
  const activePeriodLabel = ongoing
    ? ongoing.subject
    : ongoingBreak
    ? '☕ টিফিন বিরতি'
    : upcoming
    ? upcoming.subject
    : isFriday
    ? 'সাপ্তাহিক ছুটি'
    : 'ক্লাস সম্পন্ন';
  const activePeriodSub = ongoing
    ? `পিরিয়ড ${toBengaliNumber(ongoing.periodNo)} · রুম ${ongoing.room}`
    : ongoingBreak
    ? `${ongoingBreak.startTime} - ${ongoingBreak.endTime}`
    : upcoming
    ? `আসন্ন · ${upcoming.startTime}`
    : `${getDayNameBn(todayDay)}`;

  const homeworkPeriods = childTodayPeriods.filter(
    (p) => !p.isBreak && (p.homeworkAssignmentBn || p.homeworkOrActivityBn)
  );

  const dueAmountFormatted = `৳${(allUnpaidChildInvoices.length > 1
    ? totalUnpaidAmount
    : unpaidInvoice?.netAmount || 0
  ).toLocaleString('bn-BD')}`;

  const latestDiary = childDiaryPosts[0];
  const authorizedPickups = myChild.authorizedPickups || [];

  const quickNavItems = [
    { id: 'attendance', label: 'হাজিরা', emoji: '✅', tab: 'attendance' },
    { id: 'homework', label: 'হোমওয়ার্ক', emoji: '📚', tab: 'homework' },
    { id: 'fees', label: 'ফি ও রসিদ', emoji: '💳', tab: 'fees' },
    { id: 'exams', label: 'ফলাফল', emoji: '🏆', tab: 'exams' },
    { id: 'diary', label: 'ডায়েরি', emoji: '📖', tab: 'diary' },
    { id: 'skills', label: 'রিপোর্ট কার্ড', emoji: '🌟', tab: 'skills' },
    { id: 'chat', label: 'শিক্ষক চ্যাট', emoji: '💬', tab: 'chat' },
    { id: 'pickup', label: 'গেট-পাস', emoji: '🛡️', tab: 'pickup' },
  ];

  // =========================================================================
  // THEME A: CLEAN MODERN BENTO GRID
  // =========================================================================
  if (theme === 'bento') {
    return (
      <div className="rounded-3xl bg-slate-50 text-slate-900 p-4 sm:p-6 space-y-5 border border-slate-200/80">
        {/* Clean White Profile Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
                alt={myChild.nameBn}
                referrerPolicy="no-referrer"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-emerald-200 shadow-xs"
              />
              <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${liveChildStatusInfo.dotColor}`} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">{myChild.nameBn}</h2>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {liveChildStatusInfo.text}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {getSchoolClassNameBn(myChild.className)} · {myChild.section} · আইডি নং- {myChild.rollNo} · ব্লাড গ্রুপ: {myChild.bloodGroup || 'N/A'} · অভিভাবক: {childGuardianName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onManualSync}
              disabled={isManualSyncing}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isManualSyncing ? 'animate-spin' : ''}`} />
              <span>{isManualSyncing ? 'সিঙ্ক হচ্ছে...' : syncDoneFlash ? 'সিঙ্ক সম্পন্ন ✓' : 'অটো সিঙ্ক'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPickupForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              🚗 গেটে আছি — পিক-আপ জানান
            </button>
          </div>
        </div>

        {/* Collapsible Gate Pickup Form */}
        {(showPickupForm || pickupSentBanner) && (
          <div className="bg-white rounded-2xl border border-rose-200 p-4 space-y-3 shadow-2xs">
            {pickupSentBanner && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center justify-between">
                <span>✓ শ্রেণি শিক্ষিকা {childClassTeacher.nameBn}-এর কাছে পিক-আপ বার্তা পৌঁছেছে!</span>
                <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                  ঠিক আছে
                </button>
              </div>
            )}
            <form onSubmit={onParentArrivedAtGate} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={parentPickupNote}
                onChange={(e) => setParentPickupNote(e.target.value)}
                placeholder="শিক্ষকের জন্য বার্তা (ঐচ্ছিক)..."
                className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                শিক্ষককে জানান
              </button>
            </form>
          </div>
        )}

        {/* 4 Clean KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>আজকের হাজিরা</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">✓</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-2">
              {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}
            </div>
            <div className="text-xs text-emerald-600 font-semibold mt-0.5">
              মাসিক উপস্থিতি {toBengaliNumber(childAttendanceStats.presentRate)}%
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenWeeklyModal}
            className="bg-white hover:border-indigo-300 rounded-2xl border border-slate-200/80 p-4 shadow-2xs text-left cursor-pointer transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>বর্তমান ক্লাস</span>
              <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">⏰</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-2 truncate">{activePeriodLabel}</div>
            <div className="text-xs text-indigo-600 font-semibold mt-0.5 truncate">{activePeriodSub}</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('homework')}
            className="bg-white hover:border-amber-300 rounded-2xl border border-slate-200/80 p-4 shadow-2xs text-left cursor-pointer transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>আজকের হোমওয়ার্ক</span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">📚</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-2">
              {toBengaliNumber(homeworkPeriods.length)}টি বিষয়
            </div>
            <div className="text-xs text-amber-600 font-semibold mt-0.5">
              সাপ্তাহিক অগ্রগতি {toBengaliNumber(childWeeklyProgress.completionPercentage)}%
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('fees')}
            className="bg-white hover:border-rose-300 rounded-2xl border border-rose-200 p-4 shadow-2xs text-left cursor-pointer transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>মাসিক ফি</span>
              <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold">৳</span>
            </div>
            <div className={`text-lg font-black mt-2 ${unpaidInvoice ? 'text-rose-600' : 'text-emerald-600'}`}>
              {unpaidInvoice ? dueAmountFormatted : 'পরিশোধিত ✓'}
            </div>
            <div className="text-xs text-rose-600 font-bold mt-0.5 underline">
              {unpaidInvoice ? 'বিকাশ পরিশোধ →' : 'রসিদ দেখুন →'}
            </div>
          </button>
        </div>

        {/* Compact Quick Menu Grid */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs">
          <div className="text-xs font-bold text-slate-500 mb-2.5 px-1">কুইক মেনু</div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center">
            {quickNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-100 hover:border-emerald-200 cursor-pointer transition"
              >
                <div className="text-lg">{item.emoji}</div>
                <div className="text-[11px] font-bold text-slate-700 mt-1 truncate">{item.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Bento Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  আজকের ক্লাস রুটিন ({getDayNameBn(todayDay)})
                </h3>
                <p className="text-xs text-slate-500">যেকোনো পিরিয়ডে ক্লিক করে পাঠ পরিকল্পনা দেখুন</p>
              </div>
              <button
                type="button"
                onClick={onOpenWeeklyModal}
                className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 cursor-pointer shrink-0"
              >
                সাপ্তাহিক রুটিন
              </button>
            </div>

            {childTodayPeriods.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 font-bold">
                {isFriday ? '🕌 আজ শুক্রবার সাপ্তাহিক ছুটি।' : 'আজ কোনো ক্লাস নির্ধারিত নেই।'}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {childTodayPeriods.map((period) => {
                  const status = getPeriodLiveStatus(period);
                  const isLive = status === 'ongoing';
                  return (
                    <button
                      key={period.id}
                      type="button"
                      onClick={() => onSelectPeriod(period)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        period.isBreak
                          ? 'bg-amber-50 border-amber-200'
                          : isLive
                          ? 'bg-emerald-50 border-2 border-emerald-400'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between text-[11px]">
                        <span className="font-bold text-slate-500">
                          {period.isBreak ? '☕ বিরতি' : `পিরিয়ড ${toBengaliNumber(period.periodNo)}`}
                        </span>
                        <span
                          className={
                            isLive
                              ? 'px-1.5 rounded bg-emerald-600 text-white font-bold text-[10px]'
                              : 'text-slate-400'
                          }
                        >
                          {isLive ? '● লাইভ' : status === 'completed' ? '✓ শেষ' : 'আসন্ন'}
                        </span>
                      </div>
                      <div className="font-bold text-xs sm:text-sm text-slate-900 mt-1 truncate">
                        {period.isBreak ? 'টিফিন ও খেলাধুলা' : period.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        {period.startTime} - {period.endTime}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                আজকের ডায়েরি ও টিফিন
              </span>
              <h4 className="text-sm font-black text-slate-900">
                {latestDiary ? latestDiary.titleBn : 'দৈনিক শ্রেণি ডায়েরি'}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                {latestDiary?.descriptionBn || 'আজকের ক্লাসের ছবি, শিক্ষকের নোট ও টিফিনের তথ্য দেখুন।'}
              </p>
              {latestDiary?.snackDetail && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                  🍎 টিফিন: {latestDiary.snackDetail.itemBn} ✓
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('diary')}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              সব ডায়েরি ও ছবি দেখুন →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // THEME B: MOBILE-FIRST SMART APP STYLE
  // =========================================================================
  if (theme === 'smart-app') {
    const appColorTiles = [
      { ...quickNavItems[0], bg: 'bg-emerald-100 text-emerald-700' },
      { id: 'routine', label: 'রুটিন', emoji: '📅', tab: '__weekly__', bg: 'bg-indigo-100 text-indigo-700' },
      { ...quickNavItems[1], bg: 'bg-amber-100 text-amber-700' },
      { ...quickNavItems[2], bg: 'bg-rose-100 text-rose-700' },
      { ...quickNavItems[3], bg: 'bg-purple-100 text-purple-700' },
      { ...quickNavItems[4], bg: 'bg-sky-100 text-sky-700' },
      { ...quickNavItems[6], bg: 'bg-teal-100 text-teal-700' },
      { ...quickNavItems[7], bg: 'bg-orange-100 text-orange-700' },
    ];

    return (
      <div className="rounded-3xl bg-slate-100 text-slate-900 overflow-hidden pb-6 border border-slate-200/80 shadow-xs">
        {/* Curved Emerald App Header */}
        <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 text-white px-5 pt-6 pb-16 rounded-b-[2rem] shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
                alt={myChild.nameBn}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border-2 border-amber-300 bg-white shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs text-emerald-100">স্বাগতম, অভিভাবক ({childGuardianName})</div>
                <h2 className="text-lg sm:text-xl font-black truncate">
                  {myChild.nameBn} · {getSchoolClassNameBn(myChild.className)} (রোল {myChild.rollNo})
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
                {liveChildStatusInfo.biometricBadge}
              </span>
              <button
                type="button"
                onClick={onManualSync}
                disabled={isManualSyncing}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white cursor-pointer"
                title="অটো সিঙ্ক"
              >
                <RefreshCw className={`w-4 h-4 ${isManualSyncing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Status Strip + App Content */}
        <div className="px-4 sm:px-6 -mt-10 space-y-4">
          <div className="bg-white rounded-2xl shadow-md border border-slate-200/70 p-4 grid grid-cols-3 divide-x divide-slate-100 text-center">
            <div className="px-2">
              <div className="text-xs text-slate-500">প্রবেশ</div>
              <div className="text-sm sm:text-base font-black text-emerald-700 mt-0.5">
                {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}
              </div>
            </div>
            <div className="px-2">
              <div className="text-xs text-slate-500">প্রস্থান</div>
              <div className="text-sm sm:text-base font-black text-slate-700 mt-0.5">
                {childAttendanceStats.checkOutTime || (schoolTimeInfo.isSchoolEnded ? 'ছুটি সম্পন্ন' : 'ক্লাস চলছে')}
              </div>
            </div>
            <button type="button" onClick={() => onNavigateTab('fees')} className="px-2 cursor-pointer">
              <div className="text-xs text-slate-500">বকেয়া ফি</div>
              <div className={`text-sm sm:text-base font-black mt-0.5 ${unpaidInvoice ? 'text-rose-600' : 'text-emerald-600'}`}>
                {unpaidInvoice ? dueAmountFormatted : 'পরিশোধিত ✓'}
              </div>
            </button>
          </div>

          {/* Colorful App-Style Quick Action Grid */}
          <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/70">
            <div className="grid grid-cols-4 gap-3 text-center">
              {appColorTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => (tile.tab === '__weekly__' ? onOpenWeeklyModal() : onNavigateTab(tile.tab))}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  <div className={`w-12 h-12 rounded-2xl ${tile.bg} flex items-center justify-center text-xl shadow-2xs group-hover:scale-105 transition`}>
                    {tile.emoji}
                  </div>
                  <span className="text-xs font-bold text-slate-700">{tile.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 1-Tap Urgent Pickup Pill Banner */}
          <div className="bg-gradient-to-r from-rose-500 to-amber-500 text-white rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🚗</span>
                <div>
                  <div className="text-sm font-black">স্কুল গেটে পৌঁছেছেন?</div>
                  <div className="text-xs text-white/90">
                    এক ক্লিকে শ্রেণি শিক্ষিকা {childClassTeacher.nameBn}-কে পিক-আপ নোটিফিকেশন পাঠান
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPickupForm((v) => !v)}
                className="px-4 py-2 rounded-xl bg-white text-rose-600 font-black text-xs shadow-xs cursor-pointer shrink-0"
              >
                আমি গেটে আছি →
              </button>
            </div>

            {(showPickupForm || pickupSentBanner) && (
              <div className="pt-2 border-t border-white/25 space-y-2">
                {pickupSentBanner && (
                  <div className="p-2.5 rounded-xl bg-white/95 text-emerald-800 text-xs font-bold flex items-center justify-between">
                    <span>✓ পিক-আপ রিকোয়েস্ট সফলভাবে পৌঁছেছে!</span>
                    <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                      ঠিক আছে
                    </button>
                  </div>
                )}
                <form onSubmit={onParentArrivedAtGate} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={parentPickupNote}
                    onChange={(e) => setParentPickupNote(e.target.value)}
                    placeholder="সংক্ষিপ্ত বার্তা (ঐচ্ছিক)..."
                    className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-white/95 text-slate-900 placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-950 text-white font-bold text-xs cursor-pointer"
                  >
                    পাঠান
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Live Class + Homework 2-Card Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                  🟢 {ongoing ? 'এখন চলছে' : 'আজকের ক্লাস'}
                </span>
                <span className="text-xs font-mono text-slate-500">{getDayNameBn(todayDay)}</span>
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">{activePeriodLabel}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{activePeriodSub}</p>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  মোট পিরিয়ড: {toBengaliNumber(childTodayPeriods.length)}টি
                </span>
                <button
                  type="button"
                  onClick={onOpenWeeklyModal}
                  className="font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  সব পিরিয়ড দেখুন →
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full">
                  📚 আজকের হোমওয়ার্ক
                </span>
                <span className="text-xs font-bold text-emerald-700">
                  সাপ্তাহিক {toBengaliNumber(childWeeklyProgress.completionPercentage)}% সম্পন্ন
                </span>
              </div>
              {homeworkPeriods.length === 0 ? (
                <p className="text-xs text-slate-500">আজ আলাদা কোনো বাড়ির কাজ দেওয়া হয়নি।</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {homeworkPeriods.slice(0, 2).map((hw) => {
                    const rec = getStudentHomeworkRecordForDate(myChild.id, undefined, hw.subjectBn || hw.subject);
                    return (
                      <div key={hw.id} className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 truncate">
                          {hw.subjectBn || hw.subject} — {hw.homeworkAssignmentBn || hw.homeworkOrActivityBn}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold shrink-0 ${
                            rec?.status === 'submitted'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-200 text-amber-900'
                          }`}
                        >
                          {rec?.status === 'submitted' ? 'জমা ✓' : 'বাকি'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // THEME C: ELEGANT SPLIT PORTAL (DEEP GREEN + GOLD BRANDING)
  // =========================================================================
  if (theme === 'elegant-split') {
    return (
      <div className="rounded-3xl bg-[#FAF8F5] text-slate-900 p-4 sm:p-6 border border-stone-200/90">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Main Column (8 cols) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Warm Emerald + Gold Signature Header */}
            <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 text-white p-5 sm:p-6 shadow-md border border-amber-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
                  alt={myChild.nameBn}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-300 bg-white p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-xs font-bold text-amber-300 tracking-wide">
                    আনন্দ পাঠশালা · স্টুডেন্ট পোর্টাল
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black mt-0.5 truncate">{myChild.nameBn}</h2>
                  <p className="text-xs text-emerald-100/90 mt-1">
                    {getSchoolClassNameBn(myChild.className)} ({myChild.section}) · রোল {myChild.rollNo} · ব্লাড গ্রুপ {myChild.bloodGroup || 'N/A'}
                  </p>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 text-xs space-y-1 shrink-0">
                <div className="text-amber-300 font-bold">{liveChildStatusInfo.biometricBadge}</div>
                <div className="text-white font-semibold">
                  প্রবেশ: {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}
                </div>
                <div className="text-emerald-200">শিক্ষিকা: {childClassTeacher.nameBn}</div>
              </div>
            </div>

            {/* Timeline Style Today's Schedule */}
            <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-900">📖 আজকের ক্লাস টাইমলাইন</h3>
                <button
                  type="button"
                  onClick={onOpenWeeklyModal}
                  className="text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-full cursor-pointer"
                >
                  {getDayNameBn(todayDay)} · {toBengaliNumber(childTodayPeriods.length)}টি পিরিয়ড
                </button>
              </div>

              {childTodayPeriods.length === 0 ? (
                <div className="p-6 rounded-2xl bg-stone-50 border border-dashed border-stone-200 text-center text-xs font-bold text-slate-500">
                  {isFriday ? '🕌 আজ শুক্রবার — সাপ্তাহিক ছুটি।' : 'আজ কোনো ক্লাস নির্ধারিত নেই।'}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {childTodayPeriods.map((period) => {
                    const status = getPeriodLiveStatus(period);
                    const isLive = status === 'ongoing';
                    return (
                      <button
                        key={period.id}
                        type="button"
                        onClick={() => onSelectPeriod(period)}
                        className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          period.isBreak
                            ? 'bg-amber-50/70 border-amber-200'
                            : isLive
                            ? 'bg-emerald-50/80 border-2 border-emerald-500'
                            : 'bg-stone-50 hover:bg-stone-100 border-stone-200/80'
                        }`}
                      >
                        <div className={`w-20 text-xs font-mono font-bold shrink-0 ${isLive ? 'text-emerald-800' : 'text-slate-500'}`}>
                          {period.startTime}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-black text-slate-900 truncate">
                            {period.isBreak ? '☕ টিফিন ও স্বাস্থ্যকর নাস্তা বিরতি' : period.subject}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {period.isBreak
                              ? `${period.startTime} - ${period.endTime}`
                              : `${period.teacherNameBn} · রুম ${period.room}`}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            isLive
                              ? 'px-2.5 py-1 rounded-full bg-emerald-600 text-white'
                              : status === 'completed'
                              ? 'text-slate-400'
                              : 'text-amber-700'
                          }`}
                        >
                          {isLive ? 'চলমান' : status === 'completed' ? '✓ শেষ' : 'আসন্ন'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Homework & Skill Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-2xs space-y-2.5">
                <div className="text-xs font-black text-amber-800">
                  📚 বাড়ির কাজ ({toBengaliNumber(homeworkPeriods.length)}টি)
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {childWeeklyProgress.weekLabelBn}
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {childWeeklyProgress.teacherSummaryNoteBn}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('homework')}
                  className="pt-1 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  বিস্তারিত চেকলিস্ট →
                </button>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-2xs space-y-2.5">
                <div className="text-xs font-black text-emerald-800">🌟 হোলিস্টিক স্কিল ব্যাজ</div>
                <div className="text-sm font-bold text-slate-900">
                  {childAssessment?.overallBadgeBn || 'নক্ষত্র প্রতিভা (Star Explorer)'}
                </div>
                <p className="text-xs text-slate-600">
                  সাপ্তাহিক অগ্রগতি {toBengaliNumber(childWeeklyProgress.completionPercentage)}% · উপস্থিতি {toBengaliNumber(childAttendanceStats.presentRate)}%
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skills')}
                  className="pt-1 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  রিপোর্ট কার্ড দেখুন →
                </button>
              </div>
            </div>
          </div>

          {/* Right Sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Fee Alert Card */}
            <div className="bg-white rounded-3xl border border-rose-200 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full">
                  💳 ফি নোটিফিকেশন
                </span>
                <span className="text-xs font-bold text-rose-600">
                  {unpaidInvoice ? 'বকেয়া' : 'পরিশোধিত'}
                </span>
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  {unpaidInvoice ? `${unpaidInvoice.monthBn}-এর বিল` : 'সকল বিল পরিশোধিত'}
                </div>
                <div className="text-2xl font-black text-slate-900 mt-0.5">
                  {unpaidInvoice ? dueAmountFormatted : '৳ ০'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('fees')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs cursor-pointer shadow-xs"
              >
                {unpaidInvoice ? 'বিকাশ দিয়ে পরিশোধ করুন →' : 'ফি ও রসিদ দেখুন →'}
              </button>
            </div>

            {/* Gate Pickup Card */}
            <div className="bg-white rounded-3xl border border-amber-200 p-5 shadow-2xs space-y-3">
              <div className="text-sm font-black text-slate-900">🚗 মেইন গেট পিক-আপ</div>
              <p className="text-xs text-slate-600">
                গেটে পৌঁছে শ্রেণি শিক্ষিকা {childClassTeacher.nameBn}-কে তাৎক্ষণিক বার্তা পাঠান।
              </p>
              {pickupSentBanner && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center justify-between">
                  <span>✓ বার্তা পৌঁছেছে!</span>
                  <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                    ঠিক আছে
                  </button>
                </div>
              )}
              <form onSubmit={onParentArrivedAtGate} className="space-y-2">
                <input
                  type="text"
                  value={parentPickupNote}
                  onChange={(e) => setParentPickupNote(e.target.value)}
                  placeholder="সংক্ষিপ্ত বার্তা (ঐচ্ছিক)..."
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:bg-white"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs cursor-pointer"
                >
                  শিক্ষককে পিক-আপ জানান
                </button>
              </form>
            </div>

            {/* Quick Links List */}
            <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-500 uppercase">দ্রুত অ্যাক্সেস</span>
                <button
                  type="button"
                  onClick={onManualSync}
                  disabled={isManualSyncing}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  {isManualSyncing ? 'সিঙ্ক...' : '🔄 সিঙ্ক'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                {quickNavItems.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateTab(item.tab)}
                    className="p-2.5 rounded-xl bg-stone-50 hover:bg-emerald-50 text-slate-800 text-left cursor-pointer truncate"
                  >
                    {item.emoji} {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // THEME 1: PLAYFUL KIDS (DUOLINGO / CLASSDOJO STYLE)
  // =========================================================================
  if (theme === 'playful') {
    return (
      <div className="rounded-3xl bg-[#F7FBF2] text-slate-900 p-4 sm:p-6 space-y-5 border-2 border-[#D7FFB8]">
        {/* Playful Hero Banner */}
        <div className="bg-white rounded-3xl border-2 border-[#E5E5E5] border-b-[5px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <img
                src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
                alt={myChild.nameBn}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-full object-cover border-4 border-[#58CC02] bg-white p-0.5 shadow-sm"
              />
              <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-[#FFC800] border-2 border-white text-[11px] font-black text-amber-950">
                ★ {toBengaliNumber(childAttendanceStats.presentRate)}%
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 truncate">
                  হ্যালো, {myChild.nameBn}! 👋
                </h2>
                <span className="px-3 py-1 rounded-full bg-[#D7FFB8] text-[#46A302] text-xs font-black border border-[#58CC02]/40">
                  {liveChildStatusInfo.text}
                </span>
              </div>
              <p className="text-xs font-bold text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                <span>{getSchoolClassNameBn(myChild.className)} ({myChild.section})</span>
                <span>·</span>
                <span>আইডি নং- {myChild.rollNo}</span>
                <span>·</span>
                <span>অভিভাবক: {childGuardianName}</span>
                <span>·</span>
                <span className="text-[#FF9600]">প্রবেশ: {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onManualSync}
              disabled={isManualSyncing}
              className="px-3.5 py-2.5 rounded-2xl bg-[#FFF4CC] hover:bg-[#ffecaa] border-2 border-[#FFC800] border-b-4 text-xs font-black text-amber-950 flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isManualSyncing ? 'animate-spin' : ''}`} />
              <span>{isManualSyncing ? 'সিঙ্ক হচ্ছে...' : syncDoneFlash ? 'সিঙ্ক সম্পন্ন ✓' : 'অটো সিঙ্ক'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPickupForm((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[#FF4B4B] hover:bg-[#ff5e5e] text-white font-black text-xs border-b-4 border-[#CC2E2E] cursor-pointer active:translate-y-0.5 transition flex items-center gap-1.5"
            >
              <BellRing className="w-4 h-4" />
              <span>🚗 আমি গেটে আছি!</span>
            </button>
          </div>
        </div>

        {/* Collapsible Gate Pickup Drawer */}
        {(showPickupForm || pickupSentBanner) && (
          <div className="bg-white rounded-3xl border-2 border-[#FF4B4B]/40 border-b-[5px] p-4 sm:p-5 space-y-3">
            {pickupSentBanner && (
              <div className="p-3 rounded-2xl bg-[#D7FFB8] border border-[#58CC02] text-xs font-black text-[#2e6b00] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  শ্রেণি শিক্ষিকা {childClassTeacher.nameBn}-এর কাছে আপনার পিক-আপ রিকোয়েস্ট সফলভাবে পৌঁছেছে!
                </span>
                <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                  ঠিক আছে
                </button>
              </div>
            )}
            <form onSubmit={onParentArrivedAtGate} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={parentPickupNote}
                onChange={(e) => setParentPickupNote(e.target.value)}
                placeholder={`শিক্ষক ${childClassTeacher.nameBn}-এর জন্য বার্তা (ঐচ্ছিক)...`}
                className="flex-1 px-4 py-2.5 text-xs font-semibold bg-[#F7FBF2] border-2 border-[#E5E5E5] rounded-2xl focus:outline-none focus:border-[#58CC02]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-[#58CC02] hover:bg-[#4eb800] text-white font-black text-xs border-b-4 border-[#46A302] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>পিক-আপ বার্তা পাঠান</span>
              </button>
            </form>
          </div>
        )}

        {/* Chunky 3D Quick Action Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onOpenWeeklyModal}
            className="bg-[#58CC02] hover:bg-[#52be02] text-white rounded-2xl p-4 border-b-[5px] border-[#46A302] text-left cursor-pointer active:translate-y-0.5 transition"
          >
            <div className="text-2xl">📅</div>
            <div className="text-sm font-black mt-1.5 truncate">{activePeriodLabel}</div>
            <div className="text-xs text-white/90 font-semibold truncate">{activePeriodSub}</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('homework')}
            className="bg-[#1CB0F6] hover:bg-[#14a3e6] text-white rounded-2xl p-4 border-b-[5px] border-[#1489C4] text-left cursor-pointer active:translate-y-0.5 transition"
          >
            <div className="text-2xl">📚</div>
            <div className="text-sm font-black mt-1.5">বাড়ির কাজ</div>
            <div className="text-xs text-white/90 font-semibold">
              {homeworkPeriods.length > 0 ? `${toBengaliNumber(homeworkPeriods.length)}টি বিষয়` : 'কোনো কাজ বাকি নেই'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('skills')}
            className="bg-[#CE82FF] hover:bg-[#c36eff] text-white rounded-2xl p-4 border-b-[5px] border-[#A55EEA] text-left cursor-pointer active:translate-y-0.5 transition"
          >
            <div className="text-2xl">🏆</div>
            <div className="text-sm font-black mt-1.5">স্কিল ও ফলাফল</div>
            <div className="text-xs text-white/90 font-semibold truncate">
              {childAssessment?.overallBadgeBn || '🌟 নক্ষত্র প্রতিভা'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('fees')}
            className="bg-[#FF9600] hover:bg-[#f08c00] text-white rounded-2xl p-4 border-b-[5px] border-[#CC7700] text-left cursor-pointer active:translate-y-0.5 transition"
          >
            <div className="text-2xl">💳</div>
            <div className="text-sm font-black mt-1.5">ফি ও পেমেন্ট</div>
            <div className="text-xs text-white/90 font-semibold">
              {unpaidInvoice ? `বকেয়া ${dueAmountFormatted}` : 'সব ফি পরিশোধিত ✓'}
            </div>
          </button>
        </div>

        {/* Today's Class Adventure + Weekly Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-3xl border-2 border-[#E5E5E5] border-b-[5px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-base font-black text-slate-900">🚀 আজকের ক্লাস অ্যাডভেঞ্চার</h3>
              <button
                type="button"
                onClick={onOpenWeeklyModal}
                className="px-3 py-1.5 rounded-xl bg-[#E5F6FF] hover:bg-[#d2efff] text-[#1489C4] text-xs font-black cursor-pointer"
              >
                {getDayNameBn(todayDay)} · সাপ্তাহিক রুটিন →
              </button>
            </div>

            {childTodayPeriods.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[#F7FBF2] border-2 border-dashed border-[#D7FFB8] text-center text-xs font-bold text-slate-600">
                {isFriday ? '🕌 আজ শুক্রবার সাপ্তাহিক ছুটি!' : 'আজকের ক্লাস রুটিন এখনো যুক্ত হয়নি।'}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {childTodayPeriods.map((period) => {
                  const status = getPeriodLiveStatus(period);
                  const isLive = status === 'ongoing';
                  return (
                    <button
                      key={period.id}
                      type="button"
                      onClick={() => onSelectPeriod(period)}
                      className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                        period.isBreak
                          ? 'bg-[#FFF4CC] border-[#FFC800]'
                          : isLive
                          ? 'bg-[#FFF9DB] border-[#FFC800] border-b-4 shadow-xs'
                          : status === 'completed'
                          ? 'bg-[#F0F9EB] border-[#58CC02]/40'
                          : 'bg-slate-50 border-slate-200 hover:border-[#1CB0F6]'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[11px] font-black">
                        <span className="text-slate-600">
                          {period.isBreak ? '☕ বিরতি' : `পিরিয়ড ${toBengaliNumber(period.periodNo)}`}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                            isLive
                              ? 'bg-[#FFC800] text-amber-950'
                              : status === 'completed'
                              ? 'text-[#46A302]'
                              : 'text-slate-500'
                          }`}
                        >
                          {isLive ? 'চলমান' : status === 'completed' ? '✓ শেষ' : 'আসন্ন'}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
                        {period.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 font-semibold mt-0.5 truncate">
                        {period.startTime} - {period.endTime}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Playful Progress Bar */}
            <div className="p-3.5 rounded-2xl bg-[#F7FBF2] border-2 border-[#D7FFB8] space-y-2">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="text-[#46A302]">
                  সাপ্তাহিক পাঠ অগ্রগতি ({childWeeklyProgress.weekLabelBn})
                </span>
                <span className="text-[#46A302]">
                  {toBengaliNumber(childWeeklyProgress.completionPercentage)}% সম্পন্ন! 🌟
                </span>
              </div>
              <div className="w-full h-3.5 bg-[#E5E5E5] rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-[#58CC02] rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(10, childWeeklyProgress.completionPercentage)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 font-medium">
                📝 {childWeeklyProgress.teacherSummaryNoteBn}
              </p>
            </div>
          </div>

          {/* Right Column: Diary + Gate Pass */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border-2 border-[#E5E5E5] border-b-[5px] p-5 space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFE8F0] text-[#E63973] text-xs font-black">
                🎨 আজকের ডায়েরি ও টিফিন
              </span>
              {latestDiary ? (
                <>
                  <h4 className="text-sm font-black text-slate-900">{latestDiary.titleBn}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{latestDiary.descriptionBn}</p>
                  {latestDiary.snackDetail && (
                    <div className="p-2.5 rounded-2xl bg-[#FFF4CC] border border-[#FFE066] text-xs font-black text-amber-950">
                      🍱 টিফিন: {latestDiary.snackDetail.itemBn} ✓
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-500">আজকের ডায়েরি পোস্ট দেখতে নিচে ক্লিক করুন।</p>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('diary')}
                className="w-full py-2.5 rounded-2xl bg-[#1CB0F6] hover:bg-[#14a3e6] text-white font-black text-xs border-b-4 border-[#1489C4] cursor-pointer active:translate-y-0.5"
              >
                সব ছবি ও ডায়েরি দেখুন →
              </button>
            </div>

            <div className="bg-white rounded-3xl border-2 border-[#E5E5E5] border-b-[5px] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800">
                <span>🛡️ নিরাপদ গেট-পাস</span>
                <span className="text-[#46A302]">{toBengaliNumber(authorizedPickups.length)} জন ভেরিফাইড</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigateTab('pickup')}
                  className="flex-1 py-2 rounded-xl bg-[#D7FFB8] text-[#2e6b00] font-black text-xs cursor-pointer"
                >
                  গেট-পাস
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('chat')}
                  className="flex-1 py-2 rounded-xl bg-[#E5F6FF] text-[#1489C4] font-black text-xs cursor-pointer"
                >
                  শিক্ষক চ্যাট
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // THEME 2: ULTRA-CLEAN APPLE / LINEAR SAAS LOOK
  // =========================================================================
  if (theme === 'apple') {
    return (
      <div className="rounded-3xl bg-[#F5F5F7] text-[#1D1D1F] p-5 sm:p-7 space-y-6 border border-black/[0.06]">
        {/* Minimalist Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-black/10">
          <div className="flex items-center gap-4 min-w-0">
            <img
              src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
              alt={myChild.nameBn}
              referrerPolicy="no-referrer"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-black/10 shadow-2xs shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1D1F] truncate">
                  {myChild.nameBn}
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-white border border-black/10 text-emerald-700">
                  <span className={`w-1.5 h-1.5 rounded-full ${liveChildStatusInfo.dotColor}`} />
                  {liveChildStatusInfo.biometricBadge}
                </span>
              </div>
              <p className="text-xs text-[#6E6E73] mt-1">
                {getSchoolClassNameBn(myChild.className)} · {myChild.section} · রোল {myChild.rollNo} · ব্লাড গ্রুপ {myChild.bloodGroup || 'N/A'} · অভিভাবক: {childGuardianName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onManualSync}
              disabled={isManualSyncing}
              className="px-3.5 py-2 rounded-full bg-white hover:bg-neutral-50 border border-black/10 text-xs font-medium text-[#1D1D1F] transition cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isManualSyncing ? 'animate-spin' : ''}`} />
              <span>{isManualSyncing ? 'সিঙ্ক হচ্ছে...' : syncDoneFlash ? 'সিঙ্ক সম্পন্ন' : 'সিঙ্ক করুন'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPickupForm((v) => !v)}
              className="px-4 py-2 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs font-medium transition cursor-pointer"
            >
              গেট পিক-আপ রিকোয়েস্ট
            </button>
          </div>
        </div>

        {/* Clean Pickup Bar */}
        {(showPickupForm || pickupSentBanner) && (
          <div className="bg-white rounded-2xl border border-black/[0.08] p-4 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {pickupSentBanner && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
                <span>✓ {childClassTeacher.nameBn}-এর কাছে পিক-আপ বার্তা পাঠানো হয়েছে।</span>
                <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                  বন্ধ করুন
                </button>
              </div>
            )}
            <form onSubmit={onParentArrivedAtGate} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={parentPickupNote}
                onChange={(e) => setParentPickupNote(e.target.value)}
                placeholder="মেইন গেট থেকে সংক্ষিপ্ত বার্তা (ঐচ্ছিক)..."
                className="flex-1 px-3.5 py-2 text-xs bg-[#F5F5F7] border border-black/10 rounded-xl focus:outline-none focus:bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1D1D1F] hover:bg-black text-white text-xs font-medium cursor-pointer"
              >
                শিক্ষককে জানান
              </button>
            </form>
          </div>
        )}

        {/* 4 Apple Bento KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-2xl p-4 border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="text-xs font-medium text-[#86868B]">উপস্থিতি ও প্রবেশ</div>
            <div className="text-xl sm:text-2xl font-semibold tracking-tight mt-1.5">
              {toBengaliNumber(childAttendanceStats.presentRate)}%
            </div>
            <div className="text-xs text-emerald-600 mt-1">
              প্রবেশ: {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="text-xs font-medium text-[#86868B]">চলমান পিরিয়ড</div>
            <div className="text-xl sm:text-2xl font-semibold tracking-tight mt-1.5 truncate">
              {activePeriodLabel}
            </div>
            <div className="text-xs text-[#6E6E73] mt-1 truncate">{activePeriodSub}</div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="text-xs font-medium text-[#86868B]">সাপ্তাহিক অগ্রগতি</div>
            <div className="text-xl sm:text-2xl font-semibold tracking-tight mt-1.5">
              {toBengaliNumber(childWeeklyProgress.completionPercentage)}%
            </div>
            <div className="text-xs text-[#6E6E73] mt-1">
              {toBengaliNumber(homeworkPeriods.length)}টি হোমওয়ার্ক নির্ধারিত
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('fees')}
            className="bg-white rounded-2xl p-4 border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)] text-left hover:border-black/15 transition cursor-pointer"
          >
            <div className="text-xs font-medium text-[#86868B]">টিউশন ফি</div>
            <div
              className={`text-xl sm:text-2xl font-semibold tracking-tight mt-1.5 ${
                unpaidInvoice ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {unpaidInvoice ? dueAmountFormatted : 'পরিশোধিত'}
            </div>
            <div className="text-xs font-medium text-[#0066CC] mt-1">
              {unpaidInvoice ? 'বিকাশ পরিশোধ →' : 'রসিদ দেখুন →'}
            </div>
          </button>
        </div>

        {/* Linear-Style Routine Table + Clean Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1D1D1F]">
                  আজকের সময়সূচি · {getDayNameBn(todayDay)}
                </span>
                <button
                  type="button"
                  onClick={onOpenWeeklyModal}
                  className="text-xs text-[#0066CC] font-medium hover:underline cursor-pointer"
                >
                  পূর্ণাঙ্গ সাপ্তাহিক রুটিন
                </button>
              </div>
              {childTodayPeriods.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#86868B]">
                  {isFriday ? 'আজ শুক্রবার — সাপ্তাহিক ছুটি।' : 'আজ কোনো নির্ধারিত ক্লাস নেই।'}
                </div>
              ) : (
                <div className="divide-y divide-black/[0.05] text-xs">
                  {childTodayPeriods.map((period) => {
                    const status = getPeriodLiveStatus(period);
                    const isLive = status === 'ongoing';
                    return (
                      <button
                        key={period.id}
                        type="button"
                        onClick={() => onSelectPeriod(period)}
                        className={`w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer hover:bg-[#F5F5F7]/80 ${
                          isLive ? 'bg-[#F5F5F7]/70' : ''
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="font-mono text-[#6E6E73] w-24 shrink-0">
                            {period.startTime}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#1D1D1F] truncate">
                              {period.isBreak ? '☕ টিফিন বিরতি' : period.subject}
                            </div>
                            <div className="text-[#86868B] truncate">
                              {period.isBreak
                                ? `${period.startTime} - ${period.endTime}`
                                : `${period.teacherNameBn} · রুম ${period.room}`}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-medium ${
                            isLive
                              ? 'px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700'
                              : 'text-[#86868B]'
                          }`}
                        >
                          {isLive ? '● চলমান' : status === 'completed' ? 'সম্পন্ন' : 'আসন্ন'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clean Homework Accordion */}
            <div className="bg-white rounded-2xl border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowHomeworkList((v) => !v)}
                className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-[#1D1D1F] cursor-pointer hover:bg-[#F5F5F7]/60"
              >
                <span>আজকের বাড়ির কাজ ({toBengaliNumber(homeworkPeriods.length)}টি বিষয়)</span>
                {showHomeworkList ? <ChevronUp className="w-4 h-4 text-[#86868B]" /> : <ChevronDown className="w-4 h-4 text-[#86868B]" />}
              </button>
              {showHomeworkList && (
                <div className="px-5 pb-4 pt-1 border-t border-black/[0.05] space-y-2.5 text-xs">
                  {homeworkPeriods.length === 0 ? (
                    <p className="text-[#86868B] py-2">আজ আলাদা কোনো বাড়ির কাজ নেই।</p>
                  ) : (
                    homeworkPeriods.map((hw) => {
                      const rec = getStudentHomeworkRecordForDate(myChild.id, undefined, hw.subjectBn || hw.subject);
                      return (
                        <div key={hw.id} className="p-3 rounded-xl bg-[#F5F5F7] space-y-1">
                          <div className="flex items-center justify-between font-semibold">
                            <span>{hw.subjectBn || hw.subject}</span>
                            <span className="text-[#6E6E73]">
                              {rec?.status === 'submitted' ? '✓ জমা দিয়েছে' : hw.homeworkDueDateBn || 'পরবর্তী ক্লাসে জমা'}
                            </span>
                          </div>
                          <p className="text-[#6E6E73]">{hw.homeworkAssignmentBn || hw.homeworkOrActivityBn}</p>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-black/[0.06] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-3">
              <div className="text-xs font-semibold text-[#1D1D1F]">দ্রুত অ্যাক্সেস</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {quickNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateTab(item.tab)}
                    className="px-3 py-2.5 rounded-xl bg-[#F5F5F7] hover:bg-neutral-200/70 text-[#1D1D1F] font-medium text-left transition cursor-pointer truncate"
                  >
                    {item.emoji} {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-black/[0.06] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-2">
              <div className="text-xs font-semibold text-[#1D1D1F]">শ্রেণি শিক্ষিকা ও ডায়েরি</div>
              <div className="text-sm font-medium text-[#1D1D1F]">{childClassTeacher.nameBn}</div>
              <div className="text-xs text-[#6E6E73]">হেল্পলাইন: {childClassTeacher.phone}</div>
              {latestDiary && (
                <div className="mt-2 pt-2 border-t border-black/[0.05] text-xs text-[#6E6E73]">
                  <strong className="text-[#1D1D1F] block">{latestDiary.titleBn}</strong>
                  <span className="line-clamp-2 mt-0.5 block">{latestDiary.descriptionBn}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('chat')}
                className="mt-1 text-xs font-medium text-[#0066CC] hover:underline cursor-pointer"
              >
                শিক্ষককে বার্তা পাঠান →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // THEME 3: DARK PREMIUM GLASSMORPHISM
  // =========================================================================
  if (theme === 'dark-glass') {
    return (
      <div className="relative rounded-3xl bg-[#070B14] text-white p-5 sm:p-7 overflow-hidden space-y-5 border border-white/10 shadow-2xl">
        {/* Ambient Glow Orbs */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 -right-24 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl" />

        {/* Glass Hero Header */}
        <div className="relative bg-white/[0.045] backdrop-blur-xl border border-white/10 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 p-[2px] shadow-lg shadow-emerald-500/20 shrink-0">
              <img
                src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
                alt={myChild.nameBn}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-[14px] object-cover bg-[#0B1221]"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                  {myChild.nameBn}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                  {liveChildStatusInfo.text}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {getSchoolClassNameBn(myChild.className)} ({myChild.section}) · রোল {myChild.rollNo} · প্রবেশ:{' '}
                <span className="text-emerald-300 font-semibold">
                  {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}
                </span>{' '}
                · প্রস্থান:{' '}
                <span className="text-cyan-300 font-semibold">
                  {childAttendanceStats.checkOutTime || (schoolTimeInfo.isSchoolEnded ? 'ছুটি সম্পন্ন' : 'ক্লাস চলছে')}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onManualSync}
              disabled={isManualSyncing}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-300 ${isManualSyncing ? 'animate-spin' : ''}`} />
              <span>{isManualSyncing ? 'সিঙ্ক হচ্ছে...' : syncDoneFlash ? 'সিঙ্ক সম্পন্ন ✓' : 'অটো সিঙ্ক'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPickupForm((v) => !v)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20 cursor-pointer transition"
            >
              🚗 আমি গেটে আছি — পিক-আপ
            </button>
          </div>
        </div>

        {/* Dark Glass Pickup Form */}
        {(showPickupForm || pickupSentBanner) && (
          <div className="relative bg-white/[0.05] backdrop-blur-xl border border-emerald-400/30 rounded-2xl p-4 space-y-3">
            {pickupSentBanner && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200 flex items-center justify-between">
                <span>✓ {childClassTeacher.nameBn}-এর কাছে পিক-আপ রিকোয়েস্ট পাঠানো হয়েছে।</span>
                <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                  ঠিক আছে
                </button>
              </div>
            )}
            <form onSubmit={onParentArrivedAtGate} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={parentPickupNote}
                onChange={(e) => setParentPickupNote(e.target.value)}
                placeholder="মেইন গেট থেকে বার্তা লিখুন (ঐচ্ছিক)..."
                className="flex-1 px-4 py-2.5 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                বার্তা পাঠান
              </button>
            </form>
          </div>
        )}

        {/* 4 Luminous Glass KPIs */}
        <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white/[0.045] backdrop-blur-xl border border-white/10 rounded-2xl p-4">
            <div className="text-xs text-slate-400">উপস্থিতির হার</div>
            <div className="text-2xl font-black text-emerald-300 mt-1.5">
              {toBengaliNumber(childAttendanceStats.presentRate)}%
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full mt-2.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full"
                style={{ width: `${childAttendanceStats.presentRate}%` }}
              />
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-500/15 to-cyan-500/10 backdrop-blur-xl border border-emerald-400/30 rounded-2xl p-4">
            <div className="text-xs text-emerald-200/80">বর্তমান ক্লাস</div>
            <div className="text-lg sm:text-xl font-black text-white mt-1.5 truncate">
              {activePeriodLabel}
            </div>
            <div className="text-xs text-emerald-300 mt-1 truncate">{activePeriodSub}</div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('homework')}
            className="bg-white/[0.045] hover:bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-4 text-left cursor-pointer transition"
          >
            <div className="text-xs text-slate-400">হোমওয়ার্ক ও অগ্রগতি</div>
            <div className="text-xl sm:text-2xl font-black text-cyan-300 mt-1.5">
              {toBengaliNumber(homeworkPeriods.length)}টি বিষয়
            </div>
            <div className="text-xs text-slate-400 mt-1">
              সাপ্তাহিক {toBengaliNumber(childWeeklyProgress.completionPercentage)}% সম্পন্ন
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('fees')}
            className="bg-white/[0.045] hover:bg-white/[0.07] backdrop-blur-xl border border-rose-400/30 rounded-2xl p-4 text-left cursor-pointer transition"
          >
            <div className="text-xs text-rose-300">টিউশন ফি</div>
            <div className="text-xl sm:text-2xl font-black text-white mt-1.5">
              {unpaidInvoice ? dueAmountFormatted : 'পরিশোধিত ✓'}
            </div>
            <div className="text-xs text-amber-300 font-bold mt-1">
              {unpaidInvoice ? 'বিকাশ পেমেন্ট →' : 'রসিদ দেখুন →'}
            </div>
          </button>
        </div>

        {/* Glass Routine + Quick Actions */}
        <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white/[0.045] backdrop-blur-xl border border-white/10 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">আজকের লাইভ রুটিন ({getDayNameBn(todayDay)})</h3>
              <button
                type="button"
                onClick={onOpenWeeklyModal}
                className="text-xs text-cyan-300 hover:text-cyan-200 font-bold cursor-pointer"
              >
                সাপ্তাহিক রুটিন →
              </button>
            </div>
            {childTodayPeriods.length === 0 ? (
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-center text-xs text-slate-400">
                {isFriday ? '🕌 আজ শুক্রবার সাপ্তাহিক ছুটি।' : 'আজ কোনো ক্লাস নির্ধারিত নেই।'}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {childTodayPeriods.map((period) => {
                  const status = getPeriodLiveStatus(period);
                  const isLive = status === 'ongoing';
                  return (
                    <button
                      key={period.id}
                      type="button"
                      onClick={() => onSelectPeriod(period)}
                      className={`p-3.5 rounded-2xl text-left transition cursor-pointer border ${
                        period.isBreak
                          ? 'bg-amber-500/10 border-amber-400/25'
                          : isLive
                          ? 'bg-emerald-500/15 border-emerald-400/50 shadow-md shadow-emerald-500/10'
                          : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/10'
                      }`}
                    >
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className={isLive ? 'text-emerald-300' : 'text-slate-400'}>
                          {period.startTime}
                        </span>
                        <span className={isLive ? 'text-emerald-300' : 'text-slate-500'}>
                          {isLive ? '● LIVE' : status === 'completed' ? '✓' : 'আসন্ন'}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-black text-white mt-1 truncate">
                        {period.isBreak ? '☕ টিফিন বিরতি' : period.subject}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 truncate">
                        {period.isBreak ? `${period.startTime} - ${period.endTime}` : period.teacherNameBn}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white/[0.045] backdrop-blur-xl border border-white/10 rounded-3xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-cyan-300">🛡️ গেট-পাস, ডায়েরি ও কুইক লিংক</span>
              <h4 className="text-sm font-black text-white">
                {latestDiary ? latestDiary.titleBn : 'নিরাপদ পিক-আপ সক্রিয়'}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                {latestDiary?.snackDetail
                  ? `🍎 আজকের টিফিন: ${latestDiary.snackDetail.itemBn}`
                  : `${toBengaliNumber(authorizedPickups.length)} জন ভেরিফাইড অভিভাবক যুক্ত আছেন।`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {quickNavItems.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white text-left cursor-pointer truncate"
                >
                  {item.emoji} {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // THEME 4: COLORFUL ILLUSTRATED MODERN SCHOOL PORTAL
  // =========================================================================
  return (
    <div className="rounded-3xl bg-[#FFFDF8] text-slate-900 p-4 sm:p-6 space-y-5 border border-amber-200/70">
      {/* Illustrated Warm Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#E0F7EE] via-[#EEF7FF] to-[#FFF4E0] border border-emerald-200/70 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
        <div className="flex items-center gap-4 min-w-0 relative z-10">
          <div className="relative shrink-0">
            <img
              src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
              alt={myChild.nameBn}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-18 sm:h-18 rounded-3xl object-cover border-2 border-amber-300 bg-white p-0.5 shadow-sm"
            />
            <span className="absolute -top-2 -right-2 text-lg">🌻</span>
          </div>
          <div className="min-w-0">
            <span className="inline-block px-3 py-0.5 rounded-full bg-white/90 text-emerald-800 text-xs font-bold border border-emerald-200">
              আনন্দ পাঠশালা · স্টুডেন্ট পোর্টাল
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 truncate">
              {myChild.nameBn}
            </h2>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              {getSchoolClassNameBn(myChild.className)} ({myChild.section}) · রোল {myChild.rollNo} · {liveChildStatusInfo.text}
            </p>
          </div>
        </div>

        {/* Custom School Bus SVG + Actions */}
        <div className="flex items-center gap-3 flex-wrap relative z-10 shrink-0">
          <svg className="w-20 h-14 hidden sm:block shrink-0" viewBox="0 0 96 72" fill="none" aria-hidden="true">
            <circle cx="76" cy="18" r="10" fill="#FDE68A" />
            <rect x="10" y="30" width="64" height="28" rx="8" fill="#FBBF24" />
            <rect x="18" y="36" width="14" height="10" rx="3" fill="#EFF6FF" />
            <rect x="36" y="36" width="14" height="10" rx="3" fill="#EFF6FF" />
            <rect x="54" y="36" width="14" height="10" rx="3" fill="#EFF6FF" />
            <circle cx="26" cy="58" r="7" fill="#334155" />
            <circle cx="58" cy="58" r="7" fill="#334155" />
            <circle cx="26" cy="58" r="3" fill="#CBD5E1" />
            <circle cx="58" cy="58" r="3" fill="#CBD5E1" />
          </svg>
          <button
            type="button"
            onClick={onManualSync}
            disabled={isManualSyncing}
            className="px-3.5 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isManualSyncing ? 'animate-spin' : ''}`} />
            <span>{isManualSyncing ? 'সিঙ্ক...' : syncDoneFlash ? 'সিঙ্ক ✓' : 'সিঙ্ক'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPickupForm((v) => !v)}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer transition"
          >
            🚗 গেট পিক-আপ জানান
          </button>
        </div>
      </div>

      {/* Pickup Bar */}
      {(showPickupForm || pickupSentBanner) && (
        <div className="rounded-3xl bg-[#FFF7ED] border border-amber-200 p-4 space-y-3">
          {pickupSentBanner && (
            <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center justify-between">
              <span>✓ {childClassTeacher.nameBn}-এর কাছে পিক-আপ বার্তা পৌঁছেছে!</span>
              <button type="button" onClick={() => setPickupSentBanner(false)} className="underline cursor-pointer">
                ঠিক আছে
              </button>
            </div>
          )}
          <form onSubmit={onParentArrivedAtGate} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={parentPickupNote}
              onChange={(e) => setParentPickupNote(e.target.value)}
              placeholder="শিক্ষকের জন্য বার্তা (ঐচ্ছিক)..."
              className="flex-1 px-4 py-2.5 text-xs bg-white border border-amber-200 rounded-2xl focus:outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
            >
              পিক-আপ পাঠান
            </button>
          </form>
        </div>
      )}

      {/* 4 Pastel Illustrated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-3xl bg-[#ECFDF5] border border-emerald-200/80 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-emerald-900">হাজিরা ও সময়</span>
            <svg className="w-8 h-8" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <circle cx="18" cy="18" r="16" fill="#D1FAE5" />
              <path d="M12 18.5L16 22.5L24.5 14" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="text-lg font-black text-emerald-950">
            {childAttendanceStats.recentCheckIn || 'অপেক্ষমাণ'}
          </div>
          <div className="text-xs text-emerald-800 font-medium">
            মাসিক উপস্থিতি {toBengaliNumber(childAttendanceStats.presentRate)}%
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWeeklyModal}
          className="rounded-3xl bg-[#EEF2FF] hover:bg-[#e4eaff] border border-indigo-200/80 p-4 space-y-2 text-left cursor-pointer transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-indigo-900">এখন ক্লাস</span>
            <svg className="w-8 h-8" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <circle cx="18" cy="18" r="16" fill="#E0E7FF" />
              <path d="M11 13C14 13 17 14 18 16C19 14 22 13 25 13V24C22 24 19 25 18 27C17 25 14 24 11 24V13Z" fill="#4F46E5" />
            </svg>
          </div>
          <div className="text-lg font-black text-indigo-950 truncate">{activePeriodLabel}</div>
          <div className="text-xs text-indigo-800 font-medium truncate">{activePeriodSub}</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('homework')}
          className="rounded-3xl bg-[#FFF7ED] hover:bg-[#ffedd5] border border-amber-200/80 p-4 space-y-2 text-left cursor-pointer transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-amber-900">বাড়ির কাজ</span>
            <svg className="w-8 h-8" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <circle cx="18" cy="18" r="16" fill="#FFEDD5" />
              <path d="M13 23L22 14L25 17L16 26H13V23Z" fill="#EA580C" />
            </svg>
          </div>
          <div className="text-lg font-black text-amber-950">
            {toBengaliNumber(homeworkPeriods.length)}টি হোমওয়ার্ক
          </div>
          <div className="text-xs text-amber-800 font-medium">
            সাপ্তাহিক অগ্রগতি {toBengaliNumber(childWeeklyProgress.completionPercentage)}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('fees')}
          className="rounded-3xl bg-[#FFF1F2] hover:bg-[#ffe4e6] border border-rose-200/80 p-4 space-y-2 text-left cursor-pointer transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-rose-900">টিউশন ফি</span>
            <svg className="w-8 h-8" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <circle cx="18" cy="18" r="16" fill="#FFE4E6" />
              <rect x="10" y="13" width="16" height="11" rx="2.5" fill="#E11D48" />
              <rect x="10" y="16" width="16" height="2.5" fill="#FDA4AF" />
            </svg>
          </div>
          <div className="text-lg font-black text-rose-950">
            {unpaidInvoice ? `${dueAmountFormatted} বকেয়া` : 'পরিশোধিত ✓'}
          </div>
          <div className="text-xs text-rose-700 font-bold">
            {unpaidInvoice ? 'বিকাশ পেমেন্ট করুন →' : 'রসিদ ডাউনলোড →'}
          </div>
        </button>
      </div>

      {/* Bottom Routine + Diary & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-amber-200/70 p-5 space-y-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">🌈 আজকের শ্রেণি রুটিন ({getDayNameBn(todayDay)})</h3>
            <button
              type="button"
              onClick={onOpenWeeklyModal}
              className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-full cursor-pointer"
            >
              সাপ্তাহিক রুটিন
            </button>
          </div>

          {childTodayPeriods.length === 0 ? (
            <div className="p-5 rounded-2xl bg-amber-50/60 border border-dashed border-amber-200 text-center text-xs text-amber-900 font-bold">
              {isFriday ? '🕌 আজ শুক্রবার সাপ্তাহিক ছুটি!' : 'আজকের ক্লাস রুটিন এখনো যুক্ত হয়নি।'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {childTodayPeriods.map((period) => {
                const status = getPeriodLiveStatus(period);
                const isLive = status === 'ongoing';
                return (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => onSelectPeriod(period)}
                    className={`p-3.5 rounded-2xl border text-left cursor-pointer transition ${
                      period.isBreak
                        ? 'bg-[#FFFBEB] border-amber-300'
                        : isLive
                        ? 'bg-[#ECFDF5] border-2 border-emerald-400'
                        : 'bg-[#F8FAFC] hover:bg-[#EEF2FF]/60 border-slate-200'
                    }`}
                  >
                    <div className={`font-bold text-[11px] ${isLive ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {period.startTime} · {isLive ? 'চলমান ●' : status === 'completed' ? '✓ শেষ' : 'আসন্ন'}
                    </div>
                    <div className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
                      {period.isBreak ? '🍎 টিফিন ও খেলা' : period.subject}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-[#FDF2F8] to-[#FFF7ED] border border-pink-200/80 p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <span className="text-xs font-black text-pink-800">🎨 আজকের ডায়েরি ও টিফিন</span>
            <h4 className="text-sm font-black text-slate-900">
              {latestDiary ? latestDiary.titleBn : 'দৈনিক শ্রেণি কার্যক্রম'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
              {latestDiary?.snackDetail
                ? `টিফিনে ${latestDiary.snackDetail.itemBn} সম্পূর্ণ খেয়েছে ✓`
                : latestDiary?.descriptionBn || 'শ্রেণিকক্ষের ছবি ও শিক্ষকের মন্তব্য দেখুন।'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('diary')}
              className="flex-1 py-2.5 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-black cursor-pointer"
            >
              ডায়েরি →
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('pickup')}
              className="flex-1 py-2.5 rounded-2xl bg-white hover:bg-pink-50 border border-pink-200 text-pink-900 text-xs font-black cursor-pointer"
            >
              গেট-পাস
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
