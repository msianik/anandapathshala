import React, { useState, useRef, useEffect, lazy, Suspense } from 'react';
import {
  SchoolClass,
  AdmissionApplication,
  FacebookGalleryItem,
  SchoolProfile,
  LeadershipProfiles,
  SchoolNotice,
  CommitteeDirector,
} from '../types/school';
import {
  SCHOOL_PROFILE,
  PRINCIPAL_AND_DIRECTOR_PROFILES,
  SCHOOL_TEACHERS,
  INITIAL_SCHOOL_NOTICES,
  MANAGEMENT_COMMITTEE,
} from '../data/mockData';
import { sanitizeDirectorsList } from '../utils/schoolLogic';
import {
  CheckCircle2,
  Phone,
  LogIn,
  GraduationCap,
  X,
  Sun,
  Palette,
  ArrowRight,
  BookOpen,
  Heart,
  Sparkles,
  Users,
  Award,
  Image as ImageIcon,
  Bell,
  MapPin,
  Mail,
  Smartphone,
  Navigation,
  Building2,
  Briefcase,
  MessageSquareQuote,
  Quote,
} from 'lucide-react';

const OnlineAdmissionModule = lazy(() =>
  import('./OnlineAdmissionModule').then((m) => ({ default: m.OnlineAdmissionModule }))
);

interface PublicWebsiteTheme2Props {
  onEnterPortal: (tab?: string) => void;
  onOpenLoginModal: () => void;
  onOpenMobileModal?: () => void;
  isMobilePreview?: boolean;
  onAddAdmission: (app: AdmissionApplication) => void;
  logoUrl?: string;
  fbGallery?: FacebookGalleryItem[];
  isLoggedIn?: boolean;
  onAddMultipleGalleryPhotos?: (photos: FacebookGalleryItem[]) => void;
  onDeleteGalleryPhoto?: (photoId: string) => void;
  schoolProfile?: SchoolProfile;
  leadershipProfiles?: LeadershipProfiles;
  notices?: SchoolNotice[];
}

type InteractiveModalType =
  | 'calendar'
  | 'blackboard'
  | 'mastermashai'
  | 'students'
  | 'cottage'
  | 'cultural'
  | 'school_info'
  | 'admission'
  | 'contact'
  | null;

/**
 * Audio cue player: A soft natural wooden chime when clicking any element
 */
function playChimeSound() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880.0, ctx.currentTime + 0.15); // A5

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {}
}

