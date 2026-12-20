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
  Users,
  Camera,
} from 'lucide-react';
import {
  StudentPortalThemeId,
  getStoredStudentPortalTheme,
  STUDENT_PORTAL_THEME_CHANGE_EVENT,
} from '../../utils/studentPortalTheme';
import { StudentPortalThemeViews } from './StudentPortalThemeViews';

interface ParentPortalDashboardProps {
  account: PortalAccount;
  students: Student[];
  activityPosts: ActivityPost[];
  assessments: Record<string, SkillAssessment>;
  invoices: FeeInvoice[];
  pickupLogs: PickupEvent[];
  attendanceRecords?: AttendanceRecord[];
  onNavigateTab: (tab: string) => void;
  onSendUrgentPickupAlert: (
    student: Student,
    guardianNameBn: string,
    relationBn: string,
    noteBn?: string
  ) => void;
  onUpdateStudent?: (student: Student) => void;
}

export const ParentPortalDashboard: React.FC<ParentPortalDashboardProps> = ({
  account,
  students = [],
  activityPosts = [],
  assessments = {},
  invoices = [],
  pickupLogs = [],
  attendanceRecords = [],
  onNavigateTab,
  onSendUrgentPickupAlert,
  onUpdateStudent,
}) => {
  const [selectedChildId, setSelectedChildId] = useState<string>(() => account.studentId || 'std-1');

  // Fallback dummy student object so that myChild is guaranteed to never be undefined
  const defaultFallbackStudent: Student = React.useMemo(() => ({
    id: account.studentId || 'std-1',
    rollNo: '০১',
    nameBn: account.nameBn || 'শিক্ষার্থী',
    nameEn: account.nameEn || 'Student',
    className: (account.assignedClass || 'Play') as SchoolClass,
    section: 'ক (গোলাপ)',
    shift: 'morning',
    fatherNameBn: account.nameBn || 'অভিভাবক',
    emergencyPhone: account.phone || '01914057511',
    authorizedPickups: [{
      id: 'pickup-default',
      nameBn: account.nameBn || 'অভিভাবক',
      relationshipBn: 'অভিভাবক',
      phone: account.phone || '01914057511',
      isPrimary: true,
      canPickup: true,
    }],
    currentStatus: 'in_class',
  }), [account]);

  // Find all children associated with this parent
  const parentChildren = React.useMemo(() => {
    const cleanPhone = normalizeIdentifier(account.phone || '');
    const validStudents = Array.isArray(students) ? students.filter(Boolean) : [];
    const matched = validStudents.filter(
      (s) =>
        s &&
        (s.id === account.studentId ||
        (cleanPhone && cleanPhone.length > 5 && normalizeIdentifier(s.emergencyPhone).includes(cleanPhone)) ||
        (account.nameBn && s.fatherNameBn && account.nameBn.includes(s.fatherNameBn)) ||
        (account.nameBn && s.nameBn && account.nameBn.includes(s.nameBn)))
    );
    if (matched.length > 0) return matched;
    const directMatch = validStudents.find((s) => s.id === (account.studentId || 'std-1')) || validStudents[0];
    return [directMatch || defaultFallbackStudent];
  }, [students, account, defaultFallbackStudent]);

  const myChild: Student = React.useMemo(() => {
    return (
      parentChildren.find((s) => s && s.id === selectedChildId) ||
      (Array.isArray(students) ? students.find((s) => s && s.id === selectedChildId) : undefined) ||
      (Array.isArray(students) ? students.find((s) => s && s.id === (account.studentId || 'std-1')) : undefined) ||
      parentChildren[0] ||
      defaultFallbackStudent
    );
  }, [students, parentChildren, selectedChildId, account.studentId, defaultFallbackStudent]);

  const childAssessment = assessments && myChild?.id ? assessments[myChild.id] : undefined;
  const childClassTeacher = React.useMemo(() => {
    const staff = getStoredStaffMembers();
    const validStaff = Array.isArray(staff) ? staff.filter(Boolean) : [];
    const found = validStaff.find(
      (t) => t.assignedClass && myChild?.className && isSameSchoolClass(t.assignedClass, myChild.className)
    );
    if (found) return found;
    if (validStaff.length > 0) return validStaff[0];
    return {
      id: 'tch-default',
      nameBn: 'শ্রেণি শিক্ষক',
      nameEn: 'Class Teacher',
      designationBn: 'সহকারী শিক্ষক',
      departmentBn: 'প্রাথমিক শাখা',
      phone: '01914057511',
      email: 'teacher@anandapathshala.edu.bd',
      photoUrl: '/assets/fb/logo.jpg',
      assignedClass: myChild?.className || 'Play',
    };
  }, [myChild?.className]);
  const [feeConfigSyncVer, setFeeConfigSyncVer] = useState<number>(0);
  const [biometricSyncTimestamp, setBiometricSyncTimestamp] = useState<number>(() => Date.now());
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);
  const [syncDoneFlash, setSyncDoneFlash] = useState<boolean>(false);

  // Live Attendance calculation strictly from Real Biometric Machine Punches (No Mock Data)
  const childAttendanceStats = React.useMemo(() => {
    // 1. First look for real physical biometric machine punches
    const bioLogs = getBiometricLogs();
    const myBioPunches = bioLogs.filter(
      (l) =>
        l &&
        l.personType === 'student' &&
        (l.personId === myChild.id ||
          (myChild.rollNo && (normalizeIdentifier(l.rollNo || '') === normalizeIdentifier(myChild.rollNo) || normalizeIdentifier(l.enrollId || '') === normalizeIdentifier(myChild.rollNo))) ||
          (myChild.biometricEnrollId && normalizeIdentifier(l.enrollId || '') === normalizeIdentifier(myChild.biometricEnrollId)) ||
          (l.nameBn && myChild.nameBn && l.nameBn.trim() === myChild.nameBn.trim()))
    );

    // Filter punches strictly for TODAY (never matches old "আজ, ১৯ নভেম্বর, ২০২৬" records)
    const todayPunches = myBioPunches.filter((l) => isTimestampOrDateToday(l.timestamp, l.dateStr));
    todayPunches.sort((a, b) => a.timestamp - b.timestamp);

    const todayEntry = todayPunches.find((p) => p.punchType === 'entry') || (todayPunches.length > 0 ? todayPunches[0] : null);
    const todayExit = todayPunches.slice().reverse().find((p) => p.punchType === 'exit');

    // 2. Look in gate pickupLogs strictly for TODAY's release / departure time
    const myPickup = (pickupLogs || []).find((p) => {
      if (!p) return false;
      const matchesChild =
        p.studentId === myChild.id ||
        (myChild.nameBn && p.studentNameBn && p.studentNameBn.trim() === myChild.nameBn.trim());
      if (!matchesChild) return false;
      const idTs = p.id?.startsWith('pke-') ? Number(p.id.slice(4)) : NaN;
      if (!isNaN(idTs) && idTs > 1700000000000) {
        return isTimestampOrDateToday(idTs);
      }
      return Boolean(p.timestamp?.startsWith('আজ') && myChild.currentStatus === 'picked_up');
    });
    const pickupTimeStr = myPickup?.timestamp ? myPickup.timestamp.replace(/^আজ[, ]*/, '').trim() : null;

    // 3. Look in attendanceRecords strictly for TODAY
    const myRecords = (attendanceRecords || []).filter(
      (r) => r.studentId === myChild.id || (myChild.rollNo && normalizeIdentifier(r.rollNo) === normalizeIdentifier(myChild.rollNo))
    );
    const todayRec = myRecords.find((r) => isTimestampOrDateToday(r.entryTimestamp, r.dateStr));

    // Real check-in time strictly from today's biometric machine punch or today's synced record:
    const realCheckInTime =
      todayEntry?.punchTimeStr ||
      (todayRec?.biometricSynced && todayRec.checkInTime ? todayRec.checkInTime : null) ||
      null;

    // Real school exit / departure time strictly from today's device exit punch, gate pickup, or today's synced record:
    const realCheckOutTime =
      todayExit?.punchTimeStr ||
      pickupTimeStr ||
      (todayRec?.biometricSynced && todayRec.checkOutTime ? todayRec.checkOutTime : null) ||
      null;

    const present = myRecords.filter((r) => r.status === 'present' || r.status === 'late').length;
    const totalDays = myRecords.length > 0 ? myRecords.length : 24;
    const rate = myRecords.length > 0 ? Math.round((present / myRecords.length) * 100) : 100;

    return {
      presentRate: rate,
      presentDays: present > 0 ? present : 24,
      totalDays,
      recentCheckIn: realCheckInTime,
      checkOutTime: realCheckOutTime,
      isBiometricSynced: Boolean(todayEntry || (todayRec?.biometricSynced && realCheckInTime)),
      punchDate: todayEntry?.dateStr || todayRec?.dateStr,
      hasPunchedToday: Boolean(realCheckInTime),
    };
  }, [attendanceRecords, pickupLogs, myChild.id, myChild.rollNo, myChild.biometricEnrollId, myChild.nameBn, feeConfigSyncVer]);

  useEffect(() => {
    const onFeeCfgSync = () => setFeeConfigSyncVer((v) => v + 1);
    const onInvSync = () => setFeeConfigSyncVer((v) => v + 1);
    const onStdSync = () => setFeeConfigSyncVer((v) => v + 1);
    const onBioSync = (e?: Event) => {
      const ts = (e as CustomEvent | undefined)?.detail?.timestamp;
      if (typeof ts === 'number' && !Number.isNaN(ts)) {
        setBiometricSyncTimestamp(ts);
      }
      setFeeConfigSyncVer((v) => v + 1);
    };
    window.addEventListener(STUDENT_FEE_CONFIG_EVENT, onFeeCfgSync);
    window.addEventListener('ananda-school-fee-master-updated', onFeeCfgSync);
    window.addEventListener('ananda-invoices-updated', onInvSync);
    window.addEventListener('ananda-students-updated', onStdSync);
    window.addEventListener('ananda_biometric_synced', onBioSync);
    window.addEventListener('ananda-attendance-updated', onBioSync);
    window.addEventListener('ananda_biometric_device_updated', onBioSync);
    window.addEventListener('ananda-biometric-logs-updated', onBioSync);
    window.addEventListener('storage', onBioSync);
    return () => {
      window.removeEventListener(STUDENT_FEE_CONFIG_EVENT, onFeeCfgSync);
      window.removeEventListener('ananda-school-fee-master-updated', onFeeCfgSync);
      window.removeEventListener('ananda-invoices-updated', onInvSync);
      window.removeEventListener('ananda-students-updated', onStdSync);
      window.removeEventListener('ananda_biometric_synced', onBioSync);
      window.removeEventListener('ananda-attendance-updated', onBioSync);
      window.removeEventListener('ananda_biometric_device_updated', onBioSync);
      window.removeEventListener('ananda-biometric-logs-updated', onBioSync);
      window.removeEventListener('storage', onBioSync);
    };
  }, []);

  const allChildInvoices = React.useMemo(
    () => getStudentCompleteInvoicesList(myChild, invoices),
    [myChild, invoices, feeConfigSyncVer]
  );
  const childInvoices = invoices.filter((inv) => inv.studentId === myChild.id);
  const allUnpaidChildInvoices = React.useMemo(() => {
    const map = new Map<string, FeeInvoice>();
    [...childInvoices, ...allChildInvoices].forEach((inv) => {
      if (inv.status !== 'paid' && !map.has(inv.id)) {
        map.set(inv.id, inv);
      }
    });
    return Array.from(map.values());
  }, [childInvoices, allChildInvoices]);
  const unpaidInvoice = allUnpaidChildInvoices[0];
  const totalUnpaidAmount = allUnpaidChildInvoices.reduce(
    (sum, inv) => sum + (inv.netAmount || 0),
    0
  );
  const childDiaryPosts = activityPosts.filter(
    (p) => isSameSchoolClass(p.className, myChild.className)
  );

  const [parentPickupNote, setParentPickupNote] = useState('');
  const [pickupSentBanner, setPickupSentBanner] = useState(false);
  const [pickupSenderType, setPickupSenderType] = useState<'guardian' | 'driver'>('guardian');
  const [driverNameBn, setDriverNameBn] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverPhotoDataUrl, setDriverPhotoDataUrl] = useState<string | null>(null);
  const [urgentAlertSuccess, setUrgentAlertSuccess] = useState<string | null>(null);

  // Student Portal UI Theme State & Live Sync
  const [portalTheme, setPortalTheme] = useState<StudentPortalThemeId>(() =>
    getStoredStudentPortalTheme()
  );

  useEffect(() => {
    const handlePortalThemeSync = (e: Event) => {
      const next = (e as CustomEvent)?.detail?.theme || getStoredStudentPortalTheme();
      setPortalTheme(next);
    };
    window.addEventListener(STUDENT_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
    window.addEventListener('storage', handlePortalThemeSync);
    return () => {
      window.removeEventListener(STUDENT_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
      window.removeEventListener('storage', handlePortalThemeSync);
    };
  }, []);

  // Child's Class Routine State & Live Sync
  const childClass = (myChild.className || 'Nursery') as SchoolClass;
  const [allRoutines, setAllRoutines] = useState<ClassRoutinePeriod[]>(() => getClassRoutines());
  const [showChildWeeklyModal, setShowChildWeeklyModal] = useState<boolean>(false);
  const [selectedChildDayTab, setSelectedChildDayTab] = useState<DayOfWeek>(() => getTodayDayOfWeek());
  const [childWeeklyProgress, setChildWeeklyProgress] = useState<WeeklyClassProgressRecord>(() =>
    getClassWeeklyProgress(childClass, 'nov-2026-w1')
  );

  useEffect(() => {
    setChildWeeklyProgress(getClassWeeklyProgress(childClass, 'nov-2026-w1'));
  }, [childClass, allRoutines]);

  useEffect(() => {
    const handleRoutineSync = () => {
      setAllRoutines(getClassRoutines());
      setChildWeeklyProgress(getClassWeeklyProgress(childClass, 'nov-2026-w1'));
    };
    const handleWeeklyProgressSync = () => {
      setChildWeeklyProgress(getClassWeeklyProgress(childClass, 'nov-2026-w1'));
    };
    window.addEventListener(ROUTINE_UPDATE_EVENT, handleRoutineSync);
    window.addEventListener(WEEKLY_PROGRESS_UPDATE_EVENT, handleWeeklyProgressSync);
    window.addEventListener('storage', handleRoutineSync);
    return () => {
      window.removeEventListener(ROUTINE_UPDATE_EVENT, handleRoutineSync);
      window.removeEventListener(WEEKLY_PROGRESS_UPDATE_EVENT, handleWeeklyProgressSync);
      window.removeEventListener('storage', handleRoutineSync);
    };
  }, [childClass]);

  // Periodic auto-sync for Parent Portal (runs immediately on mount and every 60 seconds)
  useEffect(() => {
    const triggerSync = () => {
      setFeeConfigSyncVer((v) => v + 1);
      setAllRoutines(getClassRoutines());
      setChildWeeklyProgress(getClassWeeklyProgress(childClass, 'nov-2026-w1'));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ananda_trigger_biometric_sync', { detail: { timestamp: Date.now() } }));
      }
    };
    triggerSync();
    const timer = setInterval(triggerSync, 60 * 1000);
    return () => clearInterval(timer);
  }, [childClass]);

  const todayDay = getTodayDayOfWeek();
  const isFriday = isFridayToday();
  const childTargetSection = myChild.section?.includes('খ') || myChild.section?.includes('শাপলা') ? 'shapla' : 'golap';
  const childTodayPeriods = React.useMemo(() => {
    const matched = getPeriodsForClass(allRoutines, childClass, todayDay, undefined, childTargetSection);
    return matched.length > 0 ? matched : getPeriodsForClass(allRoutines, childClass, todayDay);
  }, [allRoutines, childClass, todayDay, childTargetSection]);

  // School timing calculation based on class routine and shift
  const schoolTimeInfo = React.useMemo(() => {
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    // 1. Check if today is Friday (Weekend)
    if (isFriday || todayDay === 'friday') {
      return {
        isWeekend: true,
        isBeforeSchool: false,
        isSchoolRunning: false,
        isSchoolEnded: true,
        schoolStartStr: '',
        schoolEndStr: '',
      };
    }

    // 2. Parse start and end times
    let startMins = 8 * 60; // 08:00 AM
    let endMins = myChild.shift === 'day' ? 14 * 60 : 11 * 60 + 15; // 11:15 AM (Morning) or 02:00 PM (Day)
    let startStr = 'সকাল ০৮:০০';
    let endStr = myChild.shift === 'day' ? 'দুপুর ০২:০০' : 'সকাল ১১:১৫';

    const parseTimeToMins = (t?: string) => {
      if (!t) return null;
      const clean = t.trim().toUpperCase();
      const isPM = clean.includes('PM');
      const isAM = clean.includes('AM');
      const parts = clean.replace(/AM|PM/g, '').trim().split(':');
      if (parts.length >= 2) {
        let h = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        if (isNaN(h) || isNaN(m)) return null;
        if (isPM && h < 12) h += 12;
        if (isAM && h === 12) h = 0;
        return h * 60 + m;
      }
      return null;
    };

    if (childTodayPeriods && childTodayPeriods.length > 0) {
      const sorted = [...childTodayPeriods].sort((a, b) => a.periodNo - b.periodNo);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];

      const pStart = parseTimeToMins(first.startTime);
      const pEnd = parseTimeToMins(last.endTime);

      if (pStart !== null) {
        startMins = pStart;
        startStr = first.startTime;
      }
      if (pEnd !== null) {
        endMins = pEnd;
        endStr = last.endTime;
      }
    }

    // Gate opens 15 mins before first period
    const gateOpenMins = startMins - 15;
    // Dismissal ends 15 mins after last period
    const dismissalEndMins = endMins + 15;

    const isBeforeSchool = currentMins < gateOpenMins;
    const isSchoolRunning = currentMins >= gateOpenMins && currentMins <= dismissalEndMins;
    const isSchoolEnded = currentMins > dismissalEndMins;

    return {
      isWeekend: false,
      isBeforeSchool,
      isSchoolRunning,
      isSchoolEnded,
      schoolStartStr: startStr,
      schoolEndStr: endStr,
    };
  }, [childTodayPeriods, isFriday, todayDay, myChild.shift, feeConfigSyncVer]);

  // Live dynamic status strictly following school routine and attendance punch rules
  const liveChildStatusInfo = React.useMemo(() => {
    const hasPunchedToday = Boolean(childAttendanceStats.recentCheckIn);
    const isPickedUp = myChild.currentStatus === 'picked_up';

    // 1. Weekend (Friday)
    if (schoolTimeInfo.isWeekend) {
      return {
        text: '🕌 আজ সাপ্তাহিক ছুটি (শুক্রবার)',
        dotColor: 'bg-slate-400',
        biometricBadge: 'আজ স্কুল বন্ধ',
      };
    }

    // 2. School Hours Ended (ক্লাস রুটিন অনুযায়ী স্কুল টাইম শেষের পরে)
    if (schoolTimeInfo.isSchoolEnded) {
      if (hasPunchedToday) {
        if (isPickedUp || childAttendanceStats.checkOutTime) {
          return {
            text: `✓ নিরাপদে স্কুল ত্যাগ করেছে ${childAttendanceStats.checkOutTime ? `(প্রস্থান: ${childAttendanceStats.checkOutTime})` : '· ছুটি সম্পন্ন'}`,
            dotColor: 'bg-teal-400',
            biometricBadge: `চেক-ইন ${childAttendanceStats.recentCheckIn}`,
          };
        }
        return {
          text: '🏠 আজকের ক্লাস শেষ · স্কুল ছুটি হয়ে গেছে',
          dotColor: 'bg-indigo-400',
          biometricBadge: `চেক-ইন ${childAttendanceStats.recentCheckIn}`,
        };
      } else {
        // ওইদিন কোনো পাঞ্চ দেওয়া হয়নি / ক্লাসে আসেনি
        return {
          text: '❌ আজ স্কুলে আসেনি (অনুপস্থিত ছিল)',
          dotColor: 'bg-rose-400',
          biometricBadge: 'পাঞ্চ করা হয়নি',
        };
      }
    }

    // 3. Early morning before school starts
    if (schoolTimeInfo.isBeforeSchool) {
      return {
        text: `⏰ স্কুল শুরুর অপেক্ষা (ক্লাস শুরু: ${schoolTimeInfo.schoolStartStr})`,
        dotColor: 'bg-amber-400',
        biometricBadge: 'আজকের পাঞ্চ অপেক্ষমাণ',
      };
    }

    // 4. During School Running Hours
    if (isPickedUp) {
      return {
        text: `✓ নিরাপদে স্কুল ত্যাগ করেছে ${childAttendanceStats.checkOutTime ? `(প্রস্থান: ${childAttendanceStats.checkOutTime})` : '(Picked Up)'}`,
        dotColor: 'bg-teal-400',
        biometricBadge: childAttendanceStats.recentCheckIn ? `চেক-ইন ${childAttendanceStats.recentCheckIn}` : 'প্রস্থান সম্পন্ন',
      };
    }

    if (myChild.currentStatus === 'absent') {
      return {
        text: '⚠️ আজ ক্লাসে অনুপস্থিত',
        dotColor: 'bg-rose-400 animate-pulse',
        biometricBadge: 'অনুপস্থিত',
      };
    }

    if (hasPunchedToday) {
      return {
        text: `✓ স্কুলে উপস্থিত (বায়োমেট্রিক পাঞ্চ: ${childAttendanceStats.recentCheckIn})`,
        dotColor: 'bg-emerald-400 animate-ping',
        biometricBadge: `চেক-ইন ${childAttendanceStats.recentCheckIn}`,
      };
    }

    // During school hours, but has not punched yet
    return {
      text: '⚠️ আজ এখনও স্কুলে আসেনি (পাঞ্চ অপেক্ষমাণ)',
      dotColor: 'bg-amber-400 animate-pulse',
      biometricBadge: 'আজকের পাঞ্চ অপেক্ষমাণ',
    };
  }, [schoolTimeInfo, childAttendanceStats, myChild.currentStatus]);

  const childWeeklyPeriodsForSelectedDay = React.useMemo(() => {
    const matched = getPeriodsForClass(allRoutines, childClass, selectedChildDayTab, undefined, childTargetSection);
    return matched.length > 0 ? matched : getPeriodsForClass(allRoutines, childClass, selectedChildDayTab);
  }, [allRoutines, childClass, selectedChildDayTab, childTargetSection]);

  const daysUntilDue = unpaidInvoice ? getDaysUntilDueDate(unpaidInvoice.dueDate) : null;
  const isFeeDueSoon =
    unpaidInvoice !== undefined && daysUntilDue !== null && daysUntilDue <= 3;

  // Collapsible dropdown states for compact summary points
  const [isWeeklyProgressOpen, setIsWeeklyProgressOpen] = useState(false);
  const [isLivePeriodOpen, setIsLivePeriodOpen] = useState(false);
  const [isHomeworkSummaryOpen, setIsHomeworkSummaryOpen] = useState(false);

  // Selected period state for detailed view popup
  const [selectedPeriodForDetail, setSelectedPeriodForDetail] = useState<ClassRoutinePeriod | null>(null);

  // Dedicated Guardian / Parent Name resolution (Ensure student's own name is never shown as guardian)
  const childGuardianName = React.useMemo(() => {
    // 1. If account name is an authentic parent/guardian name (not the student's own name)
    const isAccountChildSelf =
      account.nameBn &&
      myChild.nameBn &&
      (account.nameBn.trim().toLowerCase() === myChild.nameBn.trim().toLowerCase() ||
        (myChild.nameEn && account.nameBn.toLowerCase().includes(myChild.nameEn.toLowerCase())));

    if (
      !isAccountChildSelf &&
      account.nameBn &&
      !account.nameBn.includes('Student') &&
      !account.nameBn.includes('শিক্ষার্থী')
    ) {
      return account.nameBn.trim();
    }

    // 2. Father's name from student record
    if (myChild.fatherNameBn && myChild.fatherNameBn.trim()) {
      return myChild.fatherNameBn.trim();
    }

    // 3. Guardian's name from student record
    if (myChild.guardianNameBn && myChild.guardianNameBn.trim()) {
      return myChild.guardianNameBn.trim();
    }

    // 4. Primary authorized pickup person
    const primaryPickup =
      myChild.authorizedPickups?.find((p) => p.isPrimary) ||
      myChild.authorizedPickups?.[0];
    if (primaryPickup?.nameBn && primaryPickup.nameBn.trim()) {
      return primaryPickup.nameBn.trim();
    }

    // 5. Mother's name
    if (myChild.motherNameBn && myChild.motherNameBn.trim()) {
      return myChild.motherNameBn.trim();
    }

    return 'অভিভাবক';
  }, [account.nameBn, myChild]);

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  const handleDriverPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('অনুগ্রহ করে শুধুমাত্র ছবি (JPG, PNG, WEBP) নির্বাচন করুন।');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDriverPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleParentArrivedAtGate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pickupSenderType === 'driver' && !driverNameBn.trim()) {
      alert('অনুগ্রহ করে ড্রাইভার বা প্রতিনিধির নাম লিখুন।');
      return;
    }

    const guardianName =
      pickupSenderType === 'driver'
        ? `${driverNameBn.trim()}${driverPhone.trim() ? ` (${driverPhone.trim()})` : ''}`
        : childGuardianName;
    const relation =
      pickupSenderType === 'driver'
        ? 'ড্রাইভার / প্রতিনিধি'
        : 'অভিভাবক (পোর্টাল থেকে)';

    const photoFlag = pickupSenderType === 'driver' && driverPhotoDataUrl ? ' [ছবিসহ ভেরিফাইড]' : '';
    const baseNote =
      parentPickupNote.trim() ||
      `আমি স্কুলের মেইন গেটে পৌঁছেছি, অনুগ্রহ করে ${myChild.nameBn}-কে পাঠানোর ব্যবস্থা করুন।`;
    const fullNote = `${baseNote}${photoFlag}`.trim();

    if (pickupSenderType === 'driver') {
      try {
        const existing = JSON.parse(localStorage.getItem('ap_urgent_driver_pickup_requests') || '[]');
        existing.unshift({
          id: `drv-${Date.now()}`,
          studentId: myChild.id,
          studentNameBn: myChild.nameBn,
          driverNameBn: driverNameBn.trim(),
          driverPhone: driverPhone.trim(),
          photoUrl: driverPhotoDataUrl,
          noteBn: parentPickupNote.trim(),
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem('ap_urgent_driver_pickup_requests', JSON.stringify(existing.slice(0, 20)));
      } catch {
        // ignore storage quota errors
      }
    }

    onSendUrgentPickupAlert(myChild, guardianName, relation, fullNote);
    setUrgentAlertSuccess(
      pickupSenderType === 'driver'
        ? `ড্রাইভার / প্রতিনিধি (${driverNameBn.trim()})-এর${driverPhotoDataUrl ? ' ছবিসহ' : ''} জরুরি পিকআপ অ্যালার্ট শ্রেণি শিক্ষক ও গেট সিকিউরিটির কাছে পাঠানো হয়েছে!`
        : 'আপনার জরুরি পিকআপ অ্যালার্ট শ্রেণি শিক্ষক ও গেট সিকিউরিটির কাছে পাঠানো হয়েছে!'
    );
    setParentPickupNote('');
    setPickupSentBanner(true);
    if (pickupSenderType === 'driver') {
      setDriverNameBn('');
      setDriverPhone('');
      setDriverPhotoDataUrl(null);
    }
    setTimeout(() => setUrgentAlertSuccess(null), 6000);
  };

  const handleManualSync = () => {
    setIsManualSyncing(true);
    setSyncDoneFlash(false);
    setFeeConfigSyncVer((v) => v + 1);
    setAllRoutines(getClassRoutines());
    setChildWeeklyProgress(getClassWeeklyProgress(childClass, 'nov-2026-w1'));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ananda_trigger_biometric_sync', { detail: { timestamp: Date.now() } })
      );
    }
    setTimeout(() => {
      setIsManualSyncing(false);
      setSyncDoneFlash(true);
      setTimeout(() => setSyncDoneFlash(false), 3000);
    }, 900);
  };

  return (
    <div className="space-y-6">
      {/* Sibling Child Selector (যদি এই অভিভাবকের একাধিক সন্তান আনন্দ পাঠশালায় ভর্তি থাকে) */}
      {parentChildren.length > 1 && (
        <div className="bg-white p-3.5 rounded-2xl border border-amber-300 shadow-2xs flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-600" />
              <span>সন্তান নির্বাচন করুন:</span>
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {parentChildren.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => setSelectedChildId(child.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    child.id === myChild.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{child.nameBn}</span>
                  <span className="text-[10px] opacity-80 font-mono">({getSchoolClassNameBn(child.className)})</span>
                </button>
              ))}
            </div>
          </div>
          <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            বর্তমানে সক্রিয়: {myChild.nameBn}
          </span>
        </div>
      )}

      {/* Render Selected Modern Portal Theme OR Classic Layout */}
      {portalTheme !== 'classic' ? (
        <StudentPortalThemeViews
          theme={portalTheme}
          myChild={myChild}
          childGuardianName={childGuardianName}
          childClass={childClass}
          childClassTeacher={childClassTeacher}
          childAttendanceStats={childAttendanceStats}
          liveChildStatusInfo={liveChildStatusInfo}
          schoolTimeInfo={schoolTimeInfo}
          unpaidInvoice={unpaidInvoice}
          allUnpaidChildInvoices={allUnpaidChildInvoices}
          totalUnpaidAmount={totalUnpaidAmount}
          daysUntilDue={daysUntilDue}
          childTodayPeriods={childTodayPeriods}
          todayDay={todayDay}
          isFriday={isFriday}
          childWeeklyProgress={childWeeklyProgress}
          childDiaryPosts={childDiaryPosts}
          childAssessment={childAssessment}
          isManualSyncing={isManualSyncing}
          syncDoneFlash={syncDoneFlash}
          onManualSync={handleManualSync}
          parentPickupNote={parentPickupNote}
          setParentPickupNote={setParentPickupNote}
          pickupSentBanner={pickupSentBanner}
          setPickupSentBanner={setPickupSentBanner}
          onParentArrivedAtGate={handleParentArrivedAtGate}
          onNavigateTab={onNavigateTab}
          onOpenWeeklyModal={() => setShowChildWeeklyModal(true)}
          onSelectPeriod={(period) => setSelectedPeriodForDetail(period)}
        />
      ) : (
        <>
      {/* Dedicated Parent & Child Family Banner (Warm Amber-Rose-Emerald Theme) - Placed at the very top */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950 text-white p-5 sm:p-7 shadow-lg border border-emerald-800/60">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Child & School Information */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <div className="relative shrink-0 self-start sm:self-center">
              <img
                src={myChild.photoUrl || '/assets/fb/photo-3.jpg'}
                alt={myChild.nameBn}
                referrerPolicy="no-referrer"
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-amber-300 bg-white p-0.5 shadow-md"
              />
              <span
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 ${
                  myChild.currentStatus === 'in_class'
                    ? 'bg-emerald-500'
                    : myChild.currentStatus === 'picked_up'
                    ? 'bg-teal-500'
                    : 'bg-rose-500'
                }`}
                title={
                  myChild.currentStatus === 'in_class'
                    ? 'শ্রেণিকক্ষে উপস্থিত'
                    : myChild.currentStatus === 'picked_up'
                    ? 'ছুটিপ্রাপ্ত'
                    : 'অনুপস্থিত'
                }
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white truncate">
                {myChild.nameBn} {myChild.nameEn ? `(${myChild.nameEn})` : ''}
              </h2>

              <p className="text-sm sm:text-base text-slate-200 font-medium flex flex-wrap items-center gap-2">
                <span>
                  শ্রেণি: <strong className="text-amber-300 font-bold">{getSchoolClassNameBn(myChild.className)}</strong> ({myChild.section})
                </span>
                <span>·</span>
                <span>রোল: <strong>{myChild.rollNo}</strong></span>
                <span>·</span>
                <span>ব্লাড গ্রুপ: <strong>{myChild.bloodGroup}</strong></span>
                <span>·</span>
                <span>অভিভাবক: <strong>{childGuardianName}</strong></span>
              </p>
            </div>
          </div>

          {/* Right Side: Live Status & Compact Side Notification for Fee Due */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 min-w-[280px]">
            {/* Live Status Card */}
            <div className="bg-black/35 backdrop-blur-md p-4 rounded-2xl border border-white/15 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-amber-200 font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${liveChildStatusInfo.dotColor}`} />
                  <span>আজকের লাইভ স্ট্যাটাস</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsManualSyncing(true);
                    setSyncDoneFlash(false);
                    setFeeConfigSyncVer((v) => v + 1);
                    setAllRoutines(getClassRoutines());
                    setChildWeeklyProgress(getClassWeeklyProgress(childClass, 'nov-2026-w1'));
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(new CustomEvent('ananda_trigger_biometric_sync', { detail: { timestamp: Date.now() } }));
                    }
                    setTimeout(() => {
                      setIsManualSyncing(false);
                      setSyncDoneFlash(true);
                      setTimeout(() => setSyncDoneFlash(false), 3000);
                    }, 900);
                  }}
                  disabled={isManualSyncing}
                  title="বায়োমেট্রিক মেশিন ও ক্লাউড থেকে এখনই রিফ্রেশ ও সিঙ্ক করুন"
                  className="text-xs text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-full border border-white/15 flex items-center gap-1.5 cursor-pointer transition active:scale-95 disabled:opacity-70"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isManualSyncing ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
                  <span>{isManualSyncing ? 'সিঙ্ক হচ্ছে...' : syncDoneFlash ? 'সিঙ্ক সম্পন্ন ✓' : 'অটো সিঙ্ক'}</span>
                  <RefreshCw className={`w-3 h-3 text-amber-200 ${isManualSyncing ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-black text-white">
                  {liveChildStatusInfo.text}
                </span>
              </div>

              {/* Synced Attendance Date & Biometric Check-In / School Exit Timing Grid */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-200/95">
                    <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>
                      তারিখ:{' '}
                      {childAttendanceStats.punchDate ||
                        new Date(biometricSyncTimestamp).toLocaleDateString('bn-BD', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                  <div className="bg-white/5 rounded-xl px-3 py-2 border border-white/10">
                    <div className="text-xs text-slate-300 font-medium">স্কুলে প্রবেশের সময়:</div>
                    <div className="font-bold text-amber-200 text-sm sm:text-base flex items-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span>{childAttendanceStats.recentCheckIn || 'পাঞ্চ অপেক্ষমাণ'}</span>
                    </div>
                  </div>

                  <div className="bg-white/5 rounded-xl px-3 py-2 border border-white/10">
                    <div className="text-xs text-slate-300 font-medium">স্কুল ত্যাগের সময়:</div>
                    <div className="font-bold text-emerald-200 text-sm sm:text-base flex items-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
                      <span>{childAttendanceStats.checkOutTime || (schoolTimeInfo.isSchoolEnded ? 'ছুটি সম্পন্ন' : 'ক্লাস চলছে')}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-300 pt-0.5 space-y-0.5">
                <div>শ্রেণি শিক্ষিকা: {childClassTeacher.nameBn}</div>
                <div>জরুরি হেল্পলাইন: {childClassTeacher.phone}</div>
              </div>
            </div>

            {/* Compact Side Notification for Unpaid Fee (একপাশে ছোট্ট নোটিফিকেশন আকারে) */}
            {unpaidInvoice && (
              <div className="bg-rose-950/40 backdrop-blur-md border border-rose-400/40 p-3 rounded-2xl flex items-center justify-between gap-2.5 text-white shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/30 border border-rose-400/50 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-amber-200 uppercase tracking-wide flex items-center gap-1.5 flex-wrap">
                      <span>ফি নোটিফিকেশন</span>
                      {allUnpaidChildInvoices.length > 1 && (
                        <span className="text-[9px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-full">
                          {toBengaliNumber(allUnpaidChildInvoices.length)}টি বিল
                        </span>
                      )}
                      {allUnpaidChildInvoices.some((i) => i.invoiceType === 'exam') && (
                        <span className="text-[9px] bg-purple-500/80 text-white font-bold px-1.5 py-0.2 rounded-full">
                          পরীক্ষা ফি
                        </span>
                      )}
                      {allUnpaidChildInvoices.some((i) => i.invoiceType === 'workbook') && (
                        <span className="text-[9px] bg-indigo-500/80 text-white font-bold px-1.5 py-0.2 rounded-full">
                          ওয়ার্কবুক
                        </span>
                      )}
                      {daysUntilDue !== null && daysUntilDue <= 3 && (
                        <span className="text-[9px] bg-rose-600 text-white font-bold px-1.5 py-0.2 rounded-full">
                          জরুরি
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-black truncate text-rose-200">
                      {allUnpaidChildInvoices.length > 1
                        ? `মোট বকেয়া: ৳${totalUnpaidAmount.toLocaleString('bn-BD')}`
                        : `${unpaidInvoice.monthBn}-এর বকেয়া: ৳${unpaidInvoice.netAmount.toLocaleString('bn-BD')}`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab('fees')}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shrink-0 shadow-xs flex items-center gap-1 cursor-pointer transition active:scale-95"
                  title="বিকাশ দিয়ে ফি পরিশোধ করুন"
                >
                  <span>পরিশোধ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Direct Parent-Teacher Chat and Exam Result cards removed from home overview as requested */}

      {/* Instant Teacher FCM Alert for Gate Arrival (Same as Security Tab #urgent-pickup-box) */}
      <div
        id="urgent-pickup-box"
        className="bg-white rounded-2xl border border-rose-200 p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-100 pb-3">
          <div>
            <h4 className="text-sm font-bold text-rose-900 flex items-center gap-2">
              <BellRing className="w-4 h-4 text-rose-600" />
              <span>🚨 আপনি কি গেটে পৌঁছেছেন? শ্রেণি-শিক্ষককে দ্রুত অ্যালার্ট পাঠান</span>
            </h4>
            <p className="text-xs text-rose-700 mt-0.5">
              স্কুলের গেটে পৌঁছালে শ্রেণি-শিক্ষককে তাৎক্ষণিক পুশ নোটিফিকেশন পাঠান যেন সন্তানকে দ্রুত প্রস্তুত করে গেটে পাঠানো হয়।
            </p>
          </div>
          <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 shrink-0 self-start border border-rose-200">
            FCM Instant Alert
          </span>
        </div>

        <div className="flex items-center gap-2 pt-1 flex-wrap">
          <button
            type="button"
            onClick={() => setPickupSenderType('guardian')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              pickupSenderType === 'guardian'
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-rose-50/50 text-rose-800 border-rose-200 hover:bg-rose-100'
            }`}
          >
            অভিভাবক নিজে
          </button>
          <button
            type="button"
            onClick={() => setPickupSenderType('driver')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              pickupSenderType === 'driver'
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-rose-50/50 text-rose-800 border-rose-200 hover:bg-rose-100'
            }`}
          >
            🚗 ড্রাইভার / প্রতিনিধি পাঠাচ্ছেন (ছবিসহ)
          </button>
        </div>

        {pickupSenderType === 'driver' && (
          <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={driverNameBn}
                onChange={(e) => setDriverNameBn(e.target.value)}
                placeholder="ড্রাইভার / প্রতিনিধির নাম *"
                className="px-3 py-2 text-xs bg-white border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-slate-800"
              />
              <input
                type="text"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="মোবাইল নম্বর (যেমন: ০১৭XX-XXXXXX)"
                className="px-3 py-2 text-xs bg-white border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-slate-800 font-mono"
              />
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-rose-300 text-rose-800 text-xs font-bold cursor-pointer hover:bg-rose-100/60 transition">
                <Camera className="w-4 h-4 text-rose-600" />
                <span>{driverPhotoDataUrl ? 'ছবি পরিবর্তন করুন' : 'ড্রাইভারের ছবি আপলোড করুন'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={handleDriverPhotoChange}
                  className="hidden"
                />
              </label>
              <label
                className={`${
                  isMobileDevice ? 'inline-flex' : 'inline-flex md:hidden'
                } items-center gap-2 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shadow-xs transition`}
              >
                <Camera className="w-4 h-4" />
                <span>ক্যামেরা চালু করুন</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleDriverPhotoChange}
                  className="hidden"
                />
              </label>
              {driverPhotoDataUrl && (
                <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-emerald-200">
                  <img
                    src={driverPhotoDataUrl}
                    alt="ড্রাইভারের ছবি"
                    className="w-8 h-8 rounded-lg object-cover border border-emerald-300"
                  />
                  <span className="text-[11px] font-bold text-emerald-700">ছবি সংযুক্ত ✓</span>
                  <button
                    type="button"
                    onClick={() => setDriverPhotoDataUrl(null)}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="ছবি সরান"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <form
          onSubmit={handleParentArrivedAtGate}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1"
        >
          <input
            type="text"
            value={parentPickupNote}
            onChange={(e) => setParentPickupNote(e.target.value)}
            placeholder="যেমন: জরুরি কাজে নির্ধারিত সময়ের আগে গেট ১-এ এসেছি..."
            className="flex-1 px-3.5 py-2.5 text-xs bg-rose-50/40 border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-slate-800 placeholder-slate-400"
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-98 cursor-pointer"
          >
            <BellRing className="w-4 h-4" />
            <span>শিক্ষক ও গেট সিকিউরিটিকে জরুরি অ্যালার্ট পাঠান</span>
          </button>
        </form>

        {urgentAlertSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{urgentAlertSuccess}</span>
          </div>
        )}
      </div>

      {/* ========================================================
          ১ নম্বর সেকশন: ⏰ বর্তমান ক্লাস (হাইলাইটেড কার্ড)
      ======================================================== */}
      {(() => {
        const ongoing = childTodayPeriods.find((p) => getPeriodLiveStatus(p) === 'ongoing' && !p.isBreak);
        const ongoingBreak = childTodayPeriods.find((p) => getPeriodLiveStatus(p) === 'ongoing' && p.isBreak);
        const upcoming = childTodayPeriods.find((p) => getPeriodLiveStatus(p) === 'upcoming' && !p.isBreak);
        const allCompleted = childTodayPeriods.length > 0 && childTodayPeriods.every((p) => getPeriodLiveStatus(p) === 'completed');
        const ongoingIdx = ongoing ? childTodayPeriods.findIndex((p) => p.id === ongoing.id) : -1;
        const nextPeriod = ongoingIdx !== -1 && ongoingIdx + 1 < childTodayPeriods.length ? childTodayPeriods[ongoingIdx + 1] : upcoming;

        return (
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 rounded-3xl border-2 border-indigo-400/50 p-5 sm:p-6 shadow-lg text-white space-y-4 relative overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-700/50 pb-3.5">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-300" />
                    <span>বর্তমান ক্লাস</span>
                  </h3>
                  {ongoing ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500 text-white flex items-center gap-1.5 animate-pulse shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-white" />
                      <span>🟢 চলমান: {ongoing.subject}</span>
                    </span>
                  ) : ongoingBreak ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-950 flex items-center gap-1.5 shadow-xs">
                      <Coffee className="w-3.5 h-3.5 text-slate-950" />
                      <span>টিফিন বিরতি চলছে</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-700/80 text-slate-200 border border-slate-600">
                      বর্তমানে কোনো ক্লাস নেই
                    </span>
                  )}
                </div>
                <p className="text-xs text-indigo-200 mt-0.5">
                  রিয়েল-টাইম ক্লাস ট্র্যাকার — শ্রেণিকক্ষে বর্তমানে চলমান ক্লাসের তাৎক্ষণিক তথ্য
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-xs text-indigo-200 font-bold">
                  {getDayNameBn(todayDay)} · {getSchoolClassNameBn(childClass)} শ্রেণি ({myChild.section})
                </span>
              </div>
            </div>

            {/* Highlighting Card Body */}
            {isFriday ? (
              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-amber-200 text-xs flex items-center gap-3">
                <span className="text-2xl">🕌</span>
                <div>
                  <p className="font-bold text-white">আজ শুক্রবার — আনন্দ পাঠশালার সাপ্তাহিক ছুটি</p>
                  <p className="text-[11px] text-indigo-200 mt-0.5">
                    আগামী শনিবার সকাল ০৯:০০টা থেকে নিয়মিত ক্লাস যথারীতি শুরু হবে। নিচে সম্পূর্ণ রুটিন দেখতে পারেন।
                  </p>
                </div>
              </div>
            ) : ongoing ? (
              <div className="space-y-3">
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-emerald-400/40">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-lg bg-black/25 text-white text-[11px] font-black uppercase tracking-wider">
                        পিরিয়ড #{ongoing.periodNo} · চলমান
                      </span>
                      <span className="text-xs text-emerald-100 font-medium">
                        সময়: <strong>{ongoing.startTime} - {ongoing.endTime}</strong>
                      </span>
                    </div>

                    <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      {ongoing.subject}
                    </h4>

                    <div className="flex items-center gap-4 text-xs sm:text-sm text-emerald-100 flex-wrap">
                      <span className="flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-emerald-200" />
                        <span>শিক্ষক: <strong className="text-white">{ongoing.teacherNameBn}</strong></span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-emerald-200" />
                        <span>কক্ষ: <strong className="text-white">{ongoing.room}</strong></span>
                      </span>
                    </div>

                    {(ongoing.topicBn || ongoing.topic) && (
                      <p className="text-xs text-emerald-50 bg-black/20 p-2.5 rounded-xl border border-white/10">
                        📖 <strong>আজকের ক্লাসের পাঠ:</strong> {ongoing.topicBn || ongoing.topic}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPeriodForDetail(ongoing)}
                      className="px-4 py-2.5 rounded-xl bg-white text-emerald-950 font-black text-xs hover:bg-emerald-50 shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <BookOpen className="w-4 h-4 text-emerald-800" />
                      <span>পাঠ পরিকল্পনা ও বাড়ির কাজ</span>
                    </button>
                  </div>
                </div>

                {nextPeriod && (
                  <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-xs text-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md">
                        পরবর্তী ক্লাস
                      </span>
                      <span className="font-bold text-white">
                        {nextPeriod.isBreak ? '☕ টিফিন বিরতি' : nextPeriod.subject}
                      </span>
                      <span className="text-indigo-200">
                        ({nextPeriod.startTime} - {nextPeriod.endTime})
                      </span>
                      {!nextPeriod.isBreak && (
                        <span className="text-indigo-200 hidden md:inline">
                          · শিক্ষক: {nextPeriod.teacherNameBn} · রুম: {nextPeriod.room}
                        </span>
                      )}
                    </div>
                    {!nextPeriod.isBreak && (
                      <button
                        type="button"
                        onClick={() => setSelectedPeriodForDetail(nextPeriod)}
                        className="text-amber-300 hover:text-white underline text-[11px] font-bold self-start sm:self-auto cursor-pointer"
                      >
                        বিস্তারিত প্রস্তুতি দেখুন →
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : ongoingBreak ? (
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-amber-300/40">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🍎</span>
                    <h4 className="text-lg font-black text-white">
                      এখন টিফিন ও নাস্তা বিরতি চলছে
                    </h4>
                    <span className="text-xs bg-black/20 px-2 py-0.5 rounded-md font-bold">
                      {ongoingBreak.startTime} - {ongoingBreak.endTime}
                    </span>
                  </div>
                  <p className="text-xs text-amber-100">
                    শিশুদের হাত ধোয়া, পুষ্টিকর খাবার গ্রহণ ও বন্ধুসুলভ মুক্ত খেলাধুলার সময়।
                  </p>
                </div>
                {upcoming && (
                  <div className="bg-black/25 px-3 py-2 rounded-xl text-xs space-y-0.5">
                    <span className="text-[10px] text-amber-200 font-bold block">বিরতির পরের ক্লাস:</span>
                    <span className="font-black text-white">{upcoming.subject} ({upcoming.startTime})</span>
                  </div>
                )}
              </div>
            ) : upcoming ? (
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-800 to-blue-800 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-indigo-400/30">
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider">
                      পরবর্তী আসন্ন ক্লাস · পিরিয়ড #{upcoming.periodNo}
                    </span>
                    <span className="text-xs text-indigo-200 font-medium">
                      শুরু হবে: <strong>{upcoming.startTime}</strong> (সময়সীমা: {upcoming.startTime} - {upcoming.endTime})
                    </span>
                  </div>

                  <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {upcoming.subject}
                  </h4>

                  <div className="flex items-center gap-4 text-xs sm:text-sm text-indigo-100 flex-wrap">
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-indigo-300" />
                      <span>শিক্ষক: <strong className="text-white">{upcoming.teacherNameBn}</strong></span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-indigo-300" />
                      <span>কক্ষ: <strong className="text-white">{upcoming.room}</strong></span>
                    </span>
                  </div>

                  {(upcoming.topicBn || upcoming.topic) && (
                    <p className="text-xs text-indigo-100 bg-black/25 p-2.5 rounded-xl border border-white/10">
                      📖 <strong>নির্ধারিত পাঠ:</strong> {upcoming.topicBn || upcoming.topic}
                    </p>
                  )}
                </div>

                <div className="shrink-0 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPeriodForDetail(upcoming)}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>পাঠ পরিকল্পনা ও বিস্তারিত</span>
                  </button>
                </div>
              </div>
            ) : allCompleted ? (
              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-xs text-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-white">
                      ✓ আজকের সকল নির্ধারিত ক্লাস ও কার্যক্রম সফলভাবে সম্পন্ন হয়েছে
                    </h4>
                    <p className="text-[11px] text-indigo-200 mt-0.5">
                      আজকের ক্লাসের সারসংক্ষেপ ও বাড়ির কাজ দেখার জন্য নিচের সেকশনে চোখ রাখুন।
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChildWeeklyModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition cursor-pointer self-start sm:self-auto"
                >
                  আগামীকালের রুটিন দেখুন →
                </button>
              </div>
            ) : null}

            {/* পাশাপাশি আজকের দৈনিক ক্লাস রুটিনসমূহ */}
            <div className="pt-4 border-t border-indigo-700/50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-amber-300" />
                    <span>📋 আজকের দৈনিক ক্লাস রুটিন</span>
                  </span>
                  <span className="text-[10px] bg-white/15 text-indigo-200 px-2 py-0.5 rounded-full font-bold">
                    মোট {childTodayPeriods.length}টি
                  </span>
                </div>
                <span className="text-[11px] text-amber-200 font-bold hidden sm:inline">
                  👆 যেকোনো পিরিয়ডে ক্লিক করে বিস্তারিত দেখুন
                </span>
              </div>

              {childTodayPeriods.length === 0 ? (
                <div className="p-6 text-center bg-white/10 rounded-2xl border border-white/15 text-indigo-200 space-y-2">
                  <Calendar className="w-8 h-8 text-indigo-300 mx-auto" />
                  <p className="text-xs font-bold text-white">
                    আজ {getDayNameBn(todayDay)} {getSchoolClassNameBn(childClass)} শ্রেণির কোনো ক্লাস তালিকা পাওয়া যায়নি।
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowChildWeeklyModal(true)}
                    className="mt-2 px-3.5 py-1.5 bg-amber-400 text-slate-950 rounded-xl text-xs font-black hover:bg-amber-300 cursor-pointer"
                  >
                    সাপ্তাহিক রুটিন দেখুন
                  </button>
                </div>
              ) : (
                /* Compact Grid without forced horizontal scroll */
                <div
                  className={`grid gap-2 sm:gap-2.5 pt-1 ${
                    childTodayPeriods.length <= 4
                      ? 'grid-cols-2 sm:grid-cols-4'
                      : childTodayPeriods.length === 5
                      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                  }`}
                >
                  {childTodayPeriods.map((period) => {
                    const liveStatus = getPeriodLiveStatus(period);
                    const isOngoing = liveStatus === 'ongoing';
                    const isUpcoming = liveStatus === 'upcoming';

                    return (
                      <button
                        key={period.id}
                        type="button"
                        onClick={() => setSelectedPeriodForDetail(period)}
                        className={`p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 group hover:scale-[1.02] shadow-sm ${
                          period.isBreak
                            ? 'bg-amber-100 text-slate-900 border-amber-300 hover:bg-amber-200'
                            : isOngoing
                            ? 'bg-emerald-50 text-slate-900 border-emerald-400 ring-2 ring-emerald-400'
                            : isUpcoming
                            ? 'bg-white text-slate-900 border-slate-200 hover:border-amber-400'
                            : 'bg-slate-100 text-slate-700 border-slate-300 opacity-90 hover:opacity-100'
                        }`}
                      >
                        {/* Top: Period No & Status Badge */}
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                              period.isBreak
                                ? 'bg-amber-200 text-amber-950'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            {period.isBreak ? '☕ বিরতি' : `পিরিয়ড ${period.periodNo}`}
                          </span>

                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              period.isBreak
                                ? 'bg-amber-300 text-amber-950'
                                : isOngoing
                                ? 'bg-emerald-600 text-white animate-pulse'
                                : isUpcoming
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {period.isBreak ? 'টিফিন ব্রেক' : isOngoing ? '🟢 লাইভ' : isUpcoming ? 'আসন্ন' : '✓ শেষ'}
                          </span>
                        </div>

                        {/* Middle: Subject, Room & Teacher */}
                        <div className="space-y-1 w-full min-w-0">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-indigo-800 transition-colors truncate">
                            {period.subject}
                          </h4>

                          {!period.isBreak ? (
                            <div className="space-y-0.5 text-xs">
                              <p className="text-slate-700 font-semibold text-[11px] flex items-center gap-1 truncate">
                                <UserCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span className="truncate">{period.teacherNameBn}</span>
                              </p>
                              <p className="text-slate-500 text-[10.5px] flex items-center gap-1 truncate">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{period.room}</span>
                              </p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-amber-900 font-medium truncate">
                              টিফিন ও নাস্তা বিরতি
                            </p>
                          )}
                        </div>

                        {/* Bottom: Time (কোনো আলাদা বিস্তারিত বক্স ছাড়া) */}
                        <div className="pt-1.5 border-t border-slate-200/70 w-full flex items-center justify-between text-[11px]">
                          <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            <span>{period.startTime} - {period.endTime}</span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================
          ২ নম্বর সেকশন: 📅 অদ্বিত রায়ের সাপ্তাহিক পাঠ অগ্রগতি ও বাড়ির কাজ
      ======================================================== */}
      <div className="bg-white rounded-3xl border-2 border-emerald-300 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                📅 {myChild.nameBn}-এর সাপ্তাহিক অগ্রগতি ও বাড়ির কাজ
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                {getDayNameBn(todayDay)}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              শ্রেণি: <strong>{getSchoolClassNameBn(childClass)}</strong> ({myChild.section}) · রোল: {myChild.rollNo} · হোমটাস্ক ও মূল্যায়ন ট্র্যাকার
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowChildWeeklyModal(true)}
              className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>সাপ্তাহিক রুটিন ও প্রিন্ট</span>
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
                আজ আনন্দ পাঠশালার সাপ্তাহিক ছুটি। সন্তানের আগামী শনিবারের ক্লাস রুটিন দেখতে উপরের &apos;সাপ্তাহিক রুটিন&apos; বাটনে ক্লিক করুন।
              </p>
            </div>
          </div>
        )}

        {/* ========================================================
            কমপ্যাক্ট ড্রপডাউন পয়েন্টস: সাপ্তাহিক অগ্রগতি ও নির্ধারিত বাড়ির কাজ
        ======================================================== */}
        <div className="space-y-2.5">
          {/* Point 1: 📊 সাপ্তাহিক অগ্রগতির সারসংক্ষেপ */}
          <div className="rounded-2xl border border-emerald-200 overflow-hidden bg-white shadow-2xs transition-all">
            <button
              type="button"
              onClick={() => setIsWeeklyProgressOpen(!isWeeklyProgressOpen)}
              className="w-full p-3.5 sm:p-4 bg-emerald-50/70 hover:bg-emerald-100/70 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-slate-900">
                      📊 সাপ্তাহিক পাঠ ও অগ্রগতি সারসংক্ষেপ ({childWeeklyProgress.weekLabelBn})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        childWeeklyProgress.status === 'completed'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {childWeeklyProgress.status === 'completed'
                        ? '✓ সম্পন্ন (Completed)'
                        : `চলমান (${childWeeklyProgress.completionPercentage}%)`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    ক্লিক করে শিক্ষকের মূল্যায়ন নোট ও বাসার অনুশীলন গাইড বিস্তারিত দেখুন
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-emerald-800 font-bold hidden sm:inline">
                  {isWeeklyProgressOpen ? 'সংক্ষিপ্ত করুন' : 'বিস্তারিত দেখুন'}
                </span>
                <div className="w-7 h-7 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-800">
                  {isWeeklyProgressOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </div>
            </button>

            {isWeeklyProgressOpen && (
              <div className="p-4 border-t border-emerald-100 space-y-3 bg-white animate-in fade-in duration-200 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>অগ্রগতি ট্র্যাকার:</span>
                  <span>মূল্যায়ন: {childWeeklyProgress.updatedByBn} ({childWeeklyProgress.updatedAtBn})</span>
                </div>

                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      childWeeklyProgress.status === 'completed' ? 'bg-emerald-600' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.max(10, childWeeklyProgress.completionPercentage)}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <strong className="text-slate-900 block text-[11px] font-black mb-1">
                      📝 শিক্ষকের সাপ্তাহিক মূল্যায়ন নোট:
                    </strong>
                    <p className="text-slate-700 leading-relaxed">
                      {childWeeklyProgress.teacherSummaryNoteBn}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200">
                    <strong className="text-amber-950 block text-[11px] font-black mb-1">
                      🏠 অভিভাবকের জন্য সাপ্তাহিক বাসার অনুশীলন গাইড:
                    </strong>
                    <p className="text-amber-900 leading-relaxed">
                      {childWeeklyProgress.parentActionNoteBn}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Point 2: 📚 আজকের নির্ধারিত বাড়ির কাজসমূহ */}
          {(() => {
            const homeworkPeriods = childTodayPeriods.filter(
              (p) => !p.isBreak && (p.homeworkAssignmentBn || p.homeworkOrActivityBn)
            );

            return (
              <div className="rounded-2xl border border-amber-200 overflow-hidden bg-white shadow-2xs transition-all">
                <button
                  type="button"
                  onClick={() => setIsHomeworkSummaryOpen(!isHomeworkSummaryOpen)}
                  className="w-full p-3.5 sm:p-4 bg-amber-50/70 hover:bg-amber-100/70 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0">
                      <ClipboardList className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-slate-900">
                          📚 আজকের নির্ধারিত বাড়ির কাজসমূহ
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950">
                          {homeworkPeriods.length > 0 ? `${homeworkPeriods.length}টি বিষয়` : 'কোনো বাড়ির কাজ নেই'}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900 truncate mt-0.5">
                        {homeworkPeriods.length > 0
                          ? `ক্লিক করে জমা দেওয়ার তারিখ ও বাড়ির কাজের নির্দেশনা ড্রপডাউনে দেখুন`
                          : 'আজকের ক্লাসে কোনো বাড়ির কাজ দেওয়া হয়নি'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-amber-950 font-bold hidden sm:inline">
                      {isHomeworkSummaryOpen ? 'সংক্ষিপ্ত করুন' : 'বিস্তারিত দেখুন'}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-white border border-amber-300 flex items-center justify-center text-amber-900">
                      {isHomeworkSummaryOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </button>

                {isHomeworkSummaryOpen && (
                  <div className="p-4 border-t border-amber-200 bg-white animate-in fade-in duration-200 space-y-3">
                    {homeworkPeriods.length === 0 ? (
                      <p className="text-xs text-slate-500">আজ কোনো বাড়ির কাজ নির্ধারিত নেই।</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {homeworkPeriods.map((hw) => {
                          const childHwRecord = getStudentHomeworkRecordForDate(
                            myChild.id,
                            undefined,
                            hw.subjectBn || hw.subject
                          );
                          return (
                            <div
                              key={`hw-${hw.id}`}
                              className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-black text-slate-900">
                                  {hw.subjectBn || hw.subject} ({hw.periodLabelBn})
                                </span>
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-200 text-amber-950">
                                  জমা: {hw.homeworkDueDateBn || 'পরবর্তী ক্লাসে জমা'}
                                </span>
                              </div>
                              <p className="text-slate-800 font-medium leading-relaxed bg-white p-2.5 rounded-lg border border-amber-200">
                                {hw.homeworkAssignmentBn || hw.homeworkOrActivityBn}
                              </p>

                              {/* Live Classroom Homework Checklist Submission Status */}
                              {childHwRecord && (
                                <div
                                  className={`p-2 rounded-lg border text-[11px] flex items-center justify-between gap-1.5 ${
                                    childHwRecord.status === 'submitted'
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                      : childHwRecord.status === 'pending'
                                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                                        : 'bg-slate-50 border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 font-bold">
                                    {childHwRecord.status === 'submitted' ? (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span>
                                          খাতা জমা দিয়েছে{' '}
                                          {childHwRecord.ratingStars && childHwRecord.ratingStars > 0
                                            ? `(${toBengaliNumber(childHwRecord.ratingStars)}★)`
                                            : ''}
                                        </span>
                                      </>
                                    ) : childHwRecord.status === 'pending' ? (
                                      <>
                                        <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                        <span>খাতা এখনো ক্লাসে জমা পড়েনি</span>
                                      </>
                                    ) : (
                                      <span>🏖️ ছুটি</span>
                                    )}
                                  </div>
                                  {childHwRecord.teacherRemarkBn && (
                                    <span className="font-medium text-slate-700 italic truncate max-w-[180px]">
                                      "{childHwRecord.teacherRemarkBn}"
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-amber-100">
                                <span className="font-bold text-amber-900">
                                  {getHomeworkSubmissionTypeLabelBn(hw.homeworkSubmissionType)}
                                </span>
                                <span>শিক্ষক: {hw.teacherNameBn}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
        </>
      )}

      {/* Selected Period Full Details Modal (ক্লিক করলে বিস্তারিত দেখা যাবে) */}
      {selectedPeriodForDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedPeriodForDetail(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border-2 border-emerald-300 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white p-5 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full inline-block">
                    {selectedPeriodForDetail.isBreak ? 'টিফিন বিরতি' : `পিরিয়ড #${selectedPeriodForDetail.periodNo}`}
                  </span>
                  <h3 className="text-base sm:text-lg font-black mt-1 truncate">
                    {selectedPeriodForDetail.subject}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPeriodForDetail(null)}
                className="p-1 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer shrink-0"
                title="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              {/* Quick Metadata Grid: Room, Teacher, Time */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">সময়সূচি</span>
                  <strong className="text-xs text-slate-900 font-mono">
                    {selectedPeriodForDetail.startTime} - {selectedPeriodForDetail.endTime}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">কক্ষ নম্বর</span>
                  <strong className="text-xs text-emerald-800 font-bold">
                    {selectedPeriodForDetail.room}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">দায়িত্বপ্রাপ্ত শিক্ষক</span>
                  <strong className="text-xs text-slate-900 font-bold truncate block">
                    {selectedPeriodForDetail.teacherNameBn}
                  </strong>
                </div>
              </div>

              {/* Lesson Topic */}
              {(selectedPeriodForDetail.topicBn || selectedPeriodForDetail.topic) && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-1">
                  <span className="text-[11px] font-black text-indigo-950 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-700" />
                    <span>📖 আজকের পাঠের বিষয়বস্তু ও টপিকস:</span>
                  </span>
                  <p className="text-slate-800 font-medium leading-relaxed">
                    {selectedPeriodForDetail.topicBn || selectedPeriodForDetail.topic}
                  </p>
                </div>
              )}

              {/* Daily Lesson Plan */}
              {selectedPeriodForDetail.lessonPlanSummaryBn && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-emerald-950 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-emerald-700" />
                      <span>📝 শিক্ষকের দৈনিক পাঠ্য পরিকল্পনা:</span>
                    </span>
                    {selectedPeriodForDetail.lessonPlanUpdatedAtBn && (
                      <span className="text-[10px] text-emerald-700 font-medium">
                        {selectedPeriodForDetail.lessonPlanUpdatedAtBn}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-800 leading-relaxed font-medium">
                    {selectedPeriodForDetail.lessonPlanSummaryBn}
                  </p>
                  {selectedPeriodForDetail.learningObjectivesBn && (
                    <div className="pt-1.5 border-t border-emerald-200/60 text-[11px] text-emerald-900">
                      <strong>🎯 শিখনফল:</strong> {selectedPeriodForDetail.learningObjectivesBn}
                    </div>
                  )}
                </div>
              )}

              {/* Homework / Activity */}
              {(selectedPeriodForDetail.homeworkAssignmentBn || selectedPeriodForDetail.homeworkOrActivityBn) ? (
                <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-black text-amber-950 flex items-center gap-1.5 text-xs">
                      <ClipboardList className="w-4 h-4 text-amber-700" />
                      <span>📚 নির্ধারিত বাড়ির কাজ (Homework):</span>
                    </span>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950">
                      জমা: {selectedPeriodForDetail.homeworkDueDateBn || 'পরবর্তী ক্লাসে জমা'}
                    </span>
                  </div>
                  <p className="text-slate-900 font-bold leading-relaxed bg-white p-3 rounded-xl border border-amber-200 text-xs">
                    {selectedPeriodForDetail.homeworkAssignmentBn || selectedPeriodForDetail.homeworkOrActivityBn}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-amber-950 font-semibold pt-1">
                    <span>
                      ধরণ: {getHomeworkSubmissionTypeLabelBn(selectedPeriodForDetail.homeworkSubmissionType)}
                    </span>
                    <span>শিক্ষক: {selectedPeriodForDetail.teacherNameBn}</span>
                  </div>
                </div>
              ) : (
                !selectedPeriodForDetail.isBreak && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center text-[11px] text-slate-500">
                    এই পিরিয়ডে আলাদা কোনো বাড়ির কাজ দেওয়া হয়নি।
                  </div>
                )
              )}

              {selectedPeriodForDetail.isBreak && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center text-xs text-amber-900 font-medium">
                  স্বাস্থ্যকর নাস্তা গ্রহণ, হাত ধোয়া ও সোনামণিদের মুক্ত খেলাধুলার বিরতি।
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedPeriodForDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Child's Weekly Class Routine Modal for Parents */}
      {showChildWeeklyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200 overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-800 via-teal-700 to-amber-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-amber-300">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    {myChild.nameBn}-এর সাপ্তাহিক ক্লাস রুটিন
                  </h3>
                  <p className="text-xs text-emerald-100">
                    শ্রেণি: {getSchoolClassNameBn(childClass)} ({myChild.section}) · আনন্দ পাঠশালা, কুষ্টিয়া
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowChildWeeklyModal(false)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Day Switcher Tabs */}
            <div className="p-3 sm:px-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1.5">
                {DAYS_OF_WEEK_CONFIG.map((d) => {
                  const dayCount = getPeriodsForClass(allRoutines, childClass, d.id).length;
                  const isActive = selectedChildDayTab === d.id;
                  const isCultural = d.id === 'tuesday';
                  const isWeekend = !d.isSchoolDay;

                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedChildDayTab(d.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? isCultural
                            ? 'bg-rose-600 text-white shadow-xs'
                            : isWeekend
                            ? 'bg-slate-700 text-white shadow-xs'
                            : 'bg-emerald-700 text-white shadow-xs'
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
                        {dayCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const csv = exportClassRoutineToCsv(allRoutines, childClass);
                    downloadClassRoutineCsv(csv, `${childClass}_routine.csv`);
                  }}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="CSV এক্সপোর্ট করুন"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>প্রিন্ট</span>
                </button>
              </div>
            </div>

            {/* Modal Body / Periods for Selected Day */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-3">
              {/* Cultural Day Banner for Parents */}
              {selectedChildDayTab === 'tuesday' && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-950 font-bold">
                  <span className="text-xl">🎨</span>
                  <div>
                    <span>মঙ্গলবার: আনন্দ পাঠশালা কালচারাল ডে (Cultural Day)</span>
                    <span className="block text-[11px] font-normal text-slate-600">
                      আপনার সন্তানের সৃজনশীল মেধা বিকাশ, চারু-কারুকলা, সমবেত সঙ্গীত ও আনন্দময় কার্যক্রমের দিন।
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-600 pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-900">
                  {getDayNameBn(selectedChildDayTab)}-এর সময়সূচি
                </span>
                <span>মোট পিরিয়ড: {childWeeklyPeriodsForSelectedDay.length} টি</span>
              </div>

              {selectedChildDayTab === 'friday' || selectedChildDayTab === 'saturday' ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 space-y-2">
                  <span className="text-2xl">🏖️</span>
                  <p className="text-xs font-bold text-slate-800">
                    {getDayNameBn(selectedChildDayTab)} আনন্দ পাঠশালার সাপ্তাহিক ছুটি — স্কুল বন্ধ।
                  </p>
                  <p className="text-[11px] text-slate-500">
                    রবিবার থেকে বৃহস্পতিবার ৫ দিন নিয়মিত ক্লাস অনুষ্ঠিত হয়।
                  </p>
                </div>
              ) : childWeeklyPeriodsForSelectedDay.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500">
                  <p className="text-xs font-bold text-slate-700">
                    {getDayNameBn(selectedChildDayTab)} কোনো ক্লাস নির্ধারিত নেই।
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {childWeeklyPeriodsForSelectedDay.map((p) => (
                    <div
                      key={p.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        p.isBreak
                          ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                            p.isBreak
                              ? 'bg-amber-200 text-amber-900'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {p.isBreak ? '☕' : p.periodNo}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                              {p.subject}
                            </h4>
                            {p.isBreak ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                                বিরতি
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold text-emerald-700">
                                ({p.teacherNameBn})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            রুম: {p.roomBn || p.room} {(p.topicBn || p.topic) && `· পাঠ: ${p.topicBn || p.topic}`}
                          </p>
                          {!p.isBreak && p.lessonPlanSummaryBn && (
                            <div className="mt-2 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1.5 text-[11px]">
                              <p className="text-slate-700 leading-relaxed">
                                <strong className="text-emerald-950">📝 পাঠ পরিকল্পনা:</strong>{' '}
                                {p.lessonPlanSummaryBn}
                              </p>
                              {(p.homeworkAssignmentBn || p.homeworkOrActivityBn) && (
                                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-amber-950 font-bold">
                                    📚 <strong>বাড়ির কাজ (Homework):</strong>{' '}
                                    {p.homeworkAssignmentBn || p.homeworkOrActivityBn}
                                  </p>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/80 text-amber-950">
                                    জমা: {p.homeworkDueDateBn || 'পরবর্তী ক্লাসে জমা'}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {!p.isBreak && p.resources && p.resources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 text-[10px] mt-1.5">
                              <span className="font-bold text-slate-500">🏫 ক্লাসরুম রিসোর্স:</span>
                              {p.resources.map((resId) => {
                                const res = getResourceById(resId);
                                return (
                                  <span
                                    key={resId}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold"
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
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono font-bold text-slate-700 shrink-0 self-end sm:self-center">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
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
                আনন্দ পাঠশালা স্মার্ট প্যারেন্ট পোর্টাল · কুষ্টিয়া
              </span>
              <button
                type="button"
                onClick={() => setShowChildWeeklyModal(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer transition-colors"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-Card Summary for Parent: Today's Diary & Tiffin, Holistic Skill Card, and bKash Fee (Classic Theme) */}
      {portalTheme === 'classic' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Today's Classroom Diary & Tiffin */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                আজকের ক্লাস ডায়েরি ও টিফিন
              </span>
              <Smile className="w-4 h-4 text-amber-500" />
            </div>
            {childDiaryPosts[0] && (
              <>
                {childDiaryPosts[0].activityType === 'homework_task' && childDiaryPosts[0].homeworkTask && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span>📚</span>
                      <span>বাড়ির কাজ: <strong>{childDiaryPosts[0].homeworkTask.subjectBn}</strong></span>
                    </span>
                    <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full">
                      জমা: {childDiaryPosts[0].homeworkTask.dueDateBn}
                    </span>
                  </div>
                )}
                {childDiaryPosts[0].photoUrl && (
                  <img
                    src={childDiaryPosts[0].photoUrl}
                    alt={childDiaryPosts[0].titleBn}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  />
                )}
                <h4 className="text-sm font-bold text-slate-900">
                  {childDiaryPosts[0].titleBn}
                </h4>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {childDiaryPosts[0].descriptionBn}
                </p>
                {childDiaryPosts[0].snackDetail && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                    🍎 <strong>আজকের টিফিন:</strong> {childDiaryPosts[0].snackDetail.itemBn} (সম্পূর্ণ খেয়েছে ✓)
                  </div>
                )}
              </>
            )}
          </div>
          <button
            onClick={() => onNavigateTab('diary')}
            className="w-full py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
          >
            <span>ডায়েরির সব ছবি দেখুন ও কমেন্ট করুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 2: Child's Skill & Growth Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                হোলিস্টিক স্কিল প্রগ্রেস কার্ড
              </span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
              <span className="text-xs font-black text-amber-950 block">
                {childAssessment?.overallBadgeBn || '🌟 নক্ষত্র প্রতিভা (Star Explorer)'}
              </span>
              <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                {childAssessment?.teacherRemarksBn}
              </p>
            </div>
            {childAssessment && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block">উচ্চতা (Height)</span>
                  <span className="font-bold text-slate-900">
                    {childAssessment.growth.heightCm} সে.মি.
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block">ওজন (Weight)</span>
                  <span className="font-bold text-slate-900">
                    {childAssessment.growth.weightKg} কেজি
                  </span>
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => onNavigateTab('skills')}
            className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
          >
            <span>পূর্ণাঙ্গ রিপোর্ট কার্ড দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 3: Authorized Pickup Whitelist & Digital Gate Pass */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                নিরাপদ পিক-আপ ও গেট-পাস
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                <span>স্মার্ট স্কুল সিকিউরিটি</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold">সক্রিয়</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                নির্ধারিত ও ভেরিফাইড অভিভাবক ব্যতীত অন্য কাউকে শিক্ষার্থী হস্তান্তর করা হয় না।
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-bold text-slate-700 block">
                অনুমোদিত পিক-আপ অভিভাবক ({toBengaliNumber((myChild.authorizedPickups || []).length)} জন):
              </span>
              {(myChild.authorizedPickups || []).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/70"
                >
                  <span className="font-semibold text-slate-800">
                    {p.avatarIcon} {p.nameBn} ({p.relationBn || (p as any).relationshipBn || 'অভিভাবক'})
                  </span>
                  <span className="text-[10px] text-emerald-700 font-bold">ভেরিফাইড ✓</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('pickup')}
            className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs active:scale-98"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ডিজিটাল গেট-পাস দেখুন</span>
          </button>
        </div>
      </div>
      )}
    </div>
  );
};

