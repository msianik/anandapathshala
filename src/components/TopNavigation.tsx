import React, { useState, useEffect, useRef } from 'react';
import { UserRole, PortalAccount } from '../types/school';
import { getRoleNavMetadata, getGroupedNavPillars, NavPillar } from '../utils/schoolLogic';
import { ROLE_PERMISSIONS_CHANGE_EVENT } from '../utils/rolePermissionsLogic';
import {
  ShieldCheck,
  BookOpen,
  Award,
  CreditCard,
  Cloud,
  UserCheck,
  Globe,
  CalendarCheck,
  BellRing,
  LogOut,
  Heart,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Smartphone,
  Users,
  Sliders,
  Clock,
  Package,
  Palette,
  Sparkles,
  Check,
  CalendarDays,
  IdCard,
  MessageSquare,
  FileCheck2,
  HeartPulse,
  Megaphone,
  GraduationCap,
  Camera,
  Fingerprint,
  UserCircle2,
  KeyRound,
} from 'lucide-react';
import {
  PRESET_SCHOOL_THEMES,
  DEFAULT_THEME_COLOR,
  applySchoolTheme,
  getStoredThemeColor,
} from '../utils/themeManager';
import {
  PublicWebsiteThemeId,
  PUBLIC_WEBSITE_THEMES,
  getStoredPublicWebsiteTheme,
  setStoredPublicWebsiteTheme,
  PUBLIC_THEME_CHANGE_EVENT,
} from '../utils/publicWebsiteTheme';
import {
  StudentPortalThemeId,
  STUDENT_PORTAL_THEMES,
  getStoredPortalThemeForRole,
  setStoredPortalThemeForRole,
  getPortalThemeInfo,
  STUDENT_PORTAL_THEME_CHANGE_EVENT,
  TEACHER_PORTAL_THEME_CHANGE_EVENT,
  ADMIN_PORTAL_THEME_CHANGE_EVENT,
} from '../utils/studentPortalTheme';
import { cloudSavePublicWebsiteTheme } from '../lib/schoolCloudSync';
import {
  getStoredDirectChatMessages,
  getUnreadMessagesCount,
  DIRECT_CHAT_STORAGE_EVENT,
} from '../utils/directChatLogic';
import { AcademicYearSelector } from './AcademicYearSelector';

interface TopNavigationProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  currentRole: UserRole;
  loggedInAccount: PortalAccount | null;
  onSelectRole: (role: UserRole) => void;
  unreadAlertsCount: number;
  onOpenNotifications: () => void;
  onOpenProfile?: () => void;
  onOpenMobileModal?: () => void;
  isMobilePreview?: boolean;
  onLogout: () => void;
  logoUrl?: string;
  cloudSyncInfo?: { isConnected: boolean; lastSyncTime: string };
}

const PILLAR_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  pillar_overview: UserCheck,
  pillar_routine: Clock,
  pillar_students: Users,
  pillar_staff: GraduationCap,
  pillar_academics: BookOpen,
  pillar_operations: CalendarCheck,
  pillar_chat: MessageSquare,
  pillar_notices: Megaphone,
  pillar_finance: CreditCard,
};

const ITEM_ICON_MAP: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  overview: { icon: UserCheck, color: 'text-emerald-600' },
  students: { icon: Users, color: 'text-amber-600' },
  admissions: { icon: GraduationCap, color: 'text-emerald-700' },
  idcards: { icon: IdCard, color: 'text-teal-700' },
  health: { icon: HeartPulse, color: 'text-rose-600' },
  routine: { icon: Clock, color: 'text-indigo-600' },
  calendar: { icon: CalendarDays, color: 'text-purple-600' },
  results: { icon: FileCheck2, color: 'text-indigo-700' },
  skills: { icon: Award, color: 'text-amber-500' },
  gallery: { icon: Camera, color: 'text-rose-500' },
  attendance: { icon: CalendarCheck, color: 'text-emerald-600' },
  biometric: { icon: Fingerprint, color: 'text-indigo-600' },
  staff: { icon: UserCheck, color: 'text-indigo-600' },
  staff_attendance: { icon: CalendarCheck, color: 'text-teal-600' },
  staff_idcards: { icon: IdCard, color: 'text-amber-600' },
  pickup: { icon: ShieldCheck, color: 'text-teal-600' },
  diary: { icon: BookOpen, color: 'text-indigo-600' },
  messages: { icon: MessageSquare, color: 'text-teal-600' },
  notices: { icon: Megaphone, color: 'text-rose-600' },
  fees: { icon: CreditCard, color: 'text-rose-500' },
  workspace: { icon: Cloud, color: 'text-blue-600' },
  inventory: { icon: Package, color: 'text-amber-600' },
};

