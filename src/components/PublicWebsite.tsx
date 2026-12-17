import React, { useState, useEffect, lazy, Suspense } from 'react';
import {
  SchoolClass,
  SchoolShift,
  AdmissionApplication,
  FacebookGalleryItem,
  TeacherMember,
  CommitteeDirector,
  SchoolProfile,
  LeadershipProfiles,
  SchoolNotice,
} from '../types/school';
import {
  SCHOOL_PROFILE,
  PRINCIPAL_AND_DIRECTOR_PROFILES,
  SCHOOL_TEACHERS,
  MANAGEMENT_COMMITTEE,
  BEST_STUDENTS_BIDDALAY,
  INITIAL_SCHOOL_NOTICES,
} from '../data/mockData';
import { ALL_SCHOOL_CLASSES, sanitizeDirectorsList } from '../utils/publicHelpers';
import {
  Sparkles,
  ShieldCheck,
  Heart,
  BookOpen,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  Send,
  Star,
  ArrowRight,
  ExternalLink,
  LogIn,
  GraduationCap,
  Award,
  Users,
  Quote,
  Facebook,
  LayoutDashboard,
  Bell,
  X,
  Menu,
  Printer,
  Share2,
  MessageSquareQuote,
  Building2,
  Briefcase,
  ArrowUp,
  Globe,
  Image as ImageIcon,
  Smartphone,
} from 'lucide-react';
import { HomeCarousel } from './HomeCarousel';
import { NoticeBoard, NoticeTicker } from './NoticeBoard';
import { PublicStatsBar } from './PublicStatsBar';
import { AdmissionAgeCalculator } from './AdmissionAgeCalculator';
import { ParentTestimonials } from './ParentTestimonials';
import { PhotoGallery } from './PhotoGallery';
import { resolveTeacherPhotoUrl } from './OfficialTeacherIdCard';
const OnlineAdmissionModule = lazy(() => import('./OnlineAdmissionModule').then(m => ({ default: m.OnlineAdmissionModule })));