export const PublicWebsiteTheme2: React.FC<PublicWebsiteTheme2Props> = ({
  onOpenLoginModal,
  onOpenMobileModal = () => {},
  logoUrl = '/assets/fb/logo.jpg',
  schoolProfile: propSchoolProfile,
  leadershipProfiles: propLeadershipProfiles,
  notices: propNotices,
}) => {
  const [leadershipProfiles] = useState<LeadershipProfiles>(() => {
    if (propLeadershipProfiles) return propLeadershipProfiles;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_leadership_profiles_v1');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return PRINCIPAL_AND_DIRECTOR_PROFILES;
  });

  const [schoolProfile] = useState<SchoolProfile>(() => {
    if (propSchoolProfile) return propSchoolProfile;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_school_profile_v1');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return SCHOOL_PROFILE;
  });

  const [notices] = useState<SchoolNotice[]>(() => {
    if (propNotices && propNotices.length > 0) return propNotices;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_school_notices_v1');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return INITIAL_SCHOOL_NOTICES;
  });

  const [activeModal, setActiveModal] = useState<InteractiveModalType>(null);
  const [selectedClass] = useState<SchoolClass>('Playgroup');
  const [activeShift, setActiveShift] = useState<'morning' | 'day'>('morning');
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);

  // Management Committee & Board of Directors (synced with Theme 1 / Admin updates)
  const [directorsList, setDirectorsList] = useState<CommitteeDirector[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_management_directors_v10');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return sanitizeDirectorsList(parsed);
        }
      } catch {}
    }
    return sanitizeDirectorsList(MANAGEMENT_COMMITTEE);
  });

  const [viewingDirector, setViewingDirector] = useState<CommitteeDirector | null>(null);

  useEffect(() => {
    const handleSyncDirectors = (e: Event) => {
      const customEv = e as CustomEvent<{ directors?: CommitteeDirector[] }>;
      let nextList: CommitteeDirector[] | null = null;
      if (customEv.detail?.directors) {
        nextList = customEv.detail.directors;
      } else {
        try {
          const stored = localStorage.getItem('ananda_management_directors_v10');
          if (stored) nextList = JSON.parse(stored);
        } catch {}
      }
      if (nextList && Array.isArray(nextList) && nextList.length > 0) {
        setDirectorsList(sanitizeDirectorsList(nextList));
      }
    };
    window.addEventListener('ananda-directors-updated', handleSyncDirectors);
    return () => window.removeEventListener('ananda-directors-updated', handleSyncDirectors);
  }, []);

  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const targetRatio = 1376 / 768;
      const currentRatio = rect.width / rect.height;
      let w = rect.width;
      let h = rect.height;
      if (currentRatio > targetRatio) {
        h = rect.height;
        w = h * targetRatio;
      } else {
        w = rect.width;
        h = w / targetRatio;
      }
      setStageSize({ width: Math.round(w), height: Math.round(h) });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const handleOpenSpot = (spotId: InteractiveModalType) => {
    playChimeSound();
    setActiveModal(spotId);
  };

  const themeNavLinks = [
    {
      id: 'about',
      modalId: 'school_info' as InteractiveModalType,
      label: 'আমাদের সম্পর্কে',
      icon: <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
      colorClass: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200/90 hover:border-emerald-300 shadow-2xs',
      description: 'আনন্দ পাঠশালার মূল লক্ষ্য ও পরিচিতি',
    },
    {
      id: 'governing-body',
      modalId: 'mastermashai' as InteractiveModalType,
      label: 'পরিচালনা পর্ষদ',
      icon: <Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
      colorClass: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200/90 hover:border-amber-300 shadow-2xs',
      description: 'সম্মানিত পরিচালনা পর্ষদ ও পরিচালকবৃন্দ',
    },
    {
      id: 'teachers',
      modalId: 'cottage' as InteractiveModalType,
      label: 'শিক্ষকবৃন্দ',
      icon: <GraduationCap className="w-3.5 h-3.5 text-sky-600 shrink-0" />,
      colorClass: 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200/90 hover:border-sky-300 shadow-2xs',
      description: 'প্রিন্সিপাল, প্রধান শিক্ষক ও শিক্ষক মণ্ডলী',
    },
    {
      id: 'students',
      modalId: 'students' as InteractiveModalType,
      label: 'শিক্ষার্থী',
      icon: <Award className="w-3.5 h-3.5 text-purple-600 shrink-0" />,
      colorClass: 'bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-200/90 hover:border-purple-300 shadow-2xs',
      description: 'কৃতি ও প্রিয় শিক্ষার্থীবৃন্দ',
    },
    {
      id: 'gallery',
      modalId: 'cultural' as InteractiveModalType,
      label: 'গ্যালারি',
      icon: <ImageIcon className="w-3.5 h-3.5 text-pink-600 shrink-0" />,
      colorClass: 'bg-pink-50 hover:bg-pink-100 text-pink-800 border-pink-200/90 hover:border-pink-300 shadow-2xs',
      description: 'আনন্দমুখর স্মৃতি ও উৎসবের রঙিন অ্যালবাম',
    },
    {
      id: 'curriculum',
      modalId: 'blackboard' as InteractiveModalType,
      label: 'পাঠ্যক্রম',
      icon: <BookOpen className="w-3.5 h-3.5 text-teal-600 shrink-0" />,
      colorClass: 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200/90 hover:border-teal-300 shadow-2xs',
      description: 'শ্রেণিভিত্তিক পাঠ্যক্রম ও বয়সসীমা',
    },
    {
      id: 'notice-board',
      modalId: 'calendar' as InteractiveModalType,
      label: 'নোটিশ বোর্ড',
      icon: <Bell className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
      colorClass: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200/90 hover:border-rose-300 shadow-2xs',
      description: 'ডিজিটাল নোটিশ ও প্রাতিষ্ঠানিক বার্তা',
    },
    {
      id: 'contact',
      modalId: 'contact' as InteractiveModalType,
      label: 'যোগাযোগ করুন',
      icon: <Phone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />,
      colorClass: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200/90 hover:border-indigo-300 shadow-2xs',
      description: 'ক্যাম্পাস ঠিকানা ও জরুরি হেল্পলাইন',
    },
  ];

  /**
   * HOTSPOTS FOR ORIGINAL GARDEN DIORAMA:
   * Precisely mapped to the exact 1376x768 painting pixels.
   * Hovering over any object illuminates it with a subtle golden tint.
   * Clicking opens the corresponding modal.
   */
  const hotspots = [
    {
      id: 'calendar',
      nameBn: '📅 একাডেমিক ক্যালেন্ডার ও ছুটির তালিকা',
      modalId: 'calendar' as InteractiveModalType,
      leftPercent: 4.0,
      topPercent: 15.0,
      widthPercent: 10.2,
      heightPercent: 24.0,
    },
    {
      id: 'blackboard',
      nameBn: '📋 ক্লাসরুম চক-বোর্ড (আজকের পাঠ ও নোটিশ)',
      modalId: 'blackboard' as InteractiveModalType,
      leftPercent: 16.6,
      topPercent: 41.4,
      widthPercent: 11.9,
      heightPercent: 25.3,
    },
    {
      id: 'mastermashai',
      nameBn: '👨‍🏫 মাস্টার মশাই (অধ্যক্ষ ও পরিচালনা পর্ষদ)',
      modalId: 'mastermashai' as InteractiveModalType,
      leftPercent: 27.6,
      topPercent: 26.0,
      widthPercent: 10.2,
      heightPercent: 56.0,
    },
    {
      id: 'students',
      nameBn: '🎒 ছোট্ট সোনামণিরা (৫টি শ্রেণী ও শিফট তথ্য)',
      modalId: 'students' as InteractiveModalType,
      leftPercent: 37.8,
      topPercent: 57.3,
      widthPercent: 45.0,
      heightPercent: 37.8,
    },
    {
      id: 'signboard',
      nameBn: '✨ আমাদের সম্পর্কে (আনন্দ পাঠশালা সাইনবোর্ড)',
      modalId: 'school_info' as InteractiveModalType,
      leftPercent: 62.5,
      topPercent: 14.3,
      widthPercent: 23.3,
      heightPercent: 16.3,
    },
    {
      id: 'cottage',
      nameBn: '🏡 শিক্ষক কুটির (শিক্ষকমণ্ডলী ও স্টাফ)',
      modalId: 'cottage' as InteractiveModalType,
      leftPercent: 57.4,
      topPercent: 31.3,
      widthPercent: 38.5,
      heightPercent: 41.7,
    },
    {
      id: 'cultural',
      nameBn: '🌸 ফুলের বাগান (মঙ্গলবারের কালচারাল ডে)',
      modalId: 'cultural' as InteractiveModalType,
      leftPercent: 82.8,
      topPercent: 71.6,
      widthPercent: 17.2,
      heightPercent: 28.4,
    },
  ];

  return (
    <main
      aria-label="আনন্দ পাঠশালা উন্মুক্ত বাগান ডায়োরামা"
      className="relative w-full min-h-[100dvh] bg-slate-950 text-slate-100 font-sans selection:bg-emerald-400 selection:text-slate-950 flex flex-col lg:h-screen lg:overflow-hidden"
    >
      {/* ========================================================================= */}
      {/* 1. MOBILE TOP COMPACT BAR (Only on Mobile/Tablet screens < lg)             */}
      {/* ========================================================================= */}
      <header
        className="lg:hidden sticky top-0 z-30 px-2.5 sm:px-4 py-2 bg-slate-950/95 border-b border-slate-800/90 backdrop-blur-md flex items-center justify-between gap-2 shrink-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl overflow-hidden bg-white/95 p-0.5 border border-emerald-400 shadow-xs shrink-0">
            <img
              src={logoUrl || schoolProfile.logoUrl || '/assets/fb/logo.jpg'}
              alt="আনন্দ পাঠশালা লোগো"
              className="w-full h-full object-cover rounded-lg"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-[13px] sm:text-sm font-black text-white leading-tight truncate">
              {schoolProfile.nameBn || 'আনন্দ পাঠশালা'}
            </h1>
            <span className="block text-[10px] text-emerald-300/90 font-medium truncate">
              কুষ্টিয়া
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenSpot('admission')}
            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 text-[10px] sm:text-[11px] font-black shadow-md flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
          >
            <GraduationCap className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            <span>ভর্তি</span>
          </button>

          <button
            type="button"
            onClick={onOpenMobileModal}
            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 text-emerald-200 text-[10px] sm:text-[11px] font-bold border border-emerald-400/40 flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
            title="মোবাইল অ্যাপ ইনস্টল করুন"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>অ্যাপ</span>
          </button>

          <button
            type="button"
            onClick={onOpenLoginModal}
            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-white text-[10px] sm:text-[11px] font-bold border border-white/20 flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>লগইন</span>
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. THE DIORAMA STAGE (Fullscreen Letterboxed/Pillarboxed 1376:768 Canvas)  */}
      {/* ========================================================================= */}
      <div
        ref={stageContainerRef}
        className="relative w-full aspect-[1376/768] lg:aspect-auto lg:h-full lg:absolute lg:inset-0 overflow-hidden bg-slate-950 select-none shrink-0 flex items-center justify-center shadow-2xl"
      >
        {/* Synchronized 1376:768 Stage: The painting and all hotspots scale 1:1 together */}
        <div
          style={
            stageSize
              ? { width: `${stageSize.width}px`, height: `${stageSize.height}px` }
              : { width: '100%', aspectRatio: '1376 / 768' }
          }
          className="relative shrink-0 max-w-full max-h-full"
        >
          {/* Pristine 1376:768 Painting (100% visible, zero cropping, zero distortion) */}
          <img
            src="/assets/theme2/anandakanon_original_garden.jpg"
            alt="আনন্দ পাঠশালা — উন্মুক্ত কানন ও ফুলের বাগান ডায়োরামা"
            className="w-full h-full block pointer-events-none select-none"
          />

          {/* Interactive Hotspots Over Exact Painting Objects */}
          {hotspots.map((spot) => {
            return (
              <div
                key={spot.id}
                onClick={() => handleOpenSpot(spot.modalId)}
                onMouseEnter={() => setHoveredHotspot(spot.id)}
                onMouseLeave={() => setHoveredHotspot(null)}
                style={{
                  position: 'absolute',
                  left: `${spot.leftPercent}%`,
                  top: `${spot.topPercent}%`,
                  width: `${spot.widthPercent}%`,
                  height: `${spot.heightPercent}%`,
                }}
                className="cursor-pointer z-20 group"
                role="button"
                tabIndex={0}
                aria-label={spot.nameBn}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenSpot(spot.modalId);
                  }
                }}
              >
                {/* Soft golden tint over object on hover (only object illuminates softly, zero rectangular borders or text badges) */}
                <div className="absolute inset-0 rounded-2xl transition-colors duration-200 pointer-events-none group-hover:bg-amber-400/25" />
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. DESKTOP FLOATING CONTROLS (Only on screens >= lg)                      */}
      {/* ========================================================================= */}
      {/* Desktop Top-Left Floating Action Buttons */}
      <div className="hidden lg:flex absolute top-5 left-6 z-40 items-center gap-2">
        <button
          type="button"
          onClick={() => handleOpenSpot('admission')}
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black shadow-xl backdrop-blur-md transition transform hover:scale-105 flex items-center gap-1.5 cursor-pointer border border-emerald-300/60"
        >
          <GraduationCap className="w-4 h-4 text-slate-950" />
          <span>ভর্তি আবেদন</span>
        </button>

        <button
          type="button"
          onClick={onOpenMobileModal}
          className="px-3.5 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white text-sm font-bold border border-emerald-400/40 backdrop-blur-md transition flex items-center gap-1.5 cursor-pointer shadow-xl"
          title="মোবাইল অ্যাপ ইনস্টল করুন"
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
          <span>অ্যাপ</span>
        </button>

        <button
          type="button"
          onClick={onOpenLoginModal}
          className="px-4 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white text-sm font-bold border border-white/20 backdrop-blur-md transition flex items-center gap-1.5 cursor-pointer shadow-xl"
        >
          <LogIn className="w-3.5 h-3.5 text-emerald-400" />
          <span>লগইন</span>
        </button>
      </div>

      {/* Desktop Bottom Floating Quick Dock (Theme 1 Navigation Bar) */}
      <footer className="hidden lg:flex absolute bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] px-4 py-2 rounded-2xl bg-white/95 border border-amber-200/80 backdrop-blur-md shadow-2xl items-center gap-1.5 sm:gap-2 justify-center">
        {themeNavLinks.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleOpenSpot(item.modalId)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-150 whitespace-nowrap flex items-center gap-1.5 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 group active:scale-95 shrink-0 cursor-pointer ${item.colorClass}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </footer>

      {/* ========================================================================= */}
      {/* 4. MOBILE INTERACTIVE EXPLORER PANEL (Only on Mobile/Tablet screens < lg)  */}
      {/* ========================================================================= */}
      <div
        className="lg:hidden flex-1 px-3 sm:px-5 pt-3.5 space-y-3 bg-slate-950"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)' }}
      >
        <div className="flex items-center justify-between text-xs font-bold text-emerald-300/95 px-0.5">
          <span>✨ ফুল বাগান ক্যাম্পাসের যেকোনো অংশে ট্যাপ করুন।</span>
        </div>

        {/* Responsive Touch Cards Grid (2 cols on phone, 4 cols on tablet) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
          {themeNavLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenSpot(item.modalId)}
              className={`p-2.5 sm:p-3 rounded-2xl border text-left transition active:scale-[0.97] shadow-md flex flex-col justify-between min-h-[62px] cursor-pointer ${item.colorClass}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-white/90 shadow-2xs flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <span className="text-xs font-black leading-tight truncate">{item.label}</span>
              </div>
              <p className="text-[10px] opacity-80 mt-1 line-clamp-1">{item.description}</p>
            </button>
          ))}
        </div>

        {/* Mobile Full-Width Admission Action Button */}
        <button
          type="button"
          onClick={() => handleOpenSpot('admission')}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 font-black text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition transform active:scale-[0.98] cursor-pointer"
        >
          <GraduationCap className="w-4 h-4 text-slate-950 shrink-0" />
          <span>অনলাইন ভর্তি আবেদন ফর্ম (২০২৭ শিক্ষাবর্ষ)</span>
        </button>

        {/* Mobile Contact & Map Quick Strip */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 border-t border-slate-800/80 px-0.5">
          <button
            type="button"
            onClick={() => handleOpenSpot('contact')}
            className="flex items-center gap-1.5 text-slate-300 hover:text-emerald-300 font-semibold transition cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>আনন্দ পাঠশালা, কুষ্টিয়া (ম্যাপ দেখুন)</span>
          </button>
          <a
            href={`tel:${schoolProfile.phone || schoolProfile.phoneBn || '01914-057512'}`}
            className="text-emerald-300 font-bold flex items-center gap-1 hover:underline"
          >
            <Phone className="w-3 h-3 shrink-0" />
            <span>{schoolProfile.phoneBn || '০১৯১৪-০৫৭৫১২'}</span>
          </a>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. MODALS (TRIGGERED ON CLICKING ANY ELEMENT)                              */}
      {/* ========================================================================= */}

      {/* MODAL 0: ABOUT US / SCHOOL INFO (আমাদের সম্পর্কে · আনন্দ পাঠশালা প্রতিষ্ঠান পরিচিতি) */}
      {activeModal === 'school_info' && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white p-6 sm:p-8 lg:p-10 shadow-2xl border-2 border-emerald-400/40 max-w-4xl w-full max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            {/* Subtle Ambient Decorative Glows */}
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-300/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-300/20 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-slate-950/60 hover:bg-rose-600 text-white transition backdrop-blur-md border border-white/20 cursor-pointer shadow-lg"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center relative z-10">
              {/* Left Column: Text Info, Logo, Slogan & Admission CTA */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-semibold border border-white/25">
                    <Sparkles className="w-4 h-4 text-amber-200" />
                    <span>আমাদের সম্পর্কে · প্রতিষ্ঠান পরিচিতি</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full text-xs font-semibold border border-amber-300/30">
                    <span>২০২৭ শিক্ষাবর্ষে ভর্তি চলছে</span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 pt-1">
                  <img
                    src={logoUrl || schoolProfile.logoUrl || '/assets/fb/logo.jpg'}
                    alt="আনন্দ পাঠশালা কুষ্টিয়া লোগো"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-white p-1 border-2 border-white/60 shadow-md shrink-0"
                  />
                  <div>
                    <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                      {schoolProfile.nameBn || 'আনন্দ পাঠশালা'}
                    </h2>
                    <p className="text-amber-200 font-bold text-xs sm:text-sm mt-0.5">
                      “{schoolProfile.sloganBn || 'খেলে আনন্দ নিয়ে শিখি'}” — {schoolProfile.taglineBn || 'শিশুর মানবিক ও প্রাক-প্রাথমিক পাঠশালা'}
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-white/95 leading-relaxed font-normal">
                  আনন্দ পাঠশালা (গোশালা, কুষ্টিয়া)—শিশুর আনন্দময় শৈশব ও আধুনিক প্রাক-প্রাথমিক শিক্ষার এক নির্ভরযোগ্য ঠিকানা। শিশুবান্ধব মন্টেসরি পদ্ধতি, সুসজ্জিত ক্লাসরুম, বর্ণিল খেলার প্রাঙ্গণ ও দক্ষ শিক্ষকদের নিবিড় ও স্নেহময় তত্ত্বাবধানে এখানে প্রতিটি শিশু আনন্দের সাথে শেখে ও সুনাগরিক হিসেবে গড়ে ওঠে।
                </p>

                {/* 4 Feature Badges */}
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-medium">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2">
                    <span className="text-lg">🌿</span>
                    <span>উন্মুক্ত কানন প্রাঙ্গণ</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2">
                    <span className="text-lg">🎨</span>
                    <span>মন্টেসরি ও আর্ট ল্যাব</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2">
                    <span className="text-lg">🧸</span>
                    <span>নিরাপদ খেলনা সামগ্রী</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2">
                    <span className="text-lg">👩‍🏫</span>
                    <span>স্নেহময়ী শিক্ষক পরিষদ</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      handleOpenSpot('admission');
                    }}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs sm:text-sm font-black shadow-md transition-all flex items-center gap-2 transform active:scale-95 cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4 text-slate-950" />
                    <span>অনলাইন ভর্তি আবেদন করুন (২০২৭)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Right Column: Official Campus Cover Photo Card */}
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-2xl overflow-hidden border-2 border-white/30 shadow-2xl bg-teal-900/60 backdrop-blur-md">
                  <img
                    src={schoolProfile.coverUrl || '/assets/fb/cover.jpg'}
                    alt="আনন্দ পাঠশালা কুষ্টিয়া ক্যাম্পাসের শিক্ষক ও শিক্ষার্থীবৃন্দ"
                    referrerPolicy="no-referrer"
                    className="w-full h-52 sm:h-60 object-cover"
                  />
                  <div className="p-3 bg-teal-950/80 text-[11px] text-teal-100 font-medium text-center">
                    📍 ১৯/২২, পূর্ণ চন্দ্র লাহিড়ী লেন (গোশালা), কুষ্টিয়া · ফোন: {schoolProfile.phoneBn || '০১৯১৪-০৫৭৫১১'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-center text-xs text-white/90">
                  <span className="font-bold text-amber-200">ক্লাস সময়সূচী: </span>
                  ৩ ঘণ্টার ২টি বিশেষ শিফট (সকাল ও দিবা)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: HANGING ACADEMIC CALENDAR (ঝুলন্ত ক্যালেন্ডার) */}
      {activeModal === 'calendar' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-gradient-to-br from-emerald-50 via-white to-teal-100 text-slate-900 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border-4 border-emerald-600 space-y-5 relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-rose-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 border-b border-emerald-200 pb-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-200 text-emerald-900 flex items-center justify-center text-4xl shadow-inner border border-emerald-300 shrink-0">
                📅
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-black uppercase tracking-wider">
                  একাডেমিক বর্ষ ২০২৬-২৭
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  একাডেমিক ক্যালেন্ডার ও বার্ষিক ছুটির তালিকা
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  আনন্দ পাঠশালার নিয়মিত ক্লাস ও উৎসব-ছুটির দিনপঞ্জি
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-slate-700">
              <div className="p-3.5 rounded-2xl bg-white border border-emerald-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-sm">সাপ্তাহিক ছুটি</p>
                  <p className="text-slate-500 text-[11px]">প্রতি শুক্রবার ও শনিবার পূর্ণ দিবস ছুটি</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-700 font-bold text-xs">
                  সাপ্তাহিক বন্ধ
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-emerald-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-sm">কালচারাল ডে (সাপ্তাহিক)</p>
                  <p className="text-slate-500 text-[11px]">প্রতি মঙ্গলবার শেষ ১ ঘণ্টা গান, আর্ট ও গল্পের আসর</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                  বিশেষ কার্যক্রম
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-emerald-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-sm">গ্রীষ্মকালীন ও শীতকালীন ছুটি</p>
                  <p className="text-slate-500 text-[11px]">সরকারি গেজেট ও বিদ্যালয় পর্ষদের নির্ধারিত সময়ে</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 font-bold text-xs">
                  মৌসুমি ছুটি
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CLASSROOM BLACKBOARD (চক-বোর্ড ও জরুরি নোটিশ) */}
      {activeModal === 'blackboard' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-900 text-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border-4 border-emerald-500 space-y-5 relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-white hover:bg-rose-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-950 text-emerald-300 flex items-center justify-center text-4xl shadow-inner border border-emerald-700 shrink-0">
                📋
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                  দৈনিক ক্লাসরুম চক-বোর্ড
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                  আজকের পাঠ ও জরুরি স্কুল নোটিশ
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  চক-ডাস্টারের স্নেহশীল পাঠ ও সাম্প্রতিক ঘোষণা
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {notices && notices.length > 0 ? (
                notices.slice(0, 4).map((notice, idx) => (
                  <div
                    key={notice.id || idx}
                    className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        {notice.dateBn || 'সাম্প্রতিক'}
                      </span>
                      {notice.priority === 'urgent' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                          জরুরি
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-white">{notice.titleBn}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {notice.bodyBn || notice.titleBn}
                    </p>
                  </div>
                ))
              ) : (
                <div className="p-6 rounded-2xl bg-slate-800 text-center text-xs text-slate-400">
                  বর্তমানে নতুন কোনো নোটিশ নেই।
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
              >
                ঠিক আছে, বুঝতে পেরেছি
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: GOVERNING BODY (থিম ১-এর পূর্ণাঙ্গ পরিচালনা পর্ষদ ও সভাপতির বাণী) */}
      {activeModal === 'mastermashai' && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-slate-900 rounded-3xl max-w-5xl w-full p-5 sm:p-8 shadow-2xl border-2 border-amber-300/90 space-y-6 relative animate-in zoom-in-95 duration-200 max-h-[92dvh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="sticky sm:absolute top-0 sm:top-4 right-0 sm:right-4 float-right z-20 p-2 rounded-full bg-slate-900 text-white hover:bg-rose-600 transition cursor-pointer shadow-md"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Section Header (Exact Theme 1 Governing Body Header) */}
            <div className="border-b border-slate-100 pb-4 pr-10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                    <Building2 className="w-3.5 h-3.5 text-amber-700" />
                    <span>প্রাতিষ্ঠানিক প্রশাসন ও নীতিনির্ধারণ</span>
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
                  <Users className="w-6 h-6 text-amber-600 shrink-0" />
                  <span>প্রতিষ্ঠান পরিচালনা পর্ষদ ও দিকনির্দেশনা (Governing Body)</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
                  আনন্দ পাঠশালা কুষ্টিয়ার সার্বিক নীতি নির্ধারণ, প্রাতিষ্ঠানিক উৎকর্ষ, শিশু অধিকার ও আধুনিক শিশুবান্ধব মন্টেসরি শিক্ষা নিশ্চিতকরণে নিবেদিতপ্রাণ সম্মানিত পরিচালনা পর্ষদ
                </p>
              </div>
            </div>

            {/* Board of Directors Presentation: Chairman on Top, Fellow Directors in Grid Below */}
            <div className="space-y-6">
              {/* Chairman / President Message */}
              {(() => {
                const chairman = directorsList.find((d) => d.isChairman) || directorsList[0];
                if (!chairman) return null;
                return (
                  <div className="bg-gradient-to-br from-amber-500/10 via-amber-50/70 to-orange-50/40 rounded-3xl border border-amber-300/90 p-5 sm:p-6 shadow-xs">
                    <div className="flex flex-col md:flex-row items-start gap-5">
                      {/* Chairman Avatar & Bio */}
                      <div className="flex sm:flex-col items-center sm:items-start gap-4 shrink-0 w-full md:w-60 border-b md:border-b-0 md:border-r border-amber-200/80 pb-4 md:pb-0 md:pr-5">
                        <div className="relative shrink-0">
                          <img
                            src={chairman.photoUrl || logoUrl}
                            alt={chairman.nameBn}
                            referrerPolicy="no-referrer"
                            className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl object-cover border-2 border-amber-500 shadow-md bg-white p-0.5"
                          />
                          <span className="absolute -top-2 -right-2 bg-amber-600 text-white text-[9.5px] font-black px-2 py-0.5 rounded-full shadow-xs">
                            👑 সভাপতি
                          </span>
                        </div>

                        <div className="space-y-1 min-w-0">
                          <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-200/80 text-amber-950 border border-amber-300">
                            {chairman.roleBn}
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                            {chairman.nameBn}
                          </h3>
                          <p className="text-xs font-semibold text-slate-600">
                            {chairman.nameEn}
                          </p>
                          {chairman.professionBn && (
                            <p className="text-[11px] text-amber-900 font-medium flex items-center gap-1 pt-0.5">
                              <Briefcase className="w-3 h-3 text-amber-700 shrink-0" />
                              <span>{chairman.professionBn}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Chairman Message Body */}
                      <div className="space-y-3.5 flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3 border-b border-amber-200/70 pb-2.5">
                          <div className="flex items-center gap-2">
                            <MessageSquareQuote className="w-5 h-5 text-amber-600 shrink-0" />
                            <h4 className="text-sm sm:text-base font-black text-amber-950">
                              {chairman.roleBn} এর অফিসিয়াল বাণী ও দিকনির্দেশনা
                            </h4>
                          </div>
                          <Quote className="w-5 h-5 text-amber-400 shrink-0 opacity-70" />
                        </div>

                        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium bg-white/80 p-4 rounded-2xl border border-amber-200/80 shadow-2xs">
                          “{chairman.messageBn}”
                        </p>

                        {chairman.messageEn && (
                          <p className="text-xs text-slate-600 italic leading-relaxed px-1">
                            &quot;{chairman.messageEn}&quot;
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
                          <div className="flex items-center gap-4 flex-wrap">
                            {chairman.phone && (
                              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                                <Phone className="w-3.5 h-3.5 text-amber-600" />
                                <span>{chairman.phone}</span>
                              </div>
                            )}
                            {chairman.email && (
                              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                                <Mail className="w-3.5 h-3.5 text-amber-600" />
                                <span>{chairman.email}</span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setViewingDirector(chairman)}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white rounded-xl text-xs font-bold transition shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>পূর্ণাঙ্গ বিবরণ ও বাণী দেখুন</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Board Directors & Member Secretary Grid (বাকি ৪ জন পরিচালক) */}
              <div className="space-y-3">
                <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600" />
                  <span>পরিচালনা পর্ষদের সম্মানিত পরিচালক ও সদস্য সচিববৃন্দ</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  {directorsList
                    .filter((d) => !d.isChairman)
                    .sort((a, b) => (a.order || 0) - (b.order || 0))
                    .map((director) => (
                      <div
                        key={director.id}
                        onClick={() => setViewingDirector(director)}
                        className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-amber-300 cursor-pointer group bg-gradient-to-b from-slate-50/40 to-white"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-lg border ${
                                director.isManagingDirector
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : director.roleBn?.includes('প্রতিষ্ঠাতা')
                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                  : director.roleBn?.includes('সদস্য সচিব')
                                  ? 'bg-blue-100 text-blue-900 border-blue-300'
                                  : 'bg-slate-100 text-slate-800 border-slate-200'
                              }`}
                            >
                              {director.roleBn}
                            </span>
                          </div>

                          <div className="flex items-start gap-3">
                            <img
                              src={director.photoUrl || logoUrl}
                              alt={director.nameBn}
                              referrerPolicy="no-referrer"
                              className="w-14 h-18 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0 bg-slate-100"
                            />
                            <div className="min-w-0 space-y-0.5">
                              <h4 className="text-sm font-black text-slate-900 group-hover:text-amber-800 transition-colors leading-snug">
                                {director.nameBn}
                              </h4>
                              <p className="text-[11px] font-semibold text-slate-500 truncate">
                                {director.nameEn}
                              </p>
                              {director.professionBn && (
                                <p className="text-[10.5px] text-slate-600 font-medium truncate pt-0.5">
                                  {director.professionBn}
                                </p>
                              )}
                            </div>
                          </div>

                          {director.messageBn && (
                            <div className="text-xs text-slate-600 bg-amber-50/40 p-2.5 rounded-xl border border-amber-100/80 leading-relaxed line-clamp-3">
                              “{director.messageBn}”
                            </div>
                          )}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 text-slate-500 min-w-0">
                            {director.phone && (
                              <span className="text-[11px] font-semibold flex items-center gap-1 truncate">
                                <Phone className="w-3 h-3 text-amber-600 shrink-0" />
                                <span className="truncate">{director.phone}</span>
                              </span>
                            )}
                          </div>

                          <span className="text-amber-700 font-bold group-hover:underline inline-flex items-center gap-0.5 shrink-0">
                            <span>বাণী পড়ুন</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIRECTOR DETAIL & SPEECH SUB-MODAL (পরিচালকের পূর্ণাঙ্গ বাণী ও প্রোফাইল) */}
      {viewingDirector && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingDirector(null)}
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-slate-900 rounded-3xl max-w-xl w-full p-5 sm:p-7 space-y-5 shadow-2xl border border-amber-200 my-4 max-h-[90dvh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={viewingDirector.photoUrl || logoUrl}
                  alt={viewingDirector.nameBn}
                  referrerPolicy="no-referrer"
                  className="w-16 h-20 rounded-2xl object-cover border-2 border-amber-500 shadow-sm shrink-0 bg-white"
                />
                <div className="space-y-0.5">
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                    {viewingDirector.roleBn}
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900">
                    {viewingDirector.nameBn}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {viewingDirector.nameEn}
                  </p>
                  {viewingDirector.professionBn && (
                    <p className="text-xs text-amber-900 font-medium">
                      {viewingDirector.professionBn}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingDirector(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Meta Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              {viewingDirector.phone && (
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">মোবাইল</span>
                  <span className="font-bold text-slate-800">{viewingDirector.phone}</span>
                </div>
              )}
              {viewingDirector.email && (
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">ইমেইল</span>
                  <span className="font-bold text-slate-800 truncate block">{viewingDirector.email}</span>
                </div>
              )}
              {viewingDirector.addressBn && (
                <div className="sm:col-span-2">
                  <span className="text-[10px] text-slate-400 font-bold block">ঠিকানা / এলাকা</span>
                  <span className="font-bold text-slate-800">{viewingDirector.addressBn}</span>
                </div>
              )}
            </div>

            {/* Official Message */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Quote className="w-5 h-5 text-amber-600" />
                <h4 className="text-sm font-black text-slate-900">
                  পরিচালকের দিকনির্দেশনা ও শুভবার্তা (Official Message)
                </h4>
              </div>
              <div className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-amber-50/60 p-4 rounded-2xl border border-amber-200/80 font-medium whitespace-pre-line">
                “{viewingDirector.messageBn || 'আনন্দ পাঠশালার সাথে শিশুদের ভবিষ্যৎ হোক আলোকোজ্জ্বল।'}”
              </div>
              {viewingDirector.messageEn && (
                <p className="text-xs text-slate-500 italic leading-relaxed pt-1">
                  &quot;{viewingDirector.messageEn}&quot;
                </p>
              )}
            </div>

            {/* Modal Bottom Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500 font-medium">
                আনন্দ পাঠশালা পরিচালনা পর্ষদ · গোশালা, কুষ্টিয়া
              </div>
              <button
                type="button"
                onClick={() => setViewingDirector(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: STUDENTS (ছোট্ট সোনামণিরা ও শিফট তথ্য) */}
      {activeModal === 'students' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white text-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-4 border-emerald-500 space-y-5 relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-rose-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 border-b pb-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-4xl shadow-inner border border-emerald-200 shrink-0">
                🎒
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                  প্রাক-প্রাথমিক ও প্রাথমিক
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  ৫টি শ্রেণী ও ৩ ঘণ্টার বৈজ্ঞানিক শিফট
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  প্লে-গ্রুপ থেকে দ্বিতীয় শ্রেণী পর্যন্ত স্বল্পদৈর্ঘ্য চাপমুক্ত শিফট
                </p>
              </div>
            </div>

            {/* Shift Switcher */}
            <div className="flex items-center justify-center gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveShift('morning')}
                className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeShift === 'morning'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-600" />
                <span>মর্নিং শিফট (সকাল ৮:০০ - ১১:০০)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveShift('day')}
                className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeShift === 'day'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-4 h-4 text-sky-200" />
                <span>ডে শিফট (সকাল ১১:১৫ - দুপুর ২:১৫)</span>
              </button>
            </div>

            {/* Shift Highlights */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {activeShift === 'morning'
                    ? 'মর্নিং শিফট বৈশিষ্ট্য: প্রাতঃকালীন সতেজ মন, প্লে ও নার্সারির বিশেষ যত্ন'
                    : 'ডে শিফট বৈশিষ্ট্য: কেজি ও প্রাথমিক শ্রেণীর শিশুদের পূর্ণ একাগ্রতা ও নিয়মিত অনুশীলন'}
                </span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                প্রতিটি ক্লাস মাত্র ৩ ঘণ্টা, যাতে শিশুর মানসিক ক্লান্তি না আসে এবং বাড়ির বাইরে আনন্দময় পরিবেশ উপভোগ করতে পারে।
              </p>
            </div>

            {/* 5 Classes Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {['Playgroup', 'Nursery', 'KG', 'Class 1', 'Class 2'].map((cls) => (
                <div
                  key={cls}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 hover:border-emerald-400 transition"
                >
                  <p className="font-black text-slate-900">{cls}</p>
                  <p className="text-slate-500 text-[11px]">বয়স ৩-৮ বছর • আসন সীমিত</p>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  handleOpenSpot('admission');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
              >
                <GraduationCap className="w-4 h-4 text-slate-950" />
                <span>ভর্তি ফরম পূরণ করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: COTTAGE (শিক্ষক কুটির ও শিক্ষকমণ্ডলী) */}
      {activeModal === 'cottage' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white text-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-4 border-teal-500 space-y-5 relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-rose-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 border-b pb-4">
              <div className="w-16 h-16 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center text-4xl shadow-inner border border-teal-200 shrink-0">
                🏡
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black uppercase tracking-wider">
                  শিক্ষক কুটির
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  স্নেহময়ী শিক্ষক ও শিক্ষিকাবৃন্দ
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  আনন্দ পাঠশালার নিবেদিতপ্রাণ শিক্ষক পরিবারের সাথে পরিচিত হোন
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SCHOOL_TEACHERS.slice(0, 6).map((teacher) => (
                <div
                  key={teacher.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-teal-100 text-teal-900 flex items-center justify-center font-bold text-base shrink-0 border border-teal-200">
                    {teacher.nameBn?.charAt(0) || 'শ'}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">
                      {teacher.nameBn}
                    </h4>
                    <p className="text-[10px] text-teal-700 font-semibold truncate">
                      {teacher.designationBn}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {teacher.subjectBn || 'প্রাক-প্রাথমিক পাঠদান'}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: CULTURAL DAY (ফুলের বাগান ও কালচারাল ডে) */}
      {activeModal === 'cultural' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-gradient-to-br from-rose-50 via-white to-pink-100 text-slate-900 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border-4 border-rose-500 space-y-5 relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-rose-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 border-b border-rose-200 pb-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-200 text-rose-900 flex items-center justify-center text-4xl shadow-inner border border-rose-300 shrink-0">
                🌸
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-200 text-rose-900 text-[10px] font-black uppercase tracking-wider">
                  সাপ্তাহিক আনন্দ উৎসব
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  প্রতি মঙ্গলবারের কালচারাল ডে
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  সঙ্গীত, কবিতা আবৃত্তি, চিত্রাঙ্কন ও শিশু নাট্যাভিনয়
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-rose-200 space-y-2 shadow-xs text-xs text-slate-700 leading-relaxed">
              <p>
                আনন্দ পাঠশালায় প্রতিটি শিশুর ভেতরের সুপ্ত প্রতিভা বিকাশ করতে প্রতি মঙ্গলবার শেষ ১ ঘণ্টা আয়োজন করা হয় কালচারাল ডে। এখানে নেই কোনো প্রতিযোগিতার চাপ, আছে শুধুই আনন্দ ও ভালোবাসার প্রকাশ।
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-3.5 rounded-2xl border border-rose-200 space-y-1">
                <p className="font-black text-slate-900">🎨 চিত্রাঙ্কন ও ক্রাফট</p>
                <p className="text-slate-600 text-[11px]">প্যাস্টেল ও মাটির কাজ</p>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-rose-200 space-y-1">
                <p className="font-black text-slate-900">🎵 ছড়া গান ও আবৃত্তি</p>
                <p className="text-slate-600 text-[11px]">সুরে সুরে আনন্দময় পাঠ</p>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-rose-200 space-y-1">
                <p className="font-black text-slate-900">🎭 শিশু অভিনয় ও গল্প</p>
                <p className="text-slate-600 text-[11px]">চরিত্র রূপায়নে সাহস তৈরি</p>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-rose-200 space-y-1">
                <p className="font-black text-slate-900">🤸 খেলাধুলা ও যোগব্যায়াম</p>
                <p className="text-slate-600 text-[11px]">শারীরিক সুস্থতা ও আনন্দ</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}

      {/* MODAL 7: ONLINE ADMISSION FORM (ভর্তি আবেদন ফর্ম) */}
      {activeModal === 'admission' && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white text-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-4 border-emerald-500 space-y-5 relative animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-white hover:bg-rose-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b pb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                আনন্দ পাঠশালা • অনলাইন ভর্তি আবেদন
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                সন্তানের ভর্তি ফরম পূরণ করুন (২০২৬ - ২০২৭)
              </h3>
            </div>

            <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">ফরম লোড হচ্ছে...</div>}>
              <OnlineAdmissionModule
                currentRole="public"
                isPublicMode={true}
                initialClass={selectedClass}
                onClosePublicModal={() => setActiveModal(null)}
              />
            </Suspense>
          </div>
        </div>
      )}
      {/* MODAL 8: CONTACT US & CAMPUS MAP (যোগাযোগ ও ক্যাম্পাস লোকেশন) */}
      {activeModal === 'contact' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white text-slate-900 rounded-3xl max-w-xl w-full p-5 sm:p-7 shadow-2xl border-4 border-indigo-500 space-y-4 relative animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-rose-500 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-indigo-100 pb-3.5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-inner shrink-0">
                <MapPin className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900">
                  যোগাযোগ ও ক্যাম্পাস লোকেশন
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {schoolProfile.nameBn || 'আনন্দ পাঠশালা'} • কুষ্টিয়া, বাংলাদেশ
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-2.5 text-xs leading-relaxed text-slate-700">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800">ক্যাম্পাস ঠিকানা: </span>
                  <span>{schoolProfile.addressBn || '১৯/২২, পূর্ণ চন্দ্র লাহিড়ী লেন (গোশালা), কুষ্টিয়া'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="font-bold text-slate-800">মোবাইল হেল্পলাইন:</span>
                <a href={`tel:${schoolProfile.phone || schoolProfile.phoneBn || '01914-057512'}`} className="text-indigo-600 font-black hover:underline">
                  {schoolProfile.phoneBn || '০১৯১৪-০৫৭৫১২'}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="font-bold text-slate-800">অফিসিয়াল ইমেইল:</span>
                <span>{schoolProfile.email || 'info@anandapathshala.edu.bd'}</span>
              </div>
            </div>

            {/* Harmonized Campus Google Map */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ক্যাম্পাস গুগল ম্যাপ</span>
                </span>
                <a
                  href="https://maps.app.goo.gl/8gZ961YjF2cpwd2D8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                >
                  <span>গুগল ম্যাপে বড় করে দেখুন</span>
                  <ArrowRight className="w-3 h-3" />
                </a>
              </div>
              <div className="rounded-2xl overflow-hidden border-2 border-indigo-100 h-52 sm:h-56 bg-slate-100 shadow-inner">
                <iframe
                  title="আনন্দ পাঠশালা (Ananda Pathshala) — কুষ্টিয়া"
                  src="https://maps.google.com/maps?q=23.9074366,89.1256005+(%E0%A6%86%E0%A6%A8%E0%A6%A8%E0%A7%8D%E0%A6%A6+%E0%A6%AA%E0%A6%BE%E0%A6%A0%E0%A6%B6%E0%A6%BE%E0%A6%B2%E0%A6%BE)&hl=bn&z=18&ie=UTF8&iwloc=B&output=embed"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=23.9074366,89.1256005"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4 text-white" />
                <span>ম্যাপে দিকনির্দেশনা</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  handleOpenSpot('admission');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-xs sm:text-sm shadow-md hover:from-emerald-600 hover:to-teal-700 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <GraduationCap className="w-4 h-4 text-white" />
                <span>অনলাইন ভর্তি আবেদন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
