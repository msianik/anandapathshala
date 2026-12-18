/**
 * Student / Parent Portal Theme Selector & Persistence Manager
 * Supports 5 distinct dashboard UI themes:
 * - classic: Classic Anando Pathshala (original warm emerald-amber banner layout)
 * - playful: Kids-Friendly Playful (Duolingo / ClassDojo tactile 3D style)
 * - apple: Ultra-Clean Minimalist (Apple / Linear SaaS Bento look)
 * - dark-glass: Dark Premium Glassmorphism (obsidian canvas + frosted glass cards)
 * - illustrated: Colorful Illustrated School Portal (pastel cards + custom school SVGs)
 */

export type StudentPortalThemeId =
  | 'classic'
  | 'bento'
  | 'smart-app'
  | 'elegant-split'
  | 'playful'
  | 'apple'
  | 'dark-glass'
  | 'illustrated';

export interface StudentPortalThemeInfo {
  id: StudentPortalThemeId;
  nameBn: string;
  shortNameBn: string;
  nameEn: string;
  emoji: string;
  badgeBn: string;
  taglineBn: string;
  descriptionBn: string;
  previewBg: string;
  previewAccent: string;
}

export const STUDENT_PORTAL_THEME_STORAGE_KEY = 'ananda_student_portal_theme_v1';
export const STUDENT_PORTAL_THEME_CHANGE_EVENT = 'ananda_student_portal_theme_changed';

export const TEACHER_PORTAL_THEME_STORAGE_KEY = 'ananda_teacher_portal_theme_v1';
export const TEACHER_PORTAL_THEME_CHANGE_EVENT = 'ananda_teacher_portal_theme_changed';

export const ADMIN_PORTAL_THEME_STORAGE_KEY = 'ananda_admin_portal_theme_v1';
export const ADMIN_PORTAL_THEME_CHANGE_EVENT = 'ananda_admin_portal_theme_changed';

export type PortalThemeScope = 'student' | 'teacher' | 'admin';
export type PortalThemeId = StudentPortalThemeId;