interface PublicWebsiteProps {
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

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  onEnterPortal,
  onOpenLoginModal,
  onOpenMobileModal = () => {},
  isMobilePreview = false,
  onAddAdmission,
  logoUrl = '/assets/fb/logo.jpg',
  fbGallery = [],
  isLoggedIn = false,
  onAddMultipleGalleryPhotos,
  onDeleteGalleryPhoto,
  schoolProfile: propSchoolProfile,
  leadershipProfiles: propLeadershipProfiles,
  notices: propNotices,
}) => {
  const [leadershipProfiles, setLeadershipProfiles] = useState<LeadershipProfiles>(() => {
    if (propLeadershipProfiles) return propLeadershipProfiles;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_leadership_profiles_v1');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return PRINCIPAL_AND_DIRECTOR_PROFILES;
  });

  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(() => {
    if (propSchoolProfile) return propSchoolProfile;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_school_profile_v1');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return SCHOOL_PROFILE;
  });

  const [notices, setNotices] = useState<SchoolNotice[]>(() => {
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

  const [selectedNoticeForModal, setSelectedNoticeForModal] = useState<SchoolNotice | null>(null);

  // Sync props if provided
  useEffect(() => {
    if (propLeadershipProfiles) setLeadershipProfiles(propLeadershipProfiles);
  }, [propLeadershipProfiles]);

  useEffect(() => {
    if (propSchoolProfile) setSchoolProfile(propSchoolProfile);
  }, [propSchoolProfile]);

  useEffect(() => {
    if (propNotices && propNotices.length > 0) setNotices(propNotices);
  }, [propNotices]);

  // Real-time custom event sync
  useEffect(() => {
    const handleSync = (e: Event) => {
      const customEv = e as CustomEvent<{
        schoolProfile?: SchoolProfile;
        leadershipProfiles?: LeadershipProfiles;
      }>;
      if (customEv.detail?.schoolProfile) {
        setSchoolProfile(customEv.detail.schoolProfile);
      }
      if (customEv.detail?.leadershipProfiles) {
        setLeadershipProfiles(customEv.detail.leadershipProfiles);
      }
    };
    window.addEventListener('school-profile-updated', handleSync);
    return () => window.removeEventListener('school-profile-updated', handleSync);
  }, []);

  useEffect(() => {
    const handleNoticesSync = (e: Event) => {
      const customEv = e as CustomEvent<{ notices?: SchoolNotice[] }>;
      if (customEv.detail?.notices) {
        setNotices(customEv.detail.notices);
      } else {
        try {
          const stored = localStorage.getItem('ananda_school_notices_v1');
          if (stored) setNotices(JSON.parse(stored));
        } catch {}
      }
    };
    window.addEventListener('ananda-notices-updated', handleNoticesSync);
    return () => window.removeEventListener('ananda-notices-updated', handleNoticesSync);
  }, []);

  const [teachersList, setTeachersList] = useState<TeacherMember[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ananda_teachers_list_v1');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return SCHOOL_TEACHERS;
  });

  // Dedicated Management Committee & Board of Directors State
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

  // Sync directors & teachers across tabs and admin updates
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

  useEffect(() => {
    const handleSyncTeachers = (e: Event) => {
      const customEv = e as CustomEvent<{ teachers?: TeacherMember[] }>;
      if (customEv.detail?.teachers) {
        setTeachersList(customEv.detail.teachers);
      } else {
        try {
          const stored = localStorage.getItem('ananda_teachers_list_v1');
          if (stored) setTeachersList(JSON.parse(stored));
        } catch {}
      }
    };
    window.addEventListener('ananda-teachers-updated', handleSyncTeachers);
    return () => window.removeEventListener('ananda-teachers-updated', handleSyncTeachers);
  }, []);

  const [applicantNameBn, setApplicantNameBn] = useState('');
  const [applicantNameEn, setApplicantNameEn] = useState('');
  const [dob, setDob] = useState('2023-01-01');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [applyingClass, setApplyingClass] = useState<SchoolClass>('HateKhori');
  const [preferredShift, setPreferredShift] = useState<SchoolShift>('morning');
  const [bloodGroup, setBloodGroup] = useState<string>('');
  const [fatherNameBn, setFatherNameBn] = useState('');
  const [motherNameBn, setMotherNameBn] = useState('');
  const [guardianNameBn, setGuardianNameBn] = useState('');
  const [guardianRelationBn, setGuardianRelationBn] = useState('পিতা');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [addressBn, setAddressBn] = useState('');
  const [previousSchoolBn, setPreviousSchoolBn] = useState('');
  const [specialNotesBn, setSpecialNotesBn] = useState('');
  const [submittedApp, setSubmittedApp] = useState<AdmissionApplication | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isAdmissionFormOpen, setIsAdmissionFormOpen] = useState<boolean>(false);
  const [isPublicAdmissionModalOpen, setIsPublicAdmissionModalOpen] = useState<boolean>(false);

  const handleNavClick = (href: string) => {
    setIsMobileMenuOpen(false);
    const targetId = href.replace('#', '');
    if (targetId === 'apply') {
      setIsAdmissionFormOpen(true);
    }
    setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 250);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll and listen for Escape key when mobile menu drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsMobileMenuOpen(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isMobileMenuOpen]);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filter out the Principal and Head Teacher from the faculty roster grid, as they are already prominently highlighted in the leadership section right above
  const generalFacultyList = teachersList.filter(
    (teacher) =>
      teacher.id !== 'tch-1' &&
      teacher.id !== 'tch-2' &&
      !teacher.isHeadTeacher &&
      teacher.staffCategory !== 'principal'
  );

  const handleSubmitAdmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantNameBn.trim()) {
      setFormError('অনুগ্রহ করে শিশুর পূর্ণ নাম (বাংলায়) লিখুন।');
      return;
    }
    if (!fatherNameBn.trim()) {
      setFormError('অনুগ্রহ করে শিশুর বাবার নাম লিখুন।');
      return;
    }
    if (!motherNameBn.trim()) {
      setFormError('অনুগ্রহ করে শিশুর মায়ের নাম লিখুন।');
      return;
    }
    const finalGuardian = guardianNameBn.trim() || fatherNameBn.trim() || motherNameBn.trim();
    if (!finalGuardian) {
      setFormError('অনুগ্রহ করে অভিভাবকের নাম লিখুন।');
      return;
    }
    if (!guardianPhone.trim()) {
      setFormError('অনুগ্রহ করে অভিভাবকের সক্রিয় মোবাইল নম্বর লিখুন।');
      return;
    }
    if (!addressBn.trim()) {
      setFormError('অনুগ্রহ করে বর্তমান বাসস্থান/ঠিকানা লিখুন।');
      return;
    }
    setFormError(null);

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newApp: AdmissionApplication = {
      id: `AP-2027-${randomNum}`,
      applicantNameBn: applicantNameBn.trim(),
      applicantNameEn: applicantNameEn.trim() || applicantNameBn.trim(),
      dateOfBirth: dob,
      gender,
      applyingClass,
      preferredShift,
      fatherNameBn: fatherNameBn.trim(),
      motherNameBn: motherNameBn.trim(),
      guardianNameBn: finalGuardian,
      guardianRelationBn: guardianRelationBn.trim() || 'পিতা',
      guardianPhone: guardianPhone.trim(),
      email: guardianEmail.trim() || undefined,
      addressBn: addressBn.trim(),
      bloodGroup: bloodGroup.trim() || undefined,
      sessionYear: '২০২৭',
      previousSchoolBn: previousSchoolBn.trim() || undefined,
      specialNotesBn: specialNotesBn.trim() || undefined,
      submittedAt: 'আজ, ০৮ নভেম্বর ২০২৬',
      status: 'pending',
    };

    void import('../utils/admissionLogic').then(({ submitNewAdmissionApplication }) =>
      submitNewAdmissionApplication({
        studentNameBn: applicantNameBn.trim(),
        studentNameEn: applicantNameEn.trim() || applicantNameBn.trim(),
        dateOfBirth: dob,
        gender,
        bloodGroup: bloodGroup.trim() || undefined,
        applyingClass,
        preferredShift,
        fatherNameBn: fatherNameBn.trim(),
        fatherPhone: guardianPhone.trim(),
        fatherOccupation: '',
        motherNameBn: motherNameBn.trim(),
        motherPhone: guardianPhone.trim(),
        motherOccupation: '',
        presentAddressBn: addressBn.trim(),
        previousSchoolBn: previousSchoolBn.trim() || undefined,
        emergencyContact: guardianPhone.trim(),
      })
    );

    onAddAdmission(newApp);
    setSubmittedApp(newApp);
  };

  const publicNavLinks = [
    {
      href: '#about',
      label: 'আমাদের সম্পর্কে',
      icon: <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
      colorClass: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200/90 hover:border-emerald-300 shadow-2xs',
      description: 'আনন্দ পাঠশালার মূল লক্ষ্য ও পরিচিতি',
    },
    {
      href: '#governing-body',
      label: 'পরিচালনা পর্ষদ',
      icon: <Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
      colorClass: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200/90 hover:border-amber-300 shadow-2xs',
      description: 'সম্মানিত পরিচালনা পর্ষদ ও পরিচালকবৃন্দ',
    },
    {
      href: '#teachers',
      label: 'শিক্ষকবৃন্দ',
      icon: <GraduationCap className="w-3.5 h-3.5 text-sky-600 shrink-0" />,
      colorClass: 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200/90 hover:border-sky-300 shadow-2xs',
      description: 'প্রিন্সিপাল, প্রধান শিক্ষক ও শিক্ষক মণ্ডলী',
    },
    {
      href: '#students',
      label: 'শিক্ষার্থী',
      icon: <Award className="w-3.5 h-3.5 text-purple-600 shrink-0" />,
      colorClass: 'bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-200/90 hover:border-purple-300 shadow-2xs',
      description: 'কৃতি ও প্রিয় শিক্ষার্থীবৃন্দ',
    },
    {
      href: '#gallery',
      label: 'গ্যালারি',
      icon: <ImageIcon className="w-3.5 h-3.5 text-pink-600 shrink-0" />,
      colorClass: 'bg-pink-50 hover:bg-pink-100 text-pink-800 border-pink-200/90 hover:border-pink-300 shadow-2xs',
      description: 'আনন্দমুখর স্মৃতি ও উৎসবের রঙিন অ্যালবাম',
    },
    {
      href: '#curriculum',
      label: 'পাঠ্যক্রম',
      icon: <BookOpen className="w-3.5 h-3.5 text-teal-600 shrink-0" />,
      colorClass: 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200/90 hover:border-teal-300 shadow-2xs',
      description: 'শ্রেণিভিত্তিক পাঠ্যক্রম ও বয়সসীমা',
    },
    {
      href: '#notice-board',
      label: 'নোটিশ বোর্ড',
      icon: <Bell className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
      colorClass: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200/90 hover:border-rose-300 shadow-2xs',
      description: 'ডিজিটাল নোটিশ ও প্রাতিষ্ঠানিক বার্তা',
    },
    {
      href: '#contact',
      label: 'যোগাযোগ করুন',
      icon: <Phone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />,
      colorClass: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200/90 hover:border-indigo-300 shadow-2xs',
      description: 'ক্যাম্পাস ঠিকানা ও জরুরি হেল্পলাইন',
    },
  ];

  return (
    <div id="top" className="min-h-screen bg-[#FFFDF9] text-slate-900 pb-20 md:pb-8 overflow-x-hidden">
      {/* Standalone Public Website Header (Open to Everyone) */}
      <header className="bg-white/95 backdrop-blur-md border-b border-amber-200/80 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Mobile Hamburger (তিনটা ড্যাশ) + School Logo & Title */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Mobile Hamburger Menu Toggle Button (তিনটা ড্যাশ / ☰) */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="xl:hidden w-10 h-10 rounded-2xl flex items-center justify-center bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/90 shadow-2xs transition-all active:scale-95 shrink-0 cursor-pointer"
              title={isMobileMenuOpen ? 'মেনু বন্ধ করুন' : 'প্রধান মেনু খুলুন'}
              aria-label={isMobileMenuOpen ? 'মেনু বন্ধ করুন' : 'প্রধান মেনু খুলুন'}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 text-emerald-900" />
              ) : (
                <Menu className="w-5 h-5 text-emerald-800" />
              )}
            </button>

            <img
              src={logoUrl}
              alt="আনন্দ পাঠশালা কুষ্টিয়া লোগো"
              referrerPolicy="no-referrer"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl object-cover border-2 border-emerald-500 bg-white p-0.5 shadow-2xs shrink-0"
            />
            <div className="min-w-0">
              <span className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 block leading-snug whitespace-nowrap">
                {schoolProfile.nameBn}
              </span>
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mt-0.5 whitespace-nowrap">
                Ananda Pathshala · কুষ্টিয়া
              </span>
            </div>
          </div>

          {/* Middle: Centered Navigation Menubar (Desktop: xl+ screens) */}
          <div className="hidden xl:flex flex-1 min-w-0 px-2 lg:px-4 justify-center">
            <nav className="flex items-center gap-1.5 2xl:gap-2 whitespace-nowrap py-1">
              {publicNavLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.href);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-150 whitespace-nowrap flex items-center gap-1.5 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 group active:scale-95 shrink-0 ${item.colorClass}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </a>
              ))}
            </nav>
          </div>

          {/* Right: Actions (Facebook, App, Portal, Login) */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Facebook Page Button (Square box matching logo) */}
            <a
              href={schoolProfile.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center bg-[#1877F2]/10 hover:bg-[#1877F2] text-[#1877F2] hover:text-white border border-[#1877F2]/30 transition-all shadow-2xs shrink-0 relative group"
              title={`আনন্দ পাঠশালা ফেসবুক পেজ (${schoolProfile.followers})`}
              aria-label="ফেসবুক পেজ"
            >
              <Facebook className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              <span className="sr-only">ফেসবুক পেজ</span>
              <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-medium py-1 px-2 rounded-lg whitespace-nowrap shadow-lg z-50">
                ফেসবুক পেজ
              </span>
            </a>

            {/* Back to Portal (if logged in) */}
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => onEnterPortal('overview')}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-all shadow-2xs shrink-0 relative group"
                title="ড্যাশবোর্ডে ফিরুন"
                aria-label="ড্যাশবোর্ডে ফিরুন"
              >
                <LayoutDashboard className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="sr-only">ড্যাশবোর্ড</span>
                <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-medium py-1 px-2 rounded-lg whitespace-nowrap shadow-lg z-50">
                  ড্যাশবোর্ডে ফিরুন
                </span>
              </button>
            )}

            {/* Mobile App Button */}
            <button
              type="button"
              onClick={onOpenMobileModal}
              className="h-9 sm:h-11 px-2.5 sm:px-3.5 rounded-xl sm:rounded-2xl flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 text-emerald-800 border border-emerald-300 font-bold text-xs sm:text-sm shadow-2xs hover:shadow-xs active:scale-95 transition-all duration-200 cursor-pointer shrink-0 group"
              title="মোবাইল অ্যাপ ইনস্টল করুন (Android ও iPhone)"
              aria-label="মোবাইল অ্যাপ"
            >
              <Smartphone className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
              <span className="tracking-wide">অ্যাপ</span>
            </button>

            {/* Login Button */}
            <button
              type="button"
              onClick={onOpenLoginModal}
              className="h-9 sm:h-11 px-3 sm:px-4.5 rounded-xl sm:rounded-2xl flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md hover:shadow-emerald-700/20 active:scale-95 transition-all duration-200 border border-emerald-400/30 cursor-pointer shrink-0 group"
              title="লগইন করুন"
              aria-label="লগইন করুন"
            >
              <LogIn className="w-4 h-4 text-emerald-100 group-hover:text-white transition-colors" />
              <span className="tracking-wide">লগইন</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Navigation Drawer / Slide-down Menu (তিনটা ড্যাশে ক্লিক করলে যা খুলবে) */}
      {isMobileMenuOpen && (
        <div className="xl:hidden fixed inset-0 top-16 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-start animate-in fade-in duration-150">
          <div
            className="bg-white border-b-2 border-emerald-500/30 shadow-2xl p-4 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-top-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-4xl mx-auto space-y-4">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Menu className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-none">প্রধান মেনু</h3>
                    <p className="text-[10px] text-emerald-700 font-semibold mt-1">আনন্দ পাঠশালা কুষ্টিয়া</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="মেনু বন্ধ করুন"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Menu Links Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                {publicNavLinks.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => handleNavClick(item.href)}
                    className={`w-full p-3 sm:p-3.5 rounded-2xl border text-xs font-bold transition-all flex items-center justify-between gap-3 shadow-2xs hover:shadow-xs text-left cursor-pointer active:scale-98 ${item.colorClass}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white shadow-2xs flex items-center justify-center shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-black text-slate-900 text-sm leading-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-600 font-normal mt-0.5 truncate">
                          {item.description}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>

              {/* Bottom Quick Contact & Actions Bar inside Mobile Menu */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <a
                  href={`tel:${schoolProfile.phone}`}
                  className="py-2 px-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl font-bold flex items-center gap-2 border border-emerald-200/60 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{schoolProfile.phone}</span>
                </a>

                <a
                  href={schoolProfile.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3.5 bg-[#1877F2]/10 hover:bg-[#1877F2]/20 text-[#1877F2] rounded-xl font-bold flex items-center gap-1.5 border border-[#1877F2]/20 transition-colors"
                >
                  <Facebook className="w-3.5 h-3.5 fill-current" />
                  <span>ফেসবুক পেজ</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenMobileModal();
                  }}
                  className="py-2 px-3.5 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-xl font-bold flex items-center gap-1.5 border border-teal-200/60 transition-colors cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                  <span>মোবাইল অ্যাপ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenLoginModal();
                  }}
                  className="py-2 px-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl font-bold flex items-center gap-1.5 ml-auto cursor-pointer shadow-sm active:scale-95 transition-all"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>লগইন করুন</span>
                </button>
              </div>
            </div>
          </div>

          {/* Backdrop Click */}
          <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)} />
        </div>
      )}

      {/* Top Scrolling Live Announcement Ticker */}
      <NoticeTicker
        notices={notices}
        onSelectNotice={(notice) => setSelectedNoticeForModal(notice)}
        helplinePhone={schoolProfile.phone}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12 pb-12">
        {/* Dynamic Top Hero Carousel: Announcements, Gallery Highlights & 2027 Admissions */}
        <HomeCarousel
          fbGalleryImages={fbGallery}
          onScrollToSection={(sectionId) => {
            if (sectionId === 'apply') {
              setIsAdmissionFormOpen(true);
            }
            setTimeout(() => {
              const el = document.getElementById(sectionId);
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
        />

        {/* Live Statistics & Institutional Achievements Bar */}
        <PublicStatsBar />

        {/* Hero & About Us Section with Official Ananda Pathshala Kushtia Cover & Logo */}
        <section id="about" className="scroll-mt-24 relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white p-6 sm:p-10 lg:p-12 shadow-xl border border-emerald-400/30">
          {/* Subtle Ambient Decorative Glows */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-300/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-300/20 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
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

              <div className="flex items-center gap-4 pt-1">
                <img
                  src={logoUrl}
                  alt="আনন্দ পাঠশালা কুষ্টিয়া লোগো"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-white p-1 border-2 border-white/60 shadow-md shrink-0"
                />
                <div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                    {schoolProfile.nameBn}
                  </h1>
                  <p className="text-amber-200 font-bold text-sm sm:text-base mt-0.5">
                    “{schoolProfile.sloganBn}” — {schoolProfile.taglineBn}
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base text-white/95 leading-relaxed font-normal">
                আনন্দ পাঠশালা (গোশালা, কুষ্টিয়া)—শিশুর আনন্দময় শৈশব ও আধুনিক প্রাক-প্রাথমিক শিক্ষার এক নির্ভরযোগ্য ঠিকানা। শিশুবান্ধব মন্টেসরি পদ্ধতি, সুসজ্জিত ক্লাসরুম, বর্ণিল খেলার প্রাঙ্গণ ও দক্ষ শিক্ষকদের নিবিড় ও স্নেহময় তত্ত্বাবধানে এখানে প্রতিটি শিশু আনন্দের সাথে শেখে ও সুনাগরিক হিসেবে গড়ে ওঠে।
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdmissionFormOpen(true);
                    setTimeout(() => {
                      const el = document.getElementById('apply');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }, 60);
                  }}
                  className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-sm font-bold shadow-md transition-all flex items-center gap-2 transform active:scale-95 cursor-pointer"
                >
                  <span>অনলাইন ভর্তি আবেদন করুন (২০২৭)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenMobileModal}
                  className="px-5 py-3 bg-emerald-500/30 hover:bg-emerald-500/40 text-emerald-100 hover:text-white border border-emerald-400/40 rounded-xl text-sm font-bold transition-all backdrop-blur-md flex items-center gap-2 transform active:scale-95 cursor-pointer shadow-sm"
                  title="মোবাইল অ্যাপ ইনস্টল করুন"
                >
                  <Smartphone className="w-4 h-4 text-emerald-300" />
                  <span>মোবাইল অ্যাপ নিন</span>
                </button>
                <a
                  href="#teachers"
                  className="px-5 py-3 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-xl text-sm font-bold transition-all backdrop-blur-md cursor-pointer"
                >
                  প্রিন্সিপাল ও শিক্ষকদের দেখুন
                </a>
              </div>
            </div>

            {/* Official Campus Cover Photo Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border-4 border-white/30 shadow-2xl bg-teal-900/60 backdrop-blur-md">
                <img
                  src={schoolProfile.coverUrl}
                  alt="আনন্দ পাঠশালা কুষ্টিয়া ক্যাম্পাসের শিক্ষক ও শিক্ষার্থীবৃন্দ"
                  referrerPolicy="no-referrer"
                  className="w-full h-64 sm:h-72 object-cover"
                />
                <div className="p-3 bg-teal-950/80 text-xs text-teal-100 font-medium text-center">
                  📍 ১৯/২২, পূর্ণ চন্দ্র লাহিড়ী লেন (গোশালা), কুষ্টিয়া · ফোন: ০১৯১৪-০৫৭৫১১
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Comprehensive Interactive Notice Board & Upcoming Events Section */}
        <NoticeBoard
          notices={notices}
          onOpenNoticeDetail={(notice) => setSelectedNoticeForModal(notice)}
        />

      {/* Academic Leadership & Teachers Section */}
      <section id="teachers" className="scroll-mt-24 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest block">
              একাডেমিক নেতৃত্ব ও দিকনির্দেশনা
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              প্রিন্সিপাল ও প্রধান শিক্ষকের অনুপ্রেরণাদায়ী বাণী
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            আনন্দ পাঠশালা প্রাতিষ্ঠানিক বার্তা ও পরিচিতি
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT CARD (বাম দিকে): Principal's Message — Shafee Abdullah */}
          <div className="bg-white rounded-3xl border border-emerald-200 p-6 sm:p-7 shadow-2xs flex flex-col sm:flex-row items-start gap-5">
            <img
              src={leadershipProfiles.principal.photoUrl}
              alt={leadershipProfiles.principal.nameBn}
              referrerPolicy="no-referrer"
              className="w-28 h-32 sm:w-32 sm:h-36 rounded-2xl object-cover border-2 border-emerald-500 shadow-sm shrink-0 bg-slate-100"
            />
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                  প্রিন্সিপালের বাণী (Principal&apos;s Message)
                </span>
                <Quote className="w-5 h-5 text-emerald-300 shrink-0" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  {leadershipProfiles.principal.nameBn}
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {leadershipProfiles.principal.nameEn} · {leadershipProfiles.principal.roleBn || 'প্রিন্সিপাল, আনন্দ পাঠশালা, কুষ্টিয়া'}
                </p>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                “{leadershipProfiles.principal.quoteBn}”
              </p>
              {leadershipProfiles.principal.quoteEn && (
                <p className="text-[11px] text-slate-500 italic leading-relaxed line-clamp-3">
                  "{leadershipProfiles.principal.quoteEn}"
                </p>
              )}
            </div>
          </div>

          {/* RIGHT CARD (ডান দিকে): Head Teacher's Message — Fatema Akter */}
          <div className="bg-white rounded-3xl border border-amber-200 p-6 sm:p-7 shadow-2xs flex flex-col sm:flex-row items-start gap-5">
            <img
              src={leadershipProfiles.headTeacher.photoUrl}
              alt={leadershipProfiles.headTeacher.nameBn}
              referrerPolicy="no-referrer"
              className="w-28 h-32 sm:w-32 sm:h-36 rounded-2xl object-cover border-2 border-amber-500 shadow-sm shrink-0 bg-slate-100"
            />
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-md">
                  প্রধান শিক্ষকের বাণী (Head Teacher&apos;s Message)
                </span>
                <Quote className="w-5 h-5 text-amber-300 shrink-0" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  {leadershipProfiles.headTeacher.nameBn}
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {leadershipProfiles.headTeacher.nameEn} · {leadershipProfiles.headTeacher.roleBn || 'প্রধান শিক্ষক, আনন্দ পাঠশালা, কুষ্টিয়া'}
                </p>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                “{leadershipProfiles.headTeacher.quoteBn}”
              </p>
              {leadershipProfiles.headTeacher.quoteEn && (
                <p className="text-[11px] text-slate-500 italic leading-relaxed">
                  "{leadershipProfiles.headTeacher.quoteEn}"
                </p>
              )}
            </div>
          </div>
        </div>

        {/* All Teachers & Staff Members Grid (Principal & Head Teacher excluded to eliminate duplicate appearance) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-6 h-6 text-emerald-700" />
              <span>আমাদের সম্মানিত সহকারী শিক্ষক ও কর্মকর্তা পর্ষদ</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              আনন্দ পাঠশালা কুষ্টিয়ার নিবেদিতপ্রাণ শিক্ষক ও প্রশাসনিক কর্মকর্তা
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {generalFacultyList.map((teacher) => (
              <div
                key={teacher.id}
                className="rounded-2xl border p-4 flex items-center gap-4 transition-all hover:shadow-md bg-slate-50/60 border-slate-200 hover:border-emerald-300"
              >
                <img
                  src={resolveTeacherPhotoUrl(teacher)}
                  alt={teacher.nameBn}
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 rounded-2xl object-cover object-top border-2 border-white shadow-sm shrink-0 bg-slate-200"
                />
                <div className="min-w-0 space-y-1">
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded ${
                      teacher.isDirector
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-indigo-50 text-indigo-800'
                    }`}
                  >
                    {teacher.designationBn}
                  </span>
                  <h4 className="text-sm font-black text-slate-900 truncate">{teacher.nameBn}</h4>
                  <p className="text-[11px] font-semibold text-slate-500 truncate">
                    {teacher.nameEn}
                  </p>
                  <p className="text-[11px] text-emerald-800 font-medium truncate">
                    {teacher.departmentBn}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* SEPARATE DEDICATED SECTION: INSTITUTION GOVERNING BODY & DIRECTORS' MESSAGES */}
      {/* ========================================================================= */}
      <section
        id="governing-body"
        className="scroll-mt-24 bg-white rounded-3xl border border-amber-200/90 p-6 sm:p-8 shadow-2xs space-y-7"
      >
        {/* Section Header */}
        <div className="border-b border-slate-100 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                <Building2 className="w-3.5 h-3.5 text-amber-700" />
                <span>প্রাতিষ্ঠানিক প্রশাসন ও নীতিনির্ধারণ</span>
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
              <Users className="w-7 h-7 text-amber-600 shrink-0" />
              <span>প্রতিষ্ঠান পরিচালনা পর্ষদ ও দিকনির্দেশনা (Governing Body)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              আনন্দ পাঠশালা কুষ্টিয়ার সার্বিক নীতি নির্ধারণ, প্রাতিষ্ঠানিক উৎকর্ষ, শিশু অধিকার ও আধুনিক শিশুবান্ধব মন্টেসরি শিক্ষা নিশ্চিতকরণে নিবেদিতপ্রাণ সম্মানিত পরিচালনা পর্ষদ
            </p>
          </div>
        </div>

        {/* Board of Directors Presentation: Chairman on Top, Fellow Directors in Grid Below */}
        <div className="space-y-6">
          {/* Chairman / President Message (উপরে সভাপতির বাণী বড় বক্স আকারে) */}
          {(() => {
            const chairman = directorsList.find((d) => d.isChairman) || directorsList[0];
            if (!chairman) return null;
            return (
              <div className="bg-gradient-to-br from-amber-500/10 via-amber-50/70 to-orange-50/40 rounded-3xl border border-amber-300/90 p-6 sm:p-8 shadow-xs">
                <div className="flex flex-col md:flex-row items-start gap-6">
                  {/* Chairman Avatar & Bio */}
                  <div className="flex sm:flex-col items-center sm:items-start gap-4 shrink-0 w-full md:w-64 border-b md:border-b-0 md:border-r border-amber-200/80 pb-4 md:pb-0 md:pr-6">
                    <div className="relative">
                      <img
                        src={chairman.photoUrl || logoUrl}
                        alt={chairman.nameBn}
                        referrerPolicy="no-referrer"
                        className="w-24 h-28 sm:w-28 sm:h-34 rounded-2xl object-cover border-2 border-amber-500 shadow-md bg-white p-0.5"
                      />
                      <span className="absolute -top-2 -right-2 bg-amber-600 text-white text-[9.5px] font-black px-2 py-0.5 rounded-full shadow-xs">
                        👑 সভাপতি
                      </span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-200/80 text-amber-950 border border-amber-300">
                        {chairman.roleBn}
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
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
                  <div className="space-y-4 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 border-b border-amber-200/70 pb-3">
                      <div className="flex items-center gap-2">
                        <MessageSquareQuote className="w-5 h-5 text-amber-600" />
                        <h4 className="text-sm sm:text-base font-black text-amber-950">
                          {chairman.roleBn} এর অফিসিয়াল বাণী ও দিকনির্দেশনা
                        </h4>
                      </div>
                      <Quote className="w-6 h-6 text-amber-400 shrink-0 opacity-70" />
                    </div>

                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium bg-white/80 p-4 sm:p-5 rounded-2xl border border-amber-200/80 shadow-2xs">
                      “{chairman.messageBn}”
                    </p>

                    {chairman.messageEn && (
                      <p className="text-xs text-slate-600 italic leading-relaxed px-1">
                        "{chairman.messageEn}"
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

          {/* Board Directors & Member Secretary Grid (ব্যবস্থাপনা পরিচালকসহ সকল পরিচালক ছোট বক্স আকারে) */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-600" />
              <span>পরিচালনা পর্ষদের সম্মানিত পরিচালক ও সদস্য সচিববৃন্দ</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {directorsList
                .filter((d) => !d.isChairman)
                .sort((a, b) => (a.order || 0) - (b.order || 0))
                .map((director) => (
                  <div
                    key={director.id}
                    onClick={() => setViewingDirector(director)}
                    className="rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-amber-300 cursor-pointer group bg-gradient-to-b from-slate-50/40 to-white"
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
                          className="w-16 h-20 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <h4 className="text-sm sm:text-base font-black text-slate-900 group-hover:text-amber-800 transition-colors">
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
                        <div className="text-xs text-slate-600 bg-amber-50/40 p-3 rounded-xl border border-amber-100/80 leading-relaxed line-clamp-3">
                          “{director.messageBn}”
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 text-slate-500">
                        {director.phone && (
                          <span className="text-[11px] font-semibold flex items-center gap-1">
                            <Phone className="w-3 h-3 text-amber-600" />
                            <span>{director.phone}</span>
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
      </section>

      {/* ========================================================================= */}
      {/* DIRECTOR DETAIL & SPEECH MODAL (পরিচালকের পূর্ণাঙ্গ বাণী ও প্রোফাইল)        */}
      {/* ========================================================================= */}
      {viewingDirector && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingDirector(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 space-y-5 shadow-2xl border border-amber-200 my-8 max-h-[90vh] overflow-y-auto"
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
                  <h3 className="text-xl font-black text-slate-900">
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
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 font-bold block">ঠিকানা / এলাকা</span>
                  <span className="font-bold text-slate-800">{viewingDirector.addressBn}</span>
                </div>
              )}
            </div>

            {/* Official Message (পরিচালকের বাণী) */}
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
                  "{viewingDirector.messageEn}"
                </p>
              )}
            </div>

            {/* Modal Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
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

      {/* Best & Running Students Showcase */}
      <section id="students" className="scroll-mt-24 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-amber-800 uppercase tracking-widest block">
              কৃতি শিক্ষার্থী · শিক্ষাবর্ষ ২০২৫-২০২৬
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <Award className="w-7 h-7 text-amber-500" />
              <span>আমাদের কৃতি শিক্ষার্থীবৃন্দ (Best Students)</span>
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {BEST_STUDENTS_BIDDALAY.map((stu) => (
            <div
              key={stu.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden hover:border-emerald-400 hover:shadow-sm transition-all flex flex-col"
            >
              <div className="h-36 bg-slate-200 overflow-hidden">
                <img
                  src={stu.photoUrl}
                  alt={stu.nameBn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-3 space-y-1 flex-1 flex flex-col justify-center bg-white">
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded block w-fit">
                  {stu.classBn}
                </span>
                <h4 className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
                  {stu.nameBn}
                </h4>
                <p className="text-[10px] text-slate-500 truncate">{stu.nameEn}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Real Parent Testimonials Carousel */}
      <ParentTestimonials />

      {/* Official Interactive School Photo Gallery Showcase (#gallery) */}
      <PhotoGallery
        photos={fbGallery}
        onAddPhotos={onAddMultipleGalleryPhotos}
        onDeletePhoto={onDeleteGalleryPhoto}
        isLoggedIn={isLoggedIn}
      />

      {/* 4 Core Pillars for Joyful Play School */}
      <section id="features" className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold text-amber-800 uppercase tracking-widest block">
            কেন আনন্দ পাঠশালা সেরা?
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            আমাদের ৪টি প্রধান বিশেষত্ব ও নিরাপত্তা ব্যবস্থা
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3 hover:border-amber-400 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">ভেরিফাইড গেট-পাস নিরাপত্তা</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              ছুটির সময় অনুমোদিত ব্যক্তি ছাড়া কাউকে বাচ্চা দেওয়া হয় না। ছবি যাচাই, কিউআর স্ক্যান এবং ফোনে ইনস্ট্যান্ট কনফার্মেশন এসএমএস।
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3 hover:border-indigo-400 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">ডিজিটাল ক্লাসরুম ডায়েরি</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              আজ ক্লাসে শিশু কী ছড়া শিখেছে, ড্রয়িং করেছে কিংবা টিফিন কতটুকু খেয়েছে—অভিভাবকরা সরাসরি অ্যাপে ছবি ও অডিও ক্লিপসহ দেখতে পান।
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3 hover:border-rose-400 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <Heart className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">মমতাময়ী মায়াময় পরিবেশ</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              ছোট শ্রেণিকক্ষে প্রতি ৮ জন শিশুর জন্য ১ জন যত্নশীল শিক্ষক। বকাঝকা মুক্ত, খেলাধুলা ও মায়াময় স্নেহমাখা পরিবেশ।
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3 hover:border-amber-400 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">হোলিস্টিক স্কিল রিপোর্ট কার্ড</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              মুখস্থ পরীক্ষার চাপ নয়; শিশুর সামাজিক গুণাবলী, শারীরিক বৃদ্ধি, সূক্ষ্ম মোটর স্কিল ও কল্পনাশক্তির আকর্ষণীয় রঙিন প্রগ্রেস কার্ড।
            </p>
          </div>
        </div>
      </section>

      {/* Curriculum Levels */}
      <section id="curriculum" className="scroll-mt-24 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <span className="inline-block text-[11px] font-bold tracking-wider text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded-full uppercase">
            একাডেমিক কার্যক্রম
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            আমাদের শ্রেণি কার্যক্রম
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm sm:text-base font-bold text-emerald-800 pt-1">
            <span>হাতেখড়ি</span>
            <span className="text-slate-300 select-none">·</span>
            <span>প্লে (Play)</span>
            <span className="text-slate-300 select-none">·</span>
            <span>নার্সারি (Nursery)</span>
            <span className="text-slate-300 select-none">·</span>
            <span>কেজি (KG)</span>
            <span className="text-slate-300 select-none">·</span>
            <span>ওয়ান (Class 1)</span>
            <span className="text-slate-300 select-none">·</span>
            <span>টু (Class 2)</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            শিশুর সঠিক বয়সের সাথে সামঞ্জস্যপূর্ণ আনন্দময় মন্টেসরি ও আধুনিক পাঠক্রম
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* ১. হাতেখড়ি */}
          <div className="p-5 rounded-2xl bg-pink-50/70 border border-pink-200 space-y-2">
            <span className="text-[10px] font-bold text-pink-800 bg-pink-200/80 px-2 py-0.5 rounded uppercase">
              বয়স: ২.৫+ বছর
            </span>
            <h3 className="text-lg font-bold text-slate-900">হাতেখড়ি</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              রঙের সাথে পরিচয়, সেন্সরি অ্যাক্টিভিটি, হাততালি ছড়া ও জড়িয়ে থাকার মায়াময় পরিবেশ
            </p>
          </div>

          {/* ২. প্লে */}
          <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded uppercase">
              বয়স: ৩+ বছর
            </span>
            <h3 className="text-lg font-bold text-slate-900">প্লে (Play)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              বর্ণমালা ও সুরের পরিচয়, রঙিন কাগজের ক্রাফট, ক্লে প্লে ও সামাজিক মেলামেশা
            </p>
          </div>

          {/* ৩. নার্সারি */}
          <div className="p-5 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2">
            <span className="text-[10px] font-bold text-teal-800 bg-teal-200/80 px-2 py-0.5 rounded uppercase">
              বয়স: ৪+ বছর
            </span>
            <h3 className="text-lg font-bold text-slate-900">নার্সারি (Nursery)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              বাংলা ও ইংরেজি বর্ণ স্পষ্ট চেনা, ড্রয়িং ও সংখ্যা মেলানো ওয়ার্কশিট
            </p>
          </div>

          {/* ৪. কেজি */}
          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
            <span className="text-[10px] font-bold text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded uppercase">
              বয়স: ৫+ বছর
            </span>
            <h3 className="text-lg font-bold text-slate-900">কেজি (KG)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              ধ্বনি উচ্চারণ Phonics, গণনা, পরিবেশ ও স্বতঃস্ফূর্ত গল্প বলা
            </p>
          </div>

          {/* ৫. ওয়ান */}
          <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
            <span className="text-[10px] font-bold text-indigo-800 bg-indigo-200/80 px-2 py-0.5 rounded uppercase">
              বয়স: ৬+ বছর
            </span>
            <h3 className="text-lg font-bold text-slate-900">ওয়ান (Class 1)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              সহজ বাক্য গঠন, অনর্গল রিডিং, প্রাথমিক গণিত ও বিজ্ঞান কৌতূহল
            </p>
          </div>

          {/* ৬. টু */}
          <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-2">
            <span className="text-[10px] font-bold text-purple-800 bg-purple-200/80 px-2 py-0.5 rounded uppercase">
              বয়স: ৭+ বছর
            </span>
            <h3 className="text-lg font-bold text-slate-900">টু (Class 2)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              পরিশীলিত হস্তলিপি, কৌতূহলী গণিত সমাধান, দ্বিভাষিক ভাষা চর্চা ও নেতৃত্ব বিকাশ
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Admission Age & Class Finder */}
      <AdmissionAgeCalculator
        onSelectClassAndApply={(cls) => {
          setApplyingClass(cls);
          setIsAdmissionFormOpen(true);
          setTimeout(() => {
            const el = document.getElementById('apply');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 60);
        }}
      />

      {/* Online Admission Section (Conditional - opens on demand or from calculator) */}
      <div id="apply" className="scroll-mt-24">
        {isAdmissionFormOpen ? (
          <section className="bg-gradient-to-br from-white via-emerald-50/30 to-teal-50/40 text-slate-900 p-6 sm:p-10 lg:p-12 rounded-3xl shadow-xl border-2 border-emerald-400/80 space-y-8 relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
            {/* Subtle Ambient Decorative Blooms */}
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-200/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-teal-200/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-emerald-200/70 pb-5">
              <div className="max-w-2xl space-y-2">
                <div className="inline-flex items-center gap-2 bg-emerald-100/90 text-emerald-800 border border-emerald-200/80 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-2xs">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>অনলাইন অ্যাডমিশন পোর্টাল ২০২৭ · আনন্দ পাঠশালা কুষ্টিয়া</span>
                </div>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                  ২০২৭ শিক্ষাবর্ষে আপনার সন্তানের ভর্তি আবেদনপত্র
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                  ঘরে বসেই মাত্র ২ মিনিটে আবেদন ফরমটি পূরণ করুন। আবেদন যাচাই শেষে ২৪ ঘণ্টার মধ্যে আমাদের কুষ্টিয়া ক্যাম্পাস থেকে অভিভাবকের নম্বরে ফোনে যোগাযোগ করা হবে।
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-2xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> ২০২৭ শিক্ষাবর্ষে সীমিত আসন
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200/60 shadow-2xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" /> ২ মিনিটে সহজ আবেদন
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200/60 shadow-2xs">
                    <Phone className="w-3.5 h-3.5 text-cyan-600" /> ২৪ ঘণ্টার মধ্যে নিশ্চিতকরণ কল
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPublicAdmissionModalOpen(true)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  title="অফিসিয়াল ভর্তি আবেদন মডাল খুলুন"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>স্মার্ট ভর্তি পোর্টাল উইন্ডো</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdmissionFormOpen(false)}
                  className="px-4 py-2 bg-white/95 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 hover:border-rose-300 rounded-xl text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                  title="ভর্তি ফরম আড়াল করুন"
                >
                  <X className="w-4 h-4 text-rose-500" />
                  <span>ফরম আড়াল করুন</span>
                </button>
              </div>
            </div>

            {/* Selected Class Highlight Banner */}
            <div className="relative z-10 p-3.5 sm:p-4 bg-emerald-100/70 border border-emerald-300 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-emerald-950 font-bold">
                  ভর্তি ইচ্ছুক শ্রেণি হিসেবে নির্বাচিত:{' '}
                  <span className="text-sm font-black text-emerald-900 bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300">
                    {ALL_SCHOOL_CLASSES.find((c) => c.id === applyingClass)?.fullNameBn || applyingClass}
                  </span>
                </span>
              </div>
              <span className="text-slate-600 font-medium text-[11px]">
                (নিচের ফরমে প্রয়োজন অনুসারে শ্রেণি পরিবর্তনও করা যাবে)
              </span>
            </div>

        {submittedApp ? (
          <div className="relative z-10 bg-white border-2 border-emerald-200 p-6 sm:p-8 rounded-3xl shadow-lg space-y-6 max-w-2xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">ভর্তি আবেদন সফলভাবে গৃহীত হয়েছে!</h3>
                <p className="text-xs text-slate-500">আনন্দ পাঠশালা কুষ্টিয়া · শিক্ষাবর্ষ ২০২৭</p>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100 text-xs text-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500 block text-[11px]">আবেদন ট্র্যাকিং আইডি:</span>
                <span className="font-mono font-bold text-emerald-700 text-sm">{submittedApp.id}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">ভর্তি ইচ্ছুক শ্রেণি:</span>
                <span className="font-bold text-slate-800">{submittedApp.applyingClass} (২০২৭)</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">শিক্ষার্থীর নাম:</span>
                <span className="font-bold text-slate-900">
                  {submittedApp.applicantNameBn} {submittedApp.applicantNameEn && `(${submittedApp.applicantNameEn})`}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">পিতার নাম:</span>
                <span className="font-semibold text-slate-800">{submittedApp.fatherNameBn || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">মাতার নাম:</span>
                <span className="font-semibold text-slate-800">{submittedApp.motherNameBn || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">যোগাযোগ নম্বর:</span>
                <span className="font-bold text-slate-900">{submittedApp.guardianPhone}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">পছন্দের শিফট:</span>
                <span className="font-bold text-amber-800">
                  {submittedApp.preferredShift === 'morning'
                    ? '☀️ মর্নিং শিফট (সকাল ০৮:০০ - ১১:০০, ৩ ঘণ্টা)'
                    : '🌤️ ডে শিফট (বেলা ১১:০০ - দুপুর ০২:০০, ৩ ঘণ্টা)'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                ২৪ ঘণ্টার মধ্যে অভিভাবকের নম্বরে ফোনে যোগাযোগ করা হবে।
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> প্রিন্ট / সেভ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedApp(null);
                    setApplicantNameBn('');
                    setApplicantNameEn('');
                    setFatherNameBn('');
                    setMotherNameBn('');
                    setGuardianNameBn('');
                    setGuardianPhone('');
                    setGuardianEmail('');
                    setAddressBn('');
                    setPreviousSchoolBn('');
                    setSpecialNotesBn('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer"
                >
                  আরেকটি নতুন আবেদন করুন
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitAdmission} className="relative z-10 space-y-6">
            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                {formError}
              </div>
            )}

            {/* কার্ড ১: শিক্ষার্থীর ব্যক্তিগত ও শ্রেণি তথ্য */}
            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-emerald-100/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                  ১
                </div>
                <h3 className="font-bold text-sm text-slate-900">শিশুর ব্যক্তিগত ও শিক্ষাগত তথ্য</h3>
                <span className="text-[11px] text-slate-500 font-normal ml-auto">(* চিহ্নিত ঘরগুলো পূরণ বাধ্যতামূলক)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* শিশুর নাম বাংলায় */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    শিশুর পূর্ণ নাম (বাংলায়): <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={applicantNameBn}
                    onChange={(e) => setApplicantNameBn(e.target.value)}
                    placeholder="যেমন: অন্বেষা মজুমদার"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                {/* শিশুর নাম ইংরেজিতে */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    শিশুর নাম (ইংরেজিতে): <span className="text-slate-500 font-normal">(ঐচ্ছিক)</span>
                  </label>
                  <input
                    type="text"
                    value={applicantNameEn}
                    onChange={(e) => setApplicantNameEn(e.target.value)}
                    placeholder="e.g. Anwesha Mazumder"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                {/* জন্ম তারিখ */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    জন্ম তারিখ: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium"
                  />
                </div>

                {/* লিঙ্গ */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    লিঙ্গ: <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender('male')}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        gender === 'male'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      👦 ছেলে
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender('female')}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        gender === 'female'
                          ? 'bg-pink-600 text-white border-pink-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      👧 মেয়ে
                    </button>
                  </div>
                </div>

                {/* ভর্তি ইচ্ছুক শ্রেণি */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    ভর্তি ইচ্ছুক শ্রেণি (২০২৭): <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={applyingClass}
                    onChange={(e) => setApplyingClass(e.target.value as SchoolClass)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-semibold cursor-pointer"
                  >
                    {ALL_SCHOOL_CLASSES.map((cls, idx) => (
                      <option key={cls.id} value={cls.id}>
                        {idx + 1}. {cls.fullNameBn} ({cls.ageRangeBn})
                      </option>
                    ))}
                  </select>
                </div>

                {/* পছন্দের স্কুল শিফট (৩ ঘণ্টা) */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    পছন্দের স্কুল শিফট (৩ ঘণ্টা): <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPreferredShift('morning')}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        preferredShift === 'morning'
                          ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-400/40 text-amber-950 shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-black flex items-center gap-1">
                        <span>☀️ মর্নিং শিফট</span>
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                        সকাল ০৮:০০ - ১১:০০
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreferredShift('day')}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        preferredShift === 'day'
                          ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-400/40 text-sky-950 shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-black flex items-center gap-1">
                        <span>🌤️ ডে শিফট</span>
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                        বেলা ১১:০০ - দুপুর ০২:০০
                      </span>
                    </button>
                  </div>
                </div>

                {/* রক্তের গ্রুপ */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    রক্তের গ্রুপ: <span className="text-slate-500 font-normal">(ঐচ্ছিক)</span>
                  </label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium cursor-pointer"
                  >
                    <option value="">নির্বাচন করুন (যদি জানা থাকে)</option>
                    <option value="A+">A+ (এ পজিটিভ)</option>
                    <option value="A-">A- (এ নেগেটিভ)</option>
                    <option value="B+">B+ (বি পজিটিভ)</option>
                    <option value="B-">B- (বি নেগেটিভ)</option>
                    <option value="O+">O+ (ও পজিটিভ)</option>
                    <option value="O-">O- (ও নেগেটিভ)</option>
                    <option value="AB+">AB+ (এবি পজিটিভ)</option>
                    <option value="AB-">AB- (এবি নেগেটিভ)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* কার্ড ২: পিতা, মাতা ও অভিভাবকের তথ্য */}
            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-emerald-100/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-7 h-7 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center text-xs font-bold">
                  ২
                </div>
                <h3 className="font-bold text-sm text-slate-900">পিতামাতা ও অভিভাবকের বিবরণ</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* শিশুর বাবার নাম */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    শিশুর বাবার নাম: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fatherNameBn}
                    onChange={(e) => {
                      setFatherNameBn(e.target.value);
                      if (guardianRelationBn === 'পিতা' && !guardianNameBn) {
                        setGuardianNameBn(e.target.value);
                      }
                    }}
                    placeholder="যেমন: মো. রফিকুল ইসলাম"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                {/* শিশুর মায়ের নাম */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    শিশুর মায়ের নাম: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={motherNameBn}
                    onChange={(e) => {
                      setMotherNameBn(e.target.value);
                      if (guardianRelationBn === 'মাতা' && !guardianNameBn) {
                        setGuardianNameBn(e.target.value);
                      }
                    }}
                    placeholder="যেমন: মোছা. নাসরিন সুলতানা"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                {/* অভিভাবকের সাথে সম্পর্ক */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    অভিভাবকের সাথে সম্পর্ক: <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={guardianRelationBn}
                    onChange={(e) => {
                      const rel = e.target.value;
                      setGuardianRelationBn(rel);
                      if (rel === 'পিতা' && fatherNameBn) {
                        setGuardianNameBn(fatherNameBn);
                      } else if (rel === 'মাতা' && motherNameBn) {
                        setGuardianNameBn(motherNameBn);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-semibold cursor-pointer"
                  >
                    <option value="পিতা">পিতা</option>
                    <option value="মাতা">মাতা</option>
                    <option value="চাচা">চাচা</option>
                    <option value="চাচি">চাচি</option>
                    <option value="ফুফু">ফুফু</option>
                    <option value="ফুফা">ফুফা</option>
                    <option value="দাদা">দাদা</option>
                    <option value="দাদি">দাদি</option>
                    <option value="নানা">নানা</option>
                    <option value="নানি">নানি</option>
                    <option value="অন্যান্য">অন্যান্য</option>
                  </select>
                </div>

                {/* অভিভাবকের নাম */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      অভিভাবকের নাম: <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex gap-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          if (fatherNameBn) setGuardianNameBn(fatherNameBn);
                          setGuardianRelationBn('পিতা');
                        }}
                        className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                      >
                        [বাবার নাম]
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (motherNameBn) setGuardianNameBn(motherNameBn);
                          setGuardianRelationBn('মাতা');
                        }}
                        className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                      >
                        [মায়ের নাম]
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={guardianNameBn}
                    onChange={(e) => setGuardianNameBn(e.target.value)}
                    placeholder="অভিভাবকের পুরো নাম"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                {/* অভিভাবকের মোবাইল নম্বর */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    অভিভাবকের সক্রিয় মোবাইল নম্বর: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="যেমন: ০১৭১২-৩৪৫৬৭৮"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                {/* অভিভাবকের ইমেইল */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    ইমেইল অ্যাড্রেস: <span className="text-slate-500 font-normal">(ঐচ্ছিক)</span>
                  </label>
                  <input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder="guardian@example.com"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* কার্ড ৩: বাসস্থান ও অন্যান্য তথ্য */}
            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-emerald-100/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-7 h-7 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center text-xs font-bold">
                  ৩
                </div>
                <h3 className="font-bold text-sm text-slate-900">বর্তমান বাসস্থান ও অতিরিক্ত বিবরণ</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    বর্তমান বাসস্থান / সম্পূর্ণ ঠিকানা: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressBn}
                    onChange={(e) => setAddressBn(e.target.value)}
                    placeholder="যেমন: বাসা নং ১২, রোড নং ৩, গোশালা / কোর্টপাড়া / মজমপুর, কুষ্টিয়া সদর"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    পূর্ববর্তী বিদ্যালয় / শিক্ষার অভিজ্ঞতা: <span className="text-slate-500 font-normal">(ঐচ্ছিক)</span>
                  </label>
                  <input
                    type="text"
                    value={previousSchoolBn}
                    onChange={(e) => setPreviousSchoolBn(e.target.value)}
                    placeholder="পূর্বে কোনো স্কুলে পড়ে থাকলে নাম ও শ্রেণি লিখুন"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    বিশেষ যত্ন বা স্বাস্থ্য সংক্রান্ত নোট: <span className="text-slate-500 font-normal">(ঐচ্ছিক)</span>
                  </label>
                  <input
                    type="text"
                    value={specialNotesBn}
                    onChange={(e) => setSpecialNotesBn(e.target.value)}
                    placeholder="যেমন: কোনো অ্যালার্জি বা বিশেষ যত্ন প্রয়োজন হলে লিখুন"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none font-medium placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* সাবমিট বাটন বার */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 bg-emerald-50/70 p-4 rounded-2xl border border-emerald-100/90">
              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium text-center sm:text-left">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>আপনার প্রদানকৃত সকল তথ্য আনন্দ পাঠশালা কুষ্টিয়ায় সম্পূর্ণ সুরক্ষিত থাকবে।</span>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 hover:from-emerald-700 hover:to-teal-800 active:scale-[0.99] text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-700/20 hover:shadow-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer border border-emerald-500"
              >
                <Send className="w-4 h-4 text-emerald-100" />
                <span>ভর্তি আবেদনপত্র জমা দিন (২০২৭ শিক্ষাবর্ষ)</span>
              </button>
            </div>
          </form>
            )}
          </section>
        ) : (
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 rounded-3xl border-2 border-dashed border-emerald-300/80 p-6 sm:p-8 text-center space-y-3 shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-black text-slate-900">
                ২০২৭ শিক্ষাবর্ষে অনলাইনে ভর্তি আবেদন
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
                উপরে ক্যালকুলেটরে শিশুর জন্ম তারিখ দিয়ে উপযুক্ত শ্রেণিতে ক্লিক করলেই ভর্তি ফরমটি নিচে সরাসরি উন্মুক্ত হয়ে যাবে। অথবা নিচে চাপ দিয়ে সরাসরি ফরম পূরণ করতে পারেন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAdmissionFormOpen(true);
                setTimeout(() => {
                  const el = document.getElementById('apply');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }, 50);
              }}
              className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <span>সরাসরি অনলাইন ভর্তি ফরম খুলুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Authentic Kushtia Campus Info & Contacts */}
      <footer id="contact" className="scroll-mt-24 bg-gradient-to-b from-slate-50 to-emerald-50/40 border border-emerald-100/80 rounded-3xl p-6 sm:p-8 shadow-2xs text-xs text-slate-600 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {/* ১. ক্যাম্পাস ঠিকানা */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">ক্যাম্পাস ঠিকানা</h4>
            </div>
            <p className="font-semibold text-slate-800 leading-relaxed pl-9">
              {schoolProfile.addressBn}
            </p>
            <p className="text-[11px] text-slate-500 pl-9">
              গোশালা মোড়, কোর্টপাড়া, কুষ্টিয়া সদর, কুষ্টিয়া-৭০০০
            </p>
          </div>

          {/* ২. যোগাযোগ ও হেল্পলাইন */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">যোগাযোগ ও হেল্পলাইন</h4>
            </div>
            <div className="space-y-1.5 pl-9">
              <a
                href={`tel:${schoolProfile.phoneRaw || '01712000000'}`}
                className="flex items-center gap-2 text-slate-800 hover:text-emerald-700 font-bold transition-colors"
                title="সরাসরি কল করুন"
              >
                <span>{schoolProfile.phoneBn}</span>
              </a>
              <a
                href={`mailto:${schoolProfile.email}`}
                className="flex items-center gap-1.5 text-slate-600 hover:text-indigo-700 font-medium transition-colors"
                title="ইমেইল পাঠান"
              >
                <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>{schoolProfile.email}</span>
              </a>
            </div>
          </div>

          {/* ৩. অফিসিয়াল সোশ্যাল ও ওয়েবসাইট */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700 shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">অফিসিয়াল ওয়েবসাইট ও সোশ্যাল</h4>
            </div>
            <div className="space-y-1.5 pl-9">
              <div>
                <a
                  href="https://msianik-bd.github.io/kindergarten-school-portal/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-800 hover:text-emerald-950 font-bold inline-flex items-center gap-1.5 transition-colors"
                  title="আনন্দ পাঠশালা অফিসিয়াল ওয়েব পোর্টাল"
                >
                  <span className="truncate">msianik-bd.github.io/kindergarten-school-portal</span>
                  <ExternalLink className="w-3 h-3 text-emerald-600 shrink-0" />
                </a>
              </div>

              <div>
                <a
                  href={schoolProfile.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Facebook className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                  <span>facebook.com/AnandaPathshalaKushtia</span>
                  <ExternalLink className="w-3 h-3 text-blue-500 shrink-0" />
                </a>
              </div>

              <p className="text-[11px] text-slate-500 pt-0.5">
                অফিস সময়: রবিবার — বৃহস্পতিবার (সকাল ০৮:০০ — দুপুর ০১:৩০)
              </p>
            </div>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="pt-4 border-t border-emerald-100/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <p className="text-center sm:text-left">
            © ২০২৬ <span className="font-bold text-slate-700">আনন্দ পাঠশালা কুষ্টিয়া</span> · সর্বস্বত্ব সংরক্ষিত · শিশুর আনন্দময় আগামীর অঙ্গীকার
          </p>
        </div>
      </footer>
      </div>

      {/* Floating Scroll-to-Top Button (Elevated above bottom nav on mobile) */}
      {showScrollTop && (
        <button
          type="button"
          onClick={handleScrollToTop}
          className="fixed bottom-20 md:bottom-8 right-4 sm:right-6 z-50 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white shadow-xl shadow-emerald-950/25 border-2 border-white/70 flex items-center justify-center transition-all duration-300 hover:-translate-y-1 group cursor-pointer"
          title="পৃষ্ঠার শুরুতে যান"
          aria-label="পৃষ্ঠার শুরুতে যান"
        >
          <ArrowUp className="w-5 h-5 sm:w-5 sm:h-5 group-hover:-translate-y-1 transition-transform" />
        </button>
      )}

      {/* Global Notice Detail Modal (Triggered by Ticker or Direct Link) */}
      {selectedNoticeForModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                  {selectedNoticeForModal.badgeBn}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {selectedNoticeForModal.titleBn}
                </h3>
                {selectedNoticeForModal.titleEn && (
                  <p className="text-xs text-slate-400 font-mono">{selectedNoticeForModal.titleEn}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedNoticeForModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block">প্রকাশের তারিখ:</span>
                <span className="font-bold text-slate-800">{selectedNoticeForModal.dateBn}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block">প্রাপক / লক্ষ্য দল:</span>
                <span className="font-bold text-slate-800">{selectedNoticeForModal.targetAudienceBn}</span>
              </div>
              {selectedNoticeForModal.validUntilBn && (
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block">কার্যকাল / শেষ সময়:</span>
                  <span className="font-bold text-rose-700">{selectedNoticeForModal.validUntilBn}</span>
                </div>
              )}
              {selectedNoticeForModal.attachmentName && (
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block">সংযুক্ত ফাইল:</span>
                  <span className="font-bold text-emerald-700">{selectedNoticeForModal.attachmentName}</span>
                </div>
              )}
            </div>

            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-white">
              {selectedNoticeForModal.descriptionBn}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                <span>প্রিন্ট</span>
              </button>

              <div className="flex items-center gap-2">
                {selectedNoticeForModal.actionLink && (
                  <a
                    href={selectedNoticeForModal.actionLink}
                    onClick={() => setSelectedNoticeForModal(null)}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <span>{selectedNoticeForModal.actionTextBn || 'ফর্ম দেখুন'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedNoticeForModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Smart Online Admission Modal (Public Mode) */}
      {isPublicAdmissionModalOpen && (
        <Suspense fallback={null}>
          <OnlineAdmissionModule
            currentRole="public"
            isPublicMode={true}
            onClosePublicModal={() => setIsPublicAdmissionModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