export const TopNavigation: React.FC<TopNavigationProps> = ({
  currentTab,
  onSelectTab,
  currentRole,
  loggedInAccount,
  onSelectRole,
  unreadAlertsCount,
  onOpenNotifications,
  onOpenProfile,
  onOpenMobileModal = () => {},
  isMobilePreview = false,
  onLogout,
  logoUrl = '/assets/fb/logo.jpg',
  cloudSyncInfo,
}) => {
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [activeThemeColor, setActiveThemeColor] = useState<string>(() => getStoredThemeColor());
  const [publicTheme, setPublicTheme] = useState<PublicWebsiteThemeId>(() =>
    getStoredPublicWebsiteTheme()
  );
  const [activePortalTheme, setActivePortalTheme] = useState<StudentPortalThemeId>(() =>
    getStoredPortalThemeForRole(currentRole)
  );
  const [activeDropdownPillarId, setActiveDropdownPillarId] = useState<string | null>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setActiveDropdownPillarId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [, setPermTick] = useState(0);
  useEffect(() => {
    const handlePermSync = () => setPermTick((t) => t + 1);
    window.addEventListener('ananda-director-permissions-updated', handlePermSync);
    return () => window.removeEventListener('ananda-director-permissions-updated', handlePermSync);
  }, []);

  useEffect(() => {
    const handleThemeSync = (e: any) => {
      setActiveThemeColor(e.detail?.color || getStoredThemeColor());
    };
    window.addEventListener('school-theme-updated', handleThemeSync);
    return () => window.removeEventListener('school-theme-updated', handleThemeSync);
  }, []);

  useEffect(() => {
    setActivePortalTheme(getStoredPortalThemeForRole(currentRole));
  }, [currentRole]);

  useEffect(() => {
    const handlePublicThemeSync = (e: any) => {
      setPublicTheme(e.detail?.theme || getStoredPublicWebsiteTheme());
    };
    const handlePortalThemeSync = () => {
      setActivePortalTheme(getStoredPortalThemeForRole(currentRole));
    };
    window.addEventListener(PUBLIC_THEME_CHANGE_EVENT, handlePublicThemeSync);
    window.addEventListener(STUDENT_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
    window.addEventListener(TEACHER_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
    window.addEventListener(ADMIN_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
    window.addEventListener('storage', handlePortalThemeSync);
    return () => {
      window.removeEventListener(PUBLIC_THEME_CHANGE_EVENT, handlePublicThemeSync);
      window.removeEventListener(STUDENT_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
      window.removeEventListener(TEACHER_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
      window.removeEventListener(ADMIN_PORTAL_THEME_CHANGE_EVENT, handlePortalThemeSync);
      window.removeEventListener('storage', handlePortalThemeSync);
    };
  }, [currentRole]);

  const [directChatUnreadCount, setDirectChatUnreadCount] = useState<number>(() => {
    return getUnreadMessagesCount(
      getStoredDirectChatMessages(),
      currentRole,
      loggedInAccount?.studentId,
      loggedInAccount?.assignedClass
    );
  });

  useEffect(() => {
    const handleChatSync = () => {
      setDirectChatUnreadCount(
        getUnreadMessagesCount(
          getStoredDirectChatMessages(),
          currentRole,
          loggedInAccount?.studentId,
          loggedInAccount?.assignedClass
        )
      );
    };
    window.addEventListener(DIRECT_CHAT_STORAGE_EVENT, handleChatSync);
    return () => window.removeEventListener(DIRECT_CHAT_STORAGE_EVENT, handleChatSync);
  }, [currentRole, loggedInAccount]);

  const [, setPermVersion] = useState(0);
  useEffect(() => {
    const onPermChange = () => setPermVersion((v) => v + 1);
    window.addEventListener(ROLE_PERMISSIONS_CHANGE_EVENT, onPermChange);
    return () => window.removeEventListener(ROLE_PERMISSIONS_CHANGE_EVENT, onPermChange);
  }, []);

  const isSuperAdmin = currentRole === 'super_admin';
  const isAdmin = currentRole === 'admin';
  const isDirector = currentRole === 'director';
  const isPrincipal = currentRole === 'principal';
  const isTeacher = currentRole === 'teacher';
  const isParent = currentRole === 'parent';

  const activePortalThemeInfo = getPortalThemeInfo(activePortalTheme);

  const themedStripMap: Partial<Record<StudentPortalThemeId, string>> = {
    bento: 'bg-gradient-to-r from-slate-800 via-slate-900 to-emerald-900',
    'smart-app': 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-800',
    'elegant-split': 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-amber-700',
    playful: 'bg-gradient-to-r from-[#58CC02] via-[#1CB0F6] to-[#0284c7]',
    apple: 'bg-gradient-to-r from-zinc-900 via-neutral-800 to-zinc-900',
    'dark-glass': 'bg-gradient-to-r from-slate-950 via-emerald-950 to-cyan-950',
    illustrated: 'bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-600',
  };

  const defaultTopStripBg = isSuperAdmin
    ? 'bg-gradient-to-r from-amber-800 via-emerald-900 to-slate-950'
    : isAdmin
    ? 'bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900'
    : isDirector
    ? 'bg-gradient-to-r from-teal-900 via-emerald-800 to-amber-800'
    : isPrincipal
    ? 'bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900'
    : isTeacher
    ? 'bg-gradient-to-r from-indigo-900 via-violet-800 to-teal-800'
    : isParent
    ? 'bg-gradient-to-r from-amber-800 via-rose-800 to-emerald-900'
    : 'bg-gradient-to-r from-slate-800 to-emerald-800';

  const topStripBg =
    !isParent && activePortalTheme !== 'classic' && themedStripMap[activePortalTheme]
      ? themedStripMap[activePortalTheme]!
      : defaultTopStripBg;

  const portalLabelBn = isSuperAdmin
    ? '👑 সুপার অ্যাডমিন'
    : isAdmin
    ? '🛡️ অ্যাডমিন'
    : isDirector
    ? '🏛️ পরিচালনা পর্ষদ'
    : isPrincipal
    ? '🎓 প্রিন্সিপাল'
    : isTeacher
    ? '👩‍🏫 শিক্ষক পোর্টাল'
    : isParent
    ? '👨‍👧 অভিভাবক পোর্টাল'
    : '🛡️ গেট সিকিউরিটি';

  // 6 Core Clean Pillars
  const pillars: NavPillar[] = getGroupedNavPillars(currentRole, loggedInAccount?.directorId);

  const handleSelectTab = (tabId: string) => {
    onSelectTab(tabId);
    setActiveDropdownPillarId(null);
    setIsSideMenuOpen(false);
  };

  return (
    <>
      <header
        ref={navContainerRef}
        className="bg-white border-b border-amber-200/80 sticky top-0 z-40 shadow-xs w-full print:hidden no-print"
      >
        {/* Role Portal Banner & Instant Role Switcher (Compact with iOS Safe Area) */}
        <div
          className={`${topStripBg} text-white text-xs pb-1 border-b border-black/10`}
          style={{
            paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.25rem)',
          }}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1.5 min-w-0 shrink">
              <span className="font-bold tracking-wide bg-white/15 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] truncate shrink-0">
                {portalLabelBn}
              </span>
              {loggedInAccount && (
                <button
                  type="button"
                  onClick={() => onOpenProfile?.()}
                  className="inline-flex items-center gap-1 text-amber-200 hover:text-white text-[10px] sm:text-[11px] font-semibold truncate cursor-pointer hover:underline transition"
                  title="আমার প্রোফাইল ও পাসওয়ার্ড পরিবর্তন"
                >
                  <span>· {loggedInAccount.nameBn}</span>
                  <span className="hidden sm:inline">({loggedInAccount.roleTitleBn === 'student' ? 'শিক্ষার্থী' : loggedInAccount.roleTitleBn})</span>
                </button>
              )}
              {(isSuperAdmin || isAdmin || isPrincipal || isDirector) && (
                <AcademicYearSelector variant="compact" />
              )}
              {cloudSyncInfo && (
                <span
                  title={cloudSyncInfo.isConnected ? `ক্লাউড ডাটাবেজ সংযুক্ত (সর্বশেষ সিঙ্ক: ${cloudSyncInfo.lastSyncTime})` : 'ক্লাউড অফলাইন মোড'}
                  className={`inline-flex items-center gap-1 text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 shadow-xs border ${
                    cloudSyncInfo.isConnected
                      ? 'bg-emerald-500/30 border-emerald-300/50 text-emerald-100'
                      : 'bg-rose-500/30 border-rose-300/50 text-rose-100'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${cloudSyncInfo.isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`}></span>
                  <span>{cloudSyncInfo.isConnected ? 'ক্লাউড লাইভ' : 'অফলাইন'}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 bg-black/25 px-2 py-0.5 rounded-xl border border-white/10 shrink-0">
              {(isSuperAdmin || isAdmin) && (
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200 cursor-pointer">
                  <span className="hidden sm:inline opacity-80">ভিউ:</span>
                  <select
                    aria-label="রোল পরিবর্তন করুন"
                    value={currentRole}
                    onChange={(e) => onSelectRole(e.target.value as UserRole)}
                    className="bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold rounded-lg px-1.5 py-0.5 outline-none cursor-pointer border border-white/15 transition-colors"
                  >
                    <option value="super_admin" className="text-slate-900 bg-white">সুপার অ্যাডমিন</option>
                    <option value="admin" className="text-slate-900 bg-white">অ্যাডমিন</option>
                    <option value="principal" className="text-slate-900 bg-white">প্রিন্সিপাল</option>
                    <option value="teacher" className="text-slate-900 bg-white">শিক্ষক</option>
                    <option value="parent" className="text-slate-900 bg-white">অভিভাবক</option>
                    <option value="accountant" className="text-slate-900 bg-white">হিসাবরক্ষক</option>
                    <option value="gate_security" className="text-slate-900 bg-white">সিকিউরিটি</option>
                  </select>
                </label>
              )}
              <button
                type="button"
                onClick={() => onSelectTab('public')}
                className="px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-amber-200 text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
              >
                <Globe className="w-2.5 h-2.5 text-amber-300" />
                <span>পাবলিক সাইট</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Clean Top Bar */}
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2.5 sm:gap-4 relative">
          {/* Brand & Logo with Safe Right Boundary */}
          <div className="flex items-center gap-2.5 shrink-0 pr-3 lg:pr-5 border-r border-slate-200/80">
            {/* Hamburger Trigger for Mobile */}
            <button
              type="button"
              onClick={() => setIsSideMenuOpen(true)}
              aria-label="সাইড মেনু খুলুন"
              className={`${
                isMobilePreview ? 'inline-flex' : 'inline-flex lg:hidden'
              } items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/90 shadow-2xs transition-colors shrink-0 cursor-pointer`}
              title="মেনু খুলুন"
            >
              <Menu className="w-4 h-4 text-emerald-800" />
            </button>

            {/* School Logo */}
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-amber-500 to-lime-500 p-0.5 shadow-2xs flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={logoUrl}
                alt="আনন্দ পাঠশালা লোগো"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-[10px] bg-white"
              />
            </div>

            {/* School Title */}
            <div className="shrink-0">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectTab('overview');
                }}
                className="text-xs sm:text-sm lg:text-base font-black tracking-tight text-slate-900 hover:text-emerald-700 transition-colors whitespace-nowrap block leading-tight"
              >
                আনন্দ পাঠশালা
              </a>
              <span className="text-[9px] sm:text-[10px] text-emerald-800 font-bold block tracking-wider uppercase whitespace-nowrap leading-none mt-0.5">
                {isSuperAdmin
                  ? 'সুপার অ্যাডমিন'
                  : isDirector
                  ? 'পরিচালক পোর্টাল'
                  : isPrincipal
                  ? 'অ্যাডমিন পোর্টাল'
                  : isTeacher
                  ? 'শিক্ষক পোর্টাল'
                  : 'অভিভাবক পোর্টাল'}
              </span>
            </div>
          </div>

          {/* Desktop Clean Pillar Navigation Dock (Unified, Responsive, Breathing Room on Both Sides) */}
          <nav
            aria-label="ডেস্কটপ পোর্টাল মেনু"
            className={`${
              isMobilePreview ? 'hidden' : 'hidden lg:flex'
            } flex-1 min-w-0 items-center justify-center px-1 sm:px-2`}
          >
            <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100/90 border border-slate-200/90 shadow-2xs gap-0.5 xl:gap-1 max-w-full overflow-x-auto scrollbar-none">
              {pillars.map((pillar) => {
                const PillarIcon = PILLAR_ICON_MAP[pillar.id] || UserCheck;
                const isPillarActive = pillar.itemIds.includes(currentTab);
                const isDropdownOpen = activeDropdownPillarId === pillar.id;
                const hasSubItems = pillar.items.length > 1;
                const hasChatAlert =
                  (pillar.id === 'pillar_chat' || pillar.defaultTab === 'messages') && directChatUnreadCount > 0;

                return (
                  <div
                    key={pillar.id}
                    className="relative shrink-0"
                    onMouseEnter={() => hasSubItems && setActiveDropdownPillarId(pillar.id)}
                    onMouseLeave={() => setActiveDropdownPillarId(null)}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectTab(pillar.defaultTab)}
                      className={`inline-flex items-center gap-1 xl:gap-1.5 px-2.5 py-1.5 xl:px-3 rounded-xl text-[11px] xl:text-xs font-bold transition-all cursor-pointer whitespace-nowrap select-none ${
                        isPillarActive
                          ? 'bg-slate-900 text-white shadow-xs font-black'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-white/90'
                      }`}
                      title={`${pillar.labelBn} বিভাগ খুলুন`}
                    >
                      <PillarIcon
                        className={`w-3.5 h-3.5 ${
                          isPillarActive ? 'text-amber-400' : pillar.color
                        } shrink-0`}
                      />
                      <span>{pillar.labelBn}</span>
                      {hasChatAlert && (
                        <span className="min-w-[15px] h-[15px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center animate-pulse">
                          {directChatUnreadCount}
                        </span>
                      )}
                      {hasSubItems && (
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdownPillarId(isDropdownOpen ? null : pillar.id);
                          }}
                          className={`p-0.5 rounded transition ${
                            isPillarActive ? 'text-amber-300' : 'text-slate-400 hover:text-slate-600'
                          }`}
                          title="উপ-অপশনসমূহ দেখুন"
                        >
                          <ChevronDown
                            className={`w-3 h-3 transition-transform duration-200 ${
                              isDropdownOpen ? 'rotate-180 text-amber-400' : ''
                            }`}
                          />
                        </span>
                      )}
                    </button>

                    {/* Clean Floating Sub-Items Dropdown */}
                    {hasSubItems && isDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 w-60 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 z-50 animate-fade-in space-y-0.5">
                        <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                          {pillar.labelBn} বিভাগ
                        </div>
                        {pillar.items.map((subItem) => {
                          const isSubActive = currentTab === subItem.id;
                          const subIconConfig = ITEM_ICON_MAP[subItem.id] || {
                            icon: ChevronRight,
                            color: 'text-slate-600',
                          };
                          const SubIcon = subIconConfig.icon;

                          return (
                            <button
                              key={subItem.id}
                              type="button"
                              onClick={() => {
                                handleSelectTab(subItem.id);
                                setActiveDropdownPillarId(null);
                              }}
                              className={`w-full flex items-start gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer ${
                                isSubActive
                                  ? 'bg-emerald-50 text-emerald-950 font-black border border-emerald-200'
                                  : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                  isSubActive
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-slate-100 ' + subIconConfig.color
                                }`}
                              >
                                <SubIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">
                                  {subItem.labelBn}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {subItem.descriptionBn}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Right Header Controls with Safe Left Boundary */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pl-3 lg:pr-1 lg:pl-5 border-l border-slate-200/80">
            {/* User Profile & Password Button (All Portals) */}
            {loggedInAccount && onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="আমার প্রোফাইল"
                className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-950 transition-all shadow-2xs shrink-0 cursor-pointer"
                title="আমার প্রোফাইল দেখুন ও পাসওয়ার্ড পরিবর্তন করুন"
              >
                {loggedInAccount.avatarUrl ? (
                  <img
                    src={loggedInAccount.avatarUrl}
                    alt={loggedInAccount.nameBn}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg object-cover border border-emerald-300 shrink-0 bg-white"
                  />
                ) : (
                  <UserCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                <span className="hidden xl:inline text-[11px] font-black max-w-[90px] truncate">
                  প্রোফাইল
                </span>
              </button>
            )}

            {/* Portal Theme Toggle */}
            <button
              type="button"
              onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
              aria-label="পোর্টাল থিম"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 transition-all shadow-2xs shrink-0 relative group cursor-pointer"
              title={
                isParent
                  ? 'স্টুডেন্ট পোর্টাল থিম নির্বাচন করুন'
                  : isTeacher
                  ? 'শিক্ষক পোর্টাল থিম নির্বাচন করুন'
                  : 'অ্যাডমিন প্যানেল থিম নির্বাচন করুন'
              }
            >
              <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-700" />
              <span
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white shadow-2xs"
                style={{ backgroundColor: activePortalThemeInfo.previewAccent || activeThemeColor }}
              />
            </button>

            {/* FCM Alert Bell */}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="FCM অ্যালার্ট"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-amber-50 hover:bg-amber-100 border border-amber-300 text-slate-800 transition-all shadow-2xs shrink-0 relative group cursor-pointer"
              title="FCM অ্যালার্ট ও নোটিফিকেশন"
            >
              <BellRing className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600" />
              {unreadAlertsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black bg-rose-600 text-white flex items-center justify-center shadow-xs">
                  {unreadAlertsCount}
                </span>
              )}
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={onLogout}
              aria-label="লগআউট"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 transition-all shadow-2xs shrink-0 relative group cursor-pointer"
              title="লগআউট"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Responsive Compact 6-Pillar Row for Tablet & Mobile (<lg) */}
        <nav
          aria-label="মোবাইল স্তম্ভ মেনু"
          className={`${
            isMobilePreview ? 'flex' : 'flex lg:hidden'
          } w-full items-center justify-around px-2 py-1 bg-slate-50 border-t border-slate-200/80 overflow-x-auto`}
        >
          {pillars.map((pillar) => {
            const PillarIcon = PILLAR_ICON_MAP[pillar.id] || UserCheck;
            const isPillarActive = pillar.itemIds.includes(currentTab);
            const hasChatAlert =
              (pillar.id === 'pillar_chat' || pillar.defaultTab === 'messages') && directChatUnreadCount > 0;

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => handleSelectTab(pillar.defaultTab)}
                className={`flex-1 py-1 px-1 rounded-lg text-center transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-[55px] ${
                  isPillarActive
                    ? 'bg-slate-900 text-white font-black shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title={pillar.labelBn}
              >
                <div className="relative">
                  <PillarIcon
                    className={`w-3.5 h-3.5 ${
                      isPillarActive ? 'text-amber-400' : pillar.color
                    }`}
                  />
                  {hasChatAlert && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  )}
                </div>
                <span className="text-[10px] leading-tight truncate">
                  {pillar.shortLabelBn}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Side Menu Drawer for Mobile / Tablet */}
      {isSideMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsSideMenuOpen(false)}
          />

          <div className="relative ml-0 mr-auto w-full max-w-xs bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            {/* Header */}
            <div className={`p-4 ${topStripBg} text-white space-y-3`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-white p-0.5 overflow-hidden">
                    <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm">আনন্দ পাঠশালা</h3>
                    <span className="text-[10px] text-amber-200 font-bold block">
                      {portalLabelBn}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSideMenuOpen(false)}
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {loggedInAccount && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSideMenuOpen(false);
                    onOpenProfile?.();
                  }}
                  className="w-full text-left bg-black/25 hover:bg-black/35 rounded-xl p-2.5 border border-white/15 text-xs transition cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={loggedInAccount.avatarUrl || logoUrl}
                      alt={loggedInAccount.nameBn}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-xl object-cover border border-amber-300/70 shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{loggedInAccount.nameBn}</div>
                      <div className="text-[10px] text-amber-200 truncate">
                        {loggedInAccount.roleTitleBn === 'student' ? 'শিক্ষার্থী / অভিভাবক' : loggedInAccount.roleTitleBn}
                      </div>
                      <div className="text-[9.5px] text-emerald-200 font-bold flex items-center gap-1 mt-0.5">
                        <KeyRound className="w-2.5 h-2.5" />
                        <span>প্রোফাইল ও পাসওয়ার্ড পরিবর্তন</span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-200 shrink-0" />
                </button>
              )}
            </div>

            {/* Hierarchical Grouped Pillar List in Drawer */}
            <div className="p-3 space-y-4 flex-1 overflow-y-auto">
              {pillars.map((pillar) => {
                const PillarIcon = PILLAR_ICON_MAP[pillar.id] || UserCheck;
                const isPillarActive = pillar.itemIds.includes(currentTab);

                return (
                  <div key={pillar.id} className="space-y-1">
                    {/* Pillar Title */}
                    <div className="flex items-center gap-2 px-2 py-1 text-xs font-black text-slate-800 bg-slate-50 rounded-lg border border-slate-100">
                      <PillarIcon className={`w-3.5 h-3.5 ${pillar.color}`} />
                      <span>{pillar.labelBn}</span>
                    </div>

                    {/* Sub-Items */}
                    <div className="space-y-0.5 pl-2">
                      {pillar.items.map((item) => {
                        const isSubActive = currentTab === item.id;
                        const subConfig = ITEM_ICON_MAP[item.id] || {
                          icon: ChevronRight,
                          color: 'text-slate-600',
                        };
                        const SubIcon = subConfig.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectTab(item.id)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-all cursor-pointer ${
                              isSubActive
                                ? 'bg-slate-900 text-white font-bold shadow-xs'
                                : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <SubIcon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSubActive ? 'text-amber-400' : subConfig.color
                                }`}
                              />
                              <span className="truncate">{item.labelBn}</span>
                              {item.id === 'messages' && directChatUnreadCount > 0 && (
                                <span className="bg-rose-600 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
                                  {directChatUnreadCount}
                                </span>
                              )}
                            </div>
                            <ChevronRight
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSubActive ? 'text-amber-300' : 'text-slate-400'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Drawer Footer */}
            <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-2">
              <button
                type="button"
                onClick={() => {
                  handleSelectTab('public');
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-700" />
                <span>পাবলিক ওয়েবসাইটে যান</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লগআউট</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme Picker Modal */}
      {isThemeMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setIsThemeMenuOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-5 border border-purple-200 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-purple-700" />
                <h3 className="font-bold text-sm text-slate-900">
                  {isParent
                    ? 'স্টুডেন্ট পোর্টাল থিম সেটিংস'
                    : isTeacher
                    ? 'শিক্ষক পোর্টাল থিম সেটিংস'
                    : 'অ্যাডমিন প্যানেল থিম সেটিংস'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsThemeMenuOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Public Website Theme Selector (Only visible to Super Admin) */}
            {isSuperAdmin && (
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>🌐 পাবলিক ওয়েবসাইট থিম:</span>
                  <span className="text-[11px] text-amber-600 font-extrabold">
                    {publicTheme === 'theme1'
                      ? 'থিম ১ (ক্লাসিক)'
                      : publicTheme === 'theme2'
                      ? 'থিম ২ (কানন বাগান)'
                      : 'থিম ৩ (তোরণ ক্যাম্পাস)'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPublicTheme('theme1');
                      setStoredPublicWebsiteTheme('theme1');
                      cloudSavePublicWebsiteTheme('theme1');
                    }}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                      publicTheme === 'theme1'
                        ? 'border-amber-500 bg-amber-50 text-slate-950 shadow-xs ring-1 ring-amber-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-black">থিম ১: ক্লাসিক</p>
                      <p className="text-[10px] text-slate-500">ট্রেডিশনাল ক্যাম্পাস</p>
                    </div>
                    {publicTheme === 'theme1' && <Check className="w-4 h-4 text-amber-600 stroke-[3]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPublicTheme('theme2');
                      setStoredPublicWebsiteTheme('theme2');
                      cloudSavePublicWebsiteTheme('theme2');
                    }}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                      publicTheme === 'theme2'
                        ? 'border-emerald-500 bg-emerald-50 text-slate-950 shadow-xs ring-1 ring-emerald-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-black">থিম ২: কানন</p>
                      <p className="text-[10px] text-slate-500">উন্মুক্ত বাগান</p>
                    </div>
                    {publicTheme === 'theme2' && <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPublicTheme('theme3');
                      setStoredPublicWebsiteTheme('theme3');
                      cloudSavePublicWebsiteTheme('theme3');
                    }}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                      publicTheme === 'theme3'
                        ? 'border-amber-500 bg-amber-50 text-slate-950 shadow-xs ring-1 ring-amber-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-black">থিম ৩: তোরণ</p>
                      <p className="text-[10px] text-slate-500">গ্রাম্য তোরণ ফটক</p>
                    </div>
                    {publicTheme === 'theme3' && <Check className="w-4 h-4 text-amber-600 stroke-[3]" />}
                  </button>
                </div>
              </div>
            )}

            {/* Portal Dashboard Themes (Unified 8-Theme Selector for Student, Teacher & Admin Panels) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>
                  {isParent
                    ? `✨ স্টুডেন্ট পোর্টাল থিম নির্বাচন করুন (${STUDENT_PORTAL_THEMES.length}টি):`
                    : isTeacher
                    ? `✨ শিক্ষক পোর্টাল থিম নির্বাচন করুন (${STUDENT_PORTAL_THEMES.length}টি):`
                    : `✨ অ্যাডমিন প্যানেল থিম নির্বাচন করুন (${STUDENT_PORTAL_THEMES.length}টি):`}
                </span>
                <span className="text-[11px] text-emerald-700 font-extrabold">
                  {activePortalThemeInfo.shortNameBn}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STUDENT_PORTAL_THEMES.map((theme) => {
                  const isSelected = activePortalTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        setActivePortalTheme(theme.id);
                        setStoredPortalThemeForRole(currentRole, theme.id);
                        setIsThemeMenuOpen(false);
                      }}
                      className={`p-2.5 rounded-2xl border-2 text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs ring-1 ring-emerald-400/40'
                          : 'border-slate-200 hover:border-purple-300 bg-white text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl bg-gradient-to-br ${theme.previewBg} flex items-center justify-center text-base shrink-0 border border-black/10`}
                        >
                          {theme.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">{theme.shortNameBn}</p>
                          <p className="text-[10px] text-slate-500 truncate">{theme.badgeBn}</p>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-emerald-600 stroke-[3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