export const STUDENT_PORTAL_THEMES: StudentPortalThemeInfo[] = [
  {
    id: 'classic',
    nameBn: 'ক্লাসিক আনন্দ পাঠশালা',
    shortNameBn: 'ক্লাসিক',
    nameEn: 'Classic Portal',
    emoji: '🏫',
    badgeBn: 'ডিফল্ট থিম',
    taglineBn: 'ঐতিহ্যবাহী পান্না সবুজ ও অম্বর ব্যানার লেআউট',
    descriptionBn:
      'আনন্দ পাঠশালার মূল পরিচিত ড্যাশবোর্ড—হিরো ব্যানার, লাইভ ক্লাস ও ৩-কার্ড সামারি।',
    previewBg: 'from-emerald-900 via-slate-900 to-amber-900',
    previewAccent: '#059669',
  },
  {
    id: 'bento',
    nameBn: 'ক্লিন বেন্টো গ্রিড',
    shortNameBn: 'বেন্টো গ্রিড',
    nameEn: 'Clean Bento Grid',
    emoji: '🧩',
    badgeBn: 'মডার্ন বেন্টো',
    taglineBn: 'হালকা ব্যাকগ্রাউন্ড, ৪টি KPI কার্ড ও কমপ্যাক্ট কুইক-মেনু',
    descriptionBn:
      'চোখের আরামদায়ক হালকা ব্যাকগ্রাউন্ড, পরিষ্কার ৪টি KPI স্ট্যাটস কার্ড, ৮-আইকন কুইক মেনু ও বেন্টো লেআউট।',
    previewBg: 'from-slate-100 via-emerald-50 to-slate-200',
    previewAccent: '#10b981',
  },
  {
    id: 'smart-app',
    nameBn: 'স্মার্ট অ্যাপ স্টাইল',
    shortNameBn: 'স্মার্ট অ্যাপ',
    nameEn: 'Smart App Style',
    emoji: '📱',
    badgeBn: 'মোবাইল-ফার্স্ট',
    taglineBn: 'কার্ভড হেডার, ফ্লোটিং স্ট্যাটাস ও কালারফুল আইকন গ্রিড',
    descriptionBn:
      'আধুনিক মোবাইল অ্যাপ লুক—কার্ভড এমারাল্ড হেডার, ফ্লোটিং স্ট্যাটাস বার, কালারফুল শর্টকাট আইকন ও ১-ট্যাপ পিক-আপ।',
    previewBg: 'from-emerald-600 via-teal-600 to-emerald-800',
    previewAccent: '#0d9488',
  },
  {
    id: 'elegant-split',
    nameBn: 'এলিগ্যান্ট স্প্লিট পোর্টাল',
    shortNameBn: 'এলিগ্যান্ট স্প্লিট',
    nameEn: 'Elegant Split Portal',
    emoji: '🏛️',
    badgeBn: 'প্রিমিয়াম ব্র্যান্ড',
    taglineBn: 'ডিপ গ্রিন + গোল্ড ব্র্যান্ডিং, ক্লাস টাইমলাইন ও ফি/পিক-আপ সাইডবার',
    descriptionBn:
      'ওয়ার্ম আইভরি ক্যানভাসে আনন্দ পাঠশালার ডিপ গ্রিন ও গোল্ড ব্র্যান্ডিং, বাম পাশে ক্লাস টাইমলাইন ও ডান পাশে ফি/পিক-আপ সাইডবার।',
    previewBg: 'from-emerald-950 via-emerald-900 to-amber-700',
    previewAccent: '#d97706',
  },
  {
    id: 'playful',
    nameBn: 'প্লেফুল কিডস (Duolingo স্টাইল)',
    shortNameBn: 'প্লেফুল',
    nameEn: 'Playful Kids',
    emoji: '🎮',
    badgeBn: 'কিডস-ফ্রেন্ডলি',
    taglineBn: '৩ডি ট্যাকটাইল বাটন, স্টার পয়েন্ট ও আনন্দময় রঙিন লুক',
    descriptionBn:
      'শিশু ও অভিভাবকদের জন্য Duolingo ও ClassDojo অনুপ্রাণিত প্রাণবন্ত ৩ডি বাটন, স্ট্রিক ও মজার ড্যাশবোর্ড।',
    previewBg: 'from-[#58CC02] via-[#1CB0F6] to-[#FFC800]',
    previewAccent: '#58CC02',
  },
  {
    id: 'apple',
    nameBn: 'আল্ট্রা-ক্লিন (Apple / Linear)',
    shortNameBn: 'আল্ট্রা-ক্লিন',
    nameEn: 'Ultra-Clean SaaS',
    emoji: '✨',
    badgeBn: 'মিনিমালিস্ট',
    taglineBn: 'পরিচ্ছন্ন হোয়াইট ক্যানভাস, সূক্ষ্ম বর্ডার ও ক্লিন টাইপোগ্রাফি',
    descriptionBn:
      'Apple ও Linear স্টাইলের ঝকঝকে মিনিমালিস্ট বেন্টো লেআউট—কোনো বাড়তি রঙের জটিলতা ছাড়াই প্রিমিয়াম ফিনিশ।',
    previewBg: 'from-slate-100 via-white to-slate-200',
    previewAccent: '#1D1D1F',
  },
  {
    id: 'dark-glass',
    nameBn: 'ডার্ক প্রিমিয়াম গ্লাস',
    shortNameBn: 'ডার্ক গ্লাস',
    nameEn: 'Dark Glassmorphism',
    emoji: '🌙',
    badgeBn: 'ডার্ক মোড',
    taglineBn: 'ডার্ক ব্যাকগ্রাউন্ডে ফ্রস্টেড গ্লাস কার্ড ও নিয়ন গ্লো',
    descriptionBn:
      'চোখের আরামদায়ক ডার্ক মোড, ট্রান্সলুসেন্ট গ্লাস কার্ড এবং এমারাল্ড-সায়ান সফট গ্লো এফেক্ট।',
    previewBg: 'from-slate-950 via-emerald-950 to-cyan-950',
    previewAccent: '#10b981',
  },
  {
    id: 'illustrated',
    nameBn: 'রঙিন ইলাস্ট্রেশন স্কুল পোর্টাল',
    shortNameBn: 'ইলাস্ট্রেশন',
    nameEn: 'Illustrated School',
    emoji: '🎨',
    badgeBn: 'প্যাস্টেল ও আর্ট',
    taglineBn: 'সফট প্যাস্টেল কার্ড ও কাস্টম স্কুল ইলাস্ট্রেশন',
    descriptionBn:
      'উষ্ণ প্যাস্টেল রঙ, কাস্টম স্কুল বাস ও বই-খাতার ইলাস্ট্রেশনসহ আধুনিক কিন্ডারগার্টেন পোর্টাল।',
    previewBg: 'from-emerald-200 via-sky-200 to-amber-200',
    previewAccent: '#ec4899',
  },
];

