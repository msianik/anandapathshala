import { BiometricPunchLog, PickupEvent, Student } from '../types/school';
import { normalizeIdentifier, toBengaliNumber } from './schoolLogic';

export const MONTHLY_GATE_ARCHIVE_STORAGE_KEY = 'ananda_monthly_gate_archive_v1';
export const MONTHLY_GATE_ARCHIVE_EVENT = 'ananda-monthly-gate-archive-updated';

/**
 * Compact day entry stored in Firestore & localStorage per month/student/day
 * Keeps document size minimal so full yearly history fits well within Firestore's 1MB limit.
 */
export interface CompactGateDayEntry {
  /** Entry time string in Bengali (e.g. "০৮:৪৫ সকাল") */
  i?: string;
  /** Exit time string in Bengali (e.g. "১২:১৫ দুপুর") */
  o?: string;
  /** Entry epoch ms */
  it?: number;
  /** Exit epoch ms */
  ot?: number;
  /** Late entry flag (1 = late) */
  l?: 1;
  /** Device name / label */
  d?: string;
}

/**
 * Structure:
 * archive[monthKey "YYYY-MM"][studentKey][dayTwoDigit "01".."31"] = CompactGateDayEntry
 */
export type MonthlyGateArchiveStore = Record<
  string,
  Record<string, Record<string, CompactGateDayEntry>>
>;

export interface MonthlyGateDayRecord {
  dateIso: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  day: number; // 1..31
  dayTwoDigit: string; // "01".."31"
  dateBn: string;
  weekdayBn: string;
  isFriday: boolean;
  isToday: boolean;
  isFuture: boolean;
  checkInTimeBn: string | null;
  checkOutTimeBn: string | null;
  checkInTimestamp?: number;
  checkOutTimestamp?: number;
  isLate: boolean;
  status: 'completed' | 'in_school' | 'absent' | 'weekend' | 'future';
  statusLabelBn: string;
  deviceNameBn: string;
  guardianNameBn: string;
  relationBn: string;
  gateCode: string;
  gateOfficerNameBn: string;
  source: 'biometric' | 'gate_pickup' | 'both' | 'none';
}

export interface MonthlyGateSummary {
  monthKey: string;
  year: number;
  monthIndex: number; // 0..11
  monthLabelBn: string;
  daysInMonth: number;
  firstDayOfWeek: number; // 0 (Sun) .. 6 (Sat)
  days: MonthlyGateDayRecord[];
  recordedDays: MonthlyGateDayRecord[];
  presentDays: number;
  completedExitDays: number;
  onTimeDays: number;
  lateDays: number;
}

export const BENGALI_MONTH_NAMES = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export const BENGALI_WEEKDAY_FULL = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

export const BENGALI_WEEKDAY_SHORT = [
  'রবি',
  'সোম',
  'মঙ্গল',
  'বুধ',
  'বৃহঃ',
  'শুক্র',
  'শনি',
];

export function formatMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function getCurrentMonthKey(refDate: Date = new Date()): string {
  return formatMonthKey(refDate.getFullYear(), refDate.getMonth());
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (match) {
    const year = parseInt(match[1], 10);
    const monthIndex = Math.max(0, Math.min(11, parseInt(match[2], 10) - 1));
    return { year, monthIndex };
  }
  const now = new Date();
  return { year: now.getFullYear(), monthIndex: now.getMonth() };
}

