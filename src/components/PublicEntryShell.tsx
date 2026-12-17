import React, { useState, useEffect, lazy, Suspense } from 'react';
import {
  SCHOOL_PROFILE,
  PRINCIPAL_AND_DIRECTOR_PROFILES,
  INITIAL_SCHOOL_NOTICES,
  FACEBOOK_GALLERY_ITEMS,
} from '../data/mockData';
import {
  SchoolProfile,
  LeadershipProfiles,
  SchoolNotice,
  FacebookGalleryItem,
} from '../types/school';
import {
  PublicWebsiteThemeId,
  getStoredPublicWebsiteTheme,
  setStoredPublicWebsiteTheme,
  PUBLIC_THEME_CHANGE_EVENT,
} from '../utils/publicWebsiteTheme';
import firebaseConfig from '../../firebase-applet-config.json';

const FullPortalApp = lazy(() => import('../App'));
const PublicWebsite = lazy(() =>
  import('./PublicWebsite').then((m) => ({ default: m.PublicWebsite }))
);
const PublicWebsiteTheme2 = lazy(() =>
  import('./PublicWebsiteTheme2').then((m) => ({ default: m.PublicWebsiteTheme2 }))
);
const PublicWebsiteTheme3 = lazy(() =>
  import('./PublicWebsiteTheme3').then((m) => ({ default: m.PublicWebsiteTheme3 }))
);

function shouldLoadFullPortalImmediately(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (sessionStorage.getItem('ananda_session_account_v1')) return true;
    if (sessionStorage.getItem('ananda_app_mode') === 'true') return true;
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    const search = window.location.search.toLowerCase();
    if (
      path.includes('/login') ||
      hash.includes('login') ||
      search.includes('app=ios') ||
      search.includes('app=android') ||
      search.includes('mode=app')
    ) {
      return true;
    }
    const isStandalone =
      Boolean((window.navigator as { standalone?: boolean }).standalone) ||
      window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) return true;
  } catch {}
  return false;
}

// Lightweight Firestore REST value decoder (avoids loading 600KB Firebase SDK on public homepage)
function decodeFirestoreValue(val: any): any {
  if (!val || typeof val !== 'object') return val;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map(decodeFirestoreValue)
      : [];
  }
  if ('mapValue' in val) {
    const out: Record<string, any> = {};
    const fields = val.mapValue?.fields || {};
    for (const k of Object.keys(fields)) {
      out[k] = decodeFirestoreValue(fields[k]);
    }
    return out;
  }
  return undefined;
}

async function fetchPublicFirestoreDoc(docId: string): Promise<Record<string, any> | null> {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/portal_data/${docId}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.fields) return null;
    const out: Record<string, any> = {};
    for (const k of Object.keys(json.fields)) {
      out[k] = decodeFirestoreValue(json.fields[k]);
    }
    return out;
  } catch {
    return null;
  }
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {}
  return fallback;
}

const ShellLoader: React.FC = () => (
  <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center gap-3 p-6 text-emerald-900">
    <div className="w-12 h-12 rounded-2xl border-4 border-emerald-200 border-t-emerald-700 animate-spin" />
    <p className="text-sm font-bold">আনন্দ পাঠশালা লোড হচ্ছে...</p>
  </div>
);

export const PublicEntryShell: React.FC = () => {
  const [portalMode, setPortalMode] = useState<boolean>(() => shouldLoadFullPortalImmediately());
  const [openLoginOnMount, setOpenLoginOnMount] = useState<boolean>(false);

  const [publicTheme, setPublicTheme] = useState<PublicWebsiteThemeId>(() =>
    getStoredPublicWebsiteTheme()
  );
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(() =>
    readLocalJson<SchoolProfile>('ananda_school_profile_v1', SCHOOL_PROFILE)
  );
  const [notices, setNotices] = useState<SchoolNotice[]>(() =>
    readLocalJson<SchoolNotice[]>('ananda_school_notices_v1', INITIAL_SCHOOL_NOTICES)
  );
  const [fbGallery] = useState<FacebookGalleryItem[]>(() =>
    readLocalJson<FacebookGalleryItem[]>('ananda_fb_gallery_v1', FACEBOOK_GALLERY_ITEMS)
  );
  const [leadershipProfiles] = useState<LeadershipProfiles>(() =>
    readLocalJson<LeadershipProfiles>(
      'ananda_leadership_profiles_v1',
      PRINCIPAL_AND_DIRECTOR_PROFILES
    )
  );

  // Sync live public theme, notices & school profile via lightweight REST after initial paint
  useEffect(() => {
    if (portalMode) return;
    const handleThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.theme) setPublicTheme(detail.theme);
    };
    window.addEventListener(PUBLIC_THEME_CHANGE_EVENT, handleThemeEvent);

    const timer = window.setTimeout(async () => {
      const [themeDoc, profileDoc, noticesDoc] = await Promise.all([
        fetchPublicFirestoreDoc('school_theme'),
        fetchPublicFirestoreDoc('school_profile'),
        fetchPublicFirestoreDoc('school_notices'),
      ]);
      if (
        themeDoc?.publicWebsiteTheme === 'theme1' ||
        themeDoc?.publicWebsiteTheme === 'theme2' ||
        themeDoc?.publicWebsiteTheme === 'theme3'
      ) {
        setPublicTheme(themeDoc.publicWebsiteTheme);
        setStoredPublicWebsiteTheme(themeDoc.publicWebsiteTheme);
      }
      if (profileDoc?.profile && typeof profileDoc.profile === 'object') {
        setSchoolProfile(profileDoc.profile as SchoolProfile);
        try {
          localStorage.setItem('ananda_school_profile_v1', JSON.stringify(profileDoc.profile));
        } catch {}
      }
      if (Array.isArray(noticesDoc?.items) && noticesDoc.items.length > 0) {
        setNotices(noticesDoc.items as SchoolNotice[]);
        try {
          localStorage.setItem('ananda_school_notices_v1', JSON.stringify(noticesDoc.items));
        } catch {}
      }
    }, 1500);

    return () => {
      window.removeEventListener(PUBLIC_THEME_CHANGE_EVENT, handleThemeEvent);
      window.clearTimeout(timer);
    };
  }, [portalMode]);

  if (portalMode) {
    return (
      <Suspense fallback={<ShellLoader />}>
        <FullPortalApp initialOpenLogin={openLoginOnMount} />
      </Suspense>
    );
  }

  const handleRequestLogin = () => {
    setOpenLoginOnMount(true);
    setPortalMode(true);
  };

  const commonProps = {
    onEnterPortal: () => handleRequestLogin(),
    onOpenLoginModal: handleRequestLogin,
    onOpenMobileModal: handleRequestLogin,
    isMobilePreview: false,
    onAddAdmission: () => {},
    logoUrl: schoolProfile.logoUrl || '/assets/fb/logo.jpg',
    fbGallery,
    isLoggedIn: false,
    onAddMultipleGalleryPhotos: () => {},
    onDeleteGalleryPhoto: () => {},
    schoolProfile,
    leadershipProfiles,
    notices,
  };

  return (
    <Suspense fallback={<ShellLoader />}>
      {publicTheme === 'theme3' ? (
        <PublicWebsiteTheme3 {...commonProps} />
      ) : publicTheme === 'theme2' ? (
        <PublicWebsiteTheme2 {...commonProps} />
      ) : (
        <PublicWebsite {...commonProps} />
      )}
    </Suspense>
  );
};