const VALID_THEME_IDS: StudentPortalThemeId[] = [
  'classic',
  'bento',
  'smart-app',
  'elegant-split',
  'playful',
  'apple',
  'dark-glass',
  'illustrated',
];

export function getStoredStudentPortalTheme(): StudentPortalThemeId {
  return getStoredThemeByKey(STUDENT_PORTAL_THEME_STORAGE_KEY);
}

export function setStoredStudentPortalTheme(theme: StudentPortalThemeId): void {
  setStoredThemeByKey(
    STUDENT_PORTAL_THEME_STORAGE_KEY,
    STUDENT_PORTAL_THEME_CHANGE_EVENT,
    theme
  );
}

export function getStoredTeacherPortalTheme(): StudentPortalThemeId {
  return getStoredThemeByKey(TEACHER_PORTAL_THEME_STORAGE_KEY);
}

export function setStoredTeacherPortalTheme(theme: StudentPortalThemeId): void {
  setStoredThemeByKey(
    TEACHER_PORTAL_THEME_STORAGE_KEY,
    TEACHER_PORTAL_THEME_CHANGE_EVENT,
    theme
  );
}

export function getStoredAdminPortalTheme(): StudentPortalThemeId {
  return getStoredThemeByKey(ADMIN_PORTAL_THEME_STORAGE_KEY);
}

export function setStoredAdminPortalTheme(theme: StudentPortalThemeId): void {
  setStoredThemeByKey(
    ADMIN_PORTAL_THEME_STORAGE_KEY,
    ADMIN_PORTAL_THEME_CHANGE_EVENT,
    theme
  );
}

export function getPortalThemeScopeForRole(role: string): PortalThemeScope {
  if (role === 'parent') return 'student';
  if (role === 'teacher') return 'teacher';
  return 'admin';
}

export function getStoredPortalThemeForRole(role: string): StudentPortalThemeId {
  const scope = getPortalThemeScopeForRole(role);
  if (scope === 'student') return getStoredStudentPortalTheme();
  if (scope === 'teacher') return getStoredTeacherPortalTheme();
  return getStoredAdminPortalTheme();
}

export function setStoredPortalThemeForRole(role: string, theme: StudentPortalThemeId): void {
  const scope = getPortalThemeScopeForRole(role);
  if (scope === 'student') {
    setStoredStudentPortalTheme(theme);
  } else if (scope === 'teacher') {
    setStoredTeacherPortalTheme(theme);
  } else {
    setStoredAdminPortalTheme(theme);
  }
}

export function getPortalThemeInfo(themeId: StudentPortalThemeId): StudentPortalThemeInfo {
  return STUDENT_PORTAL_THEMES.find((t) => t.id === themeId) || STUDENT_PORTAL_THEMES[0];
}

function getStoredThemeByKey(storageKey: string): StudentPortalThemeId {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'classic';
  }
  try {
    const stored = localStorage.getItem(storageKey) as StudentPortalThemeId | null;
    if (stored && VALID_THEME_IDS.includes(stored)) {
      return stored;
    }
  } catch {}
  return 'classic';
}

function setStoredThemeByKey(
  storageKey: string,
  eventName: string,
  theme: StudentPortalThemeId
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.setItem(storageKey, theme);
    window.dispatchEvent(
      new CustomEvent(eventName, {
        detail: { theme },
      })
    );
  } catch {}
}