export function getMonthLabelBn(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return `${BENGALI_MONTH_NAMES[monthIndex]} ${toBengaliNumber(year)}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const d = new Date(year, monthIndex + deltaMonths, 1);
  return formatMonthKey(d.getFullYear(), d.getMonth());
}

function normalizeStudentArchiveKey(raw?: string | null): string {
  if (!raw) return '';
  const cleaned = normalizeIdentifier(String(raw).trim().toLowerCase());
  return cleaned.replace(/^std-zk-/, '');
}

function formatBanglaTimeShort(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours < 12 ? 'সকাল' : hours < 16 ? 'দুপুর' : 'বিকাল';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const hStr = toBengaliNumber(String(h12).padStart(2, '0'));
  const mStr = toBengaliNumber(String(minutes).padStart(2, '0'));
  return `${period} ${hStr}:${mStr}`;
}

/**
 * Load stored monthly gate archive from localStorage
 */
export function getStoredMonthlyGateArchive(): MonthlyGateArchiveStore {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(MONTHLY_GATE_ARCHIVE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Persist monthly gate archive to localStorage and notify UI listeners
 */
export function saveMonthlyGateArchive(archive: MonthlyGateArchiveStore): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(MONTHLY_GATE_ARCHIVE_STORAGE_KEY, JSON.stringify(archive));
    window.dispatchEvent(
      new CustomEvent(MONTHLY_GATE_ARCHIVE_EVENT, {
        detail: { archive, timestamp: Date.now() },
      })
    );
  } catch (err) {
    console.warn('[MonthlyGateArchive] Failed to cache archive locally:', err);
  }
}

/**
 * Deep-merge two MonthlyGateArchiveStore objects without losing historical months or punches
 */
export function mergeMonthlyGateArchives(
  base: MonthlyGateArchiveStore | null | undefined,
  incoming: MonthlyGateArchiveStore | null | undefined
): MonthlyGateArchiveStore {
  const result: MonthlyGateArchiveStore = {};

  const applySource = (src?: MonthlyGateArchiveStore | null) => {
    if (!src || typeof src !== 'object') return;
    for (const [monthKey, studentsMap] of Object.entries(src)) {
      if (!/^\d{4}-\d{2}$/.test(monthKey) || !studentsMap || typeof studentsMap !== 'object') {
        continue;
      }
      if (!result[monthKey]) result[monthKey] = {};
      for (const [studentKey, daysMap] of Object.entries(studentsMap)) {
        if (!studentKey || !daysMap || typeof daysMap !== 'object') continue;
        if (!result[monthKey][studentKey]) result[monthKey][studentKey] = {};
        for (const [dayKey, entry] of Object.entries(daysMap)) {
          if (!entry || typeof entry !== 'object') continue;
          const prev = result[monthKey][studentKey][dayKey];
          if (!prev) {
            result[monthKey][studentKey][dayKey] = { ...entry };
          } else {
            const merged: CompactGateDayEntry = { ...prev };
            // Earliest check-in wins
            if (entry.i && (!merged.i || (entry.it && (!merged.it || entry.it < merged.it)))) {
              merged.i = entry.i;
              if (entry.it) merged.it = entry.it;
              if (entry.l) merged.l = 1;
            }
            // Latest check-out wins
            if (entry.o && (!merged.o || (entry.ot && (!merged.ot || entry.ot > merged.ot)))) {
              merged.o = entry.o;
              if (entry.ot) merged.ot = entry.ot;
            }
            if (!merged.d && entry.d) merged.d = entry.d;
            result[monthKey][studentKey][dayKey] = merged;
          }
        }
      }
    }
  };

  applySource(base);
  applySource(incoming);
  return result;
}

/**
 * Build/update a MonthlyGateArchiveStore from all biometric punch logs.
 * Preserves all previous months from existingArchive and updates with all student punches.
 */
export function buildMonthlyArchiveFromBiometricLogs(
  logs: BiometricPunchLog[],
  existingArchive?: MonthlyGateArchiveStore | null
): MonthlyGateArchiveStore {
  const archive = mergeMonthlyGateArchives(existingArchive, {});
  if (!Array.isArray(logs) || logs.length === 0) return archive;

  // Group student punches by (monthKey, studentKey, dayTwoDigit)
  const grouped = new Map<
    string,
    { monthKey: string; studentKey: string; dayKey: string; punches: BiometricPunchLog[] }
  >();

  for (const log of logs) {
    if (!log || typeof log !== 'object') continue;
    if (log.personType === 'teacher') continue;
    const ts = Number(log.timestamp || 0);
    if (!ts || isNaN(ts) || ts < 1600000000000) continue;

    const d = new Date(ts);
    if (isNaN(d.getTime())) continue;

    const monthKey = formatMonthKey(d.getFullYear(), d.getMonth());
    const dayKey = String(d.getDate()).padStart(2, '0');
    const studentKey =
      normalizeStudentArchiveKey(log.enrollId) ||
      normalizeStudentArchiveKey(log.rollNo) ||
      normalizeStudentArchiveKey(log.personId);
    if (!studentKey) continue;

    const mapKey = `${monthKey}|${studentKey}|${dayKey}`;
    let bucket = grouped.get(mapKey);
    if (!bucket) {
      bucket = { monthKey, studentKey, dayKey, punches: [] };
      grouped.set(mapKey, bucket);
    }
    bucket.punches.push(log);
  }

  for (const { monthKey, studentKey, dayKey, punches } of grouped.values()) {
    punches.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

    const entryPunch =
      punches.find((p) => p.punchType === 'entry') || punches[0];

    // Exit punch: explicit 'exit' punch, OR last punch of the day if at least 15 minutes after entry
    const explicitExit = [...punches].reverse().find((p) => p.punchType === 'exit');
    const lastPunch = punches[punches.length - 1];
    const inferredExit =
      !explicitExit &&
      lastPunch &&
      entryPunch &&
      lastPunch.timestamp - entryPunch.timestamp >= 15 * 60 * 1000
        ? lastPunch
        : null;
    const exitPunch = explicitExit || inferredExit;

    if (!archive[monthKey]) archive[monthKey] = {};
    if (!archive[monthKey][studentKey]) archive[monthKey][studentKey] = {};

    const prev = archive[monthKey][studentKey][dayKey] || {};
    const next: CompactGateDayEntry = { ...prev };

    if (entryPunch) {
      const entryDate = new Date(entryPunch.timestamp);
      const entryStr = entryPunch.punchTimeStr || formatBanglaTimeShort(entryDate);
      if (!next.i || !next.it || entryPunch.timestamp < next.it) {
        next.i = entryStr;
        next.it = entryPunch.timestamp;
        const isLate =
          entryPunch.status === 'late' ||
          entryDate.getHours() > 9 ||
          (entryDate.getHours() === 9 && entryDate.getMinutes() > 5);
        if (isLate) next.l = 1;
      }
      if (entryPunch.deviceNameBn) {
        next.d = entryPunch.deviceNameBn;
      }
    }

    if (exitPunch && (!entryPunch || exitPunch.timestamp !== entryPunch.timestamp)) {
      const exitDate = new Date(exitPunch.timestamp);
      const exitStr = exitPunch.punchTimeStr || formatBanglaTimeShort(exitDate);
      if (!next.o || !next.ot || exitPunch.timestamp > next.ot) {
        next.o = exitStr;
        next.ot = exitPunch.timestamp;
      }
    }

    archive[monthKey][studentKey][dayKey] = next;
  }

  return archive;
}

/**
 * Checks whether a biometric log belongs to a given student
 */
function doesBiometricLogMatchStudent(log: BiometricPunchLog, student: Student): boolean {
  if (!log || log.personType === 'teacher') return false;
  const studentNormId = normalizeStudentArchiveKey(student.id);
  const studentNormRoll = normalizeStudentArchiveKey(student.rollNo);
  const studentNormBio = normalizeStudentArchiveKey(student.biometricEnrollId);

  const logPerson = normalizeStudentArchiveKey(log.personId);
  const logEnroll = normalizeStudentArchiveKey(log.enrollId);
  const logRoll = normalizeStudentArchiveKey(log.rollNo);

  if (log.personId === student.id) return true;
  if (studentNormBio && (logEnroll === studentNormBio || logPerson === studentNormBio)) return true;
  if (studentNormRoll && (logEnroll === studentNormRoll || logRoll === studentNormRoll)) return true;
  if (studentNormId && (logPerson === studentNormId || logEnroll === studentNormId)) return true;
  if (log.nameBn && student.nameBn && log.nameBn.trim() === student.nameBn.trim()) return true;
  return false;
}

/**
 * Returns all selectable months (all 12 months of current year + any months in archive/logs)
 */
export function getAvailableGateMonths(
  bioLogs: BiometricPunchLog[],
  archive: MonthlyGateArchiveStore,
  refDate: Date = new Date()
): { monthKey: string; labelBn: string; hasRecords: boolean }[] {
  const recordedMonths = new Set<string>();
  const allMonthKeys = new Set<string>();

  const currentYear = refDate.getFullYear();
  for (let m = 0; m < 12; m++) {
    allMonthKeys.add(formatMonthKey(currentYear, m));
  }

  for (const mk of Object.keys(archive || {})) {
    if (/^\d{4}-\d{2}$/.test(mk)) {
      allMonthKeys.add(mk);
      recordedMonths.add(mk);
    }
  }

  for (const log of bioLogs || []) {
    const ts = Number(log?.timestamp || 0);
    if (ts > 1600000000000) {
      const d = new Date(ts);
      if (!isNaN(d.getTime())) {
        const mk = formatMonthKey(d.getFullYear(), d.getMonth());
        allMonthKeys.add(mk);
        recordedMonths.add(mk);
      }
    }
  }

  return Array.from(allMonthKeys)
    .sort((a, b) => b.localeCompare(a))
    .map((monthKey) => ({
      monthKey,
      labelBn: getMonthLabelBn(monthKey),
      hasRecords: recordedMonths.has(monthKey),
    }));
}

/**
 * Computes the complete month calendar & daily entry/exit records for a single student.
 * Merges Firestore/local monthly archive + live biometric logs + gate pickup logs.
 */
export function buildStudentMonthlyGateSummary({
  student,
  monthKey,
  bioLogs,
  pickupLogs,
  archive,
  refDate = new Date(),
}: {
  student: Student;
  monthKey: string;
  bioLogs: BiometricPunchLog[];
  pickupLogs: PickupEvent[];
  archive: MonthlyGateArchiveStore;
  refDate?: Date;
}): MonthlyGateSummary {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay();

  const todayIso = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}-${String(
    refDate.getDate()
  ).padStart(2, '0')}`;

  // Collect candidate student keys in archive
  const candidateKeys = Array.from(
    new Set(
      [
        normalizeStudentArchiveKey(student.biometricEnrollId),
        normalizeStudentArchiveKey(student.rollNo),
        normalizeStudentArchiveKey(student.id),
      ].filter(Boolean)
    )
  );

  // Merge archived entries for this student & month
  const dayDataMap = new Map<string, CompactGateDayEntry>();
  const monthArchive = archive?.[monthKey];
  if (monthArchive) {
    for (const key of candidateKeys) {
      const stdDays = monthArchive[key];
      if (!stdDays) continue;
      for (const [dayKey, entry] of Object.entries(stdDays)) {
        const prev = dayDataMap.get(dayKey);
        if (!prev) {
          dayDataMap.set(dayKey, { ...entry });
        } else {
          const merged = { ...prev };
          if (entry.i && (!merged.i || (entry.it && (!merged.it || entry.it < merged.it)))) {
            merged.i = entry.i;
            merged.it = entry.it;
            if (entry.l) merged.l = 1;
          }
          if (entry.o && (!merged.o || (entry.ot && (!merged.ot || entry.ot > merged.ot)))) {
            merged.o = entry.o;
            merged.ot = entry.ot;
          }
          if (!merged.d && entry.d) merged.d = entry.d;
          dayDataMap.set(dayKey, merged);
        }
      }
    }
  }

  // Merge live biometric logs for this student & month
  const matchingBioLogs = (bioLogs || []).filter((l) => doesBiometricLogMatchStudent(l, student));
  const bioByDay = new Map<string, BiometricPunchLog[]>();
  for (const log of matchingBioLogs) {
    const ts = Number(log.timestamp || 0);
    if (!ts || isNaN(ts)) continue;
    const d = new Date(ts);
    if (d.getFullYear() !== year || d.getMonth() !== monthIndex) continue;
    const dayKey = String(d.getDate()).padStart(2, '0');
    const arr = bioByDay.get(dayKey) || [];
    arr.push(log);
    bioByDay.set(dayKey, arr);
  }

  for (const [dayKey, punches] of bioByDay.entries()) {
    punches.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    const entryPunch = punches.find((p) => p.punchType === 'entry') || punches[0];
    const explicitExit = [...punches].reverse().find((p) => p.punchType === 'exit');
    const lastPunch = punches[punches.length - 1];
    const inferredExit =
      !explicitExit &&
      lastPunch &&
      entryPunch &&
      lastPunch.timestamp - entryPunch.timestamp >= 15 * 60 * 1000
        ? lastPunch
        : null;
    const exitPunch = explicitExit || inferredExit;

    const prev = dayDataMap.get(dayKey) || {};
    const merged: CompactGateDayEntry = { ...prev };
    if (entryPunch) {
      const entryDate = new Date(entryPunch.timestamp);
      const entryStr = entryPunch.punchTimeStr || formatBanglaTimeShort(entryDate);
      if (!merged.i || !merged.it || entryPunch.timestamp < merged.it) {
        merged.i = entryStr;
        merged.it = entryPunch.timestamp;
        if (
          entryPunch.status === 'late' ||
          entryDate.getHours() > 9 ||
          (entryDate.getHours() === 9 && entryDate.getMinutes() > 5)
        ) {
          merged.l = 1;
        }
      }
      if (entryPunch.deviceNameBn) merged.d = entryPunch.deviceNameBn;
    }
    if (exitPunch && (!entryPunch || exitPunch.timestamp !== entryPunch.timestamp)) {
      const exitDate = new Date(exitPunch.timestamp);
      const exitStr = exitPunch.punchTimeStr || formatBanglaTimeShort(exitDate);
      if (!merged.o || !merged.ot || exitPunch.timestamp > merged.ot) {
        merged.o = exitStr;
        merged.ot = exitPunch.timestamp;
      }
    }
    dayDataMap.set(dayKey, merged);
  }

  // Index gate pickup logs by date (pke-<timestamp> or today's log)
  const pickupByDay = new Map<string, PickupEvent>();
  for (const p of pickupLogs || []) {
    if (!p) continue;
    const matches =
      p.studentId === student.id ||
      (student.nameBn && p.studentNameBn && p.studentNameBn.trim() === student.nameBn.trim());
    if (!matches) continue;

    let d: Date | null = null;
    if (p.id?.startsWith('pke-')) {
      const ts = Number(p.id.slice(4));
      if (!isNaN(ts) && ts > 1600000000000) d = new Date(ts);
    } else if (p.timestamp?.includes('আজ')) {
      d = refDate;
    }
    if (!d) continue;
    if (d.getFullYear() === year && d.getMonth() === monthIndex) {
      const dayKey = String(d.getDate()).padStart(2, '0');
      if (!pickupByDay.has(dayKey)) {
        pickupByDay.set(dayKey, p);
      }
    }
  }

  const days: MonthlyGateDayRecord[] = [];
  let presentDays = 0;
  let completedExitDays = 0;
  let onTimeDays = 0;
  let lateDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dayTwoDigit = String(day).padStart(2, '0');
    const dateIso = `${monthKey}-${dayTwoDigit}`;
    const cellDate = new Date(year, monthIndex, day);
    const weekdayIdx = cellDate.getDay();
    const isFriday = weekdayIdx === 5;
    const isToday = dateIso === todayIso;
    const isFuture = dateIso > todayIso;

    const bioEntry = dayDataMap.get(dayTwoDigit);
    const pickupLog = pickupByDay.get(dayTwoDigit);

    const checkInTimeBn = bioEntry?.i || null;
    const pickupExitTime = pickupLog?.timestamp
      ? pickupLog.timestamp.replace(/^আজ[, ]*/, '').trim()
      : null;
    const checkOutTimeBn = bioEntry?.o || pickupExitTime || null;
    const isLate = Boolean(bioEntry?.l);

    const hasBiometric = Boolean(bioEntry?.i || bioEntry?.o);
    const hasPickup = Boolean(pickupLog);
    const source: MonthlyGateDayRecord['source'] =
      hasBiometric && hasPickup
        ? 'both'
        : hasBiometric
        ? 'biometric'
        : hasPickup
        ? 'gate_pickup'
        : 'none';

    let status: MonthlyGateDayRecord['status'];
    let statusLabelBn: string;

    if (checkInTimeBn && checkOutTimeBn) {
      status = 'completed';
      statusLabelBn = 'প্রবেশ ও প্রস্থান সম্পন্ন';
      presentDays += 1;
      completedExitDays += 1;
      if (isLate) lateDays += 1;
      else onTimeDays += 1;
    } else if (checkInTimeBn) {
      status = 'in_school';
      statusLabelBn = isToday ? 'শ্রেণিকক্ষে অবস্থানরত' : 'প্রবেশ রেকর্ড (প্রস্থান অলিখিত)';
      presentDays += 1;
      if (isLate) lateDays += 1;
      else onTimeDays += 1;
    } else if (checkOutTimeBn) {
      status = 'completed';
      statusLabelBn = 'প্রস্থান সম্পন্ন';
      completedExitDays += 1;
    } else if (isFriday) {
      status = 'weekend';
      statusLabelBn = 'সাপ্তাহিক ছুটি (শুক্রবার)';
    } else if (isFuture) {
      status = 'future';
      statusLabelBn = 'আসন্ন দিন';
    } else {
      status = 'absent';
      statusLabelBn = 'কোনো পাঞ্চ পাওয়া যায়নি';
    }

    const dateBn = `${toBengaliNumber(dayTwoDigit)} ${BENGALI_MONTH_NAMES[monthIndex]} ${toBengaliNumber(
      year
    )}`;

    days.push({
      dateIso,
      monthKey,
      day,
      dayTwoDigit,
      dateBn,
      weekdayBn: isToday ? `আজ (${BENGALI_WEEKDAY_FULL[weekdayIdx]})` : BENGALI_WEEKDAY_FULL[weekdayIdx],
      isFriday,
      isToday,
      isFuture,
      checkInTimeBn,
      checkOutTimeBn,
      checkInTimestamp: bioEntry?.it,
      checkOutTimestamp: bioEntry?.ot,
      isLate,
      status,
      statusLabelBn,
      deviceNameBn: bioEntry?.d || 'ZKTeco SenseFP M1 বায়োমেট্রিক গেট',
      guardianNameBn:
        pickupLog?.pickupPersonNameBn ||
        (checkOutTimeBn
          ? student.authorizedPickups?.[0]?.nameBn || student.fatherNameBn || 'অভিভাবক'
          : '—'),
      relationBn:
        pickupLog?.relationBn ||
        (checkOutTimeBn ? student.authorizedPickups?.[0]?.relationBn || 'অভিভাবক' : '—'),
      gateCode:
        pickupLog?.gateCode ||
        (hasBiometric ? `BIO-${dayTwoDigit}${String(monthIndex + 1).padStart(2, '0')}-${student.rollNo}` : '—'),
      gateOfficerNameBn:
        pickupLog?.gateOfficerNameBn ||
        (hasBiometric ? 'অটো বায়োমেট্রিক টার্মিনাল সিঙ্ক' : '—'),
      source,
    });
  }

  const recordedDays = days
    .filter((d) => d.checkInTimeBn || d.checkOutTimeBn)
    .sort((a, b) => b.day - a.day);

  return {
    monthKey,
    year,
    monthIndex,
    monthLabelBn: getMonthLabelBn(monthKey),
    daysInMonth,
    firstDayOfWeek,
    days,
    recordedDays,
    presentDays,
    completedExitDays,
    onTimeDays,
    lateDays,
  };
}
