import { CURRENT_APP_VERSION } from '../components/AppUpdateChecker';

const HEAL_ATTEMPT_KEY = 'ap_self_heal_last_attempt';
const HEAL_COUNT_KEY = 'ap_self_heal_count';
const REPORTED_ERRORS_KEY = 'ap_reported_error_fingerprints';
const HEAL_COOLDOWN_MS = 60_000; // 60s window
const MAX_HEAL_ATTEMPTS_PER_WINDOW = 1;
const REPORT_DEDUP_MS = 5 * 60_000; // 5 mins per client per error fingerprint

export interface ClientErrorReport {
  type: 'react_boundary' | 'window_error' | 'unhandled_rejection' | 'vite_preload' | 'manual_test';
  message: string;
  stack?: string;
  componentStack?: string;
  url: string;
  pathname: string;
  portalHint: string;
  appVersion: string;
  userAgent: string;
  online: boolean;
  isCacheOrChunkError: boolean;
  autoHealAttempted: boolean;
  autoHealSucceeded?: boolean;
  timestamp: string;
}

/**
 * Detects whether an error is caused by stale PWA cache, missing code-split chunk,
 * or HTML returned instead of a JS/CSS asset after a new deployment.
 */
export function isCacheOrChunkError(error: unknown): boolean {
  const text = extractErrorText(error).toLowerCase();
  const patterns = [
    'chunkloaderror',
    'loading chunk',
    'loading css chunk',
    'failed to fetch dynamically imported module',
    'importing a module script failed',
    'error loading dynamically imported module',
    'unable to preload css',
    'unexpected token \'<\'',
    'unexpected token <',
    'dynamically imported module',
    'failed to load module script',
  ];
  return patterns.some((p) => text.includes(p));
}

export function extractErrorText(error: unknown): string {
  if (!error) return 'Unknown error';
  if (typeof error === 'string') return error;
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

/**
 * Flushes all Cache Storage buckets and unregisters stale Service Workers
 * so the browser fetches fresh bundles from Vercel on reload.
 */
export async function clearAllBrowserCachesAndSW(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheNames = await window.caches.keys();
      await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
    }
  } catch {
    // Ignore storage access restrictions
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {
    // Ignore SW unregister errors
  }
}

/**
 * Performs a safe, loop-protected cache-clear + hard reload.
 * Returns true if a reload was triggered, false if cooldown/limit prevented another reload.
 */
export async function attemptAutoHeal(reason: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const now = Date.now();
    const lastAttempt = Number(sessionStorage.getItem(HEAL_ATTEMPT_KEY) || '0');
    const count = Number(sessionStorage.getItem(HEAL_COUNT_KEY) || '0');

    if (now - lastAttempt < HEAL_COOLDOWN_MS && count >= MAX_HEAL_ATTEMPTS_PER_WINDOW) {
      return false;
    }

    const nextCount = now - lastAttempt < HEAL_COOLDOWN_MS ? count + 1 : 1;
    sessionStorage.setItem(HEAL_ATTEMPT_KEY, String(now));
    sessionStorage.setItem(HEAL_COUNT_KEY, String(nextCount));

    console.warn(`[SelfHealingAgent] Auto-healing triggered (${reason}). Clearing caches & reloading...`);
    await clearAllBrowserCachesAndSW();

    const url = new URL(window.location.href);
    url.searchParams.set('_heal', String(now));
    window.location.replace(url.toString());
    return true;
  } catch {
    return false;
  }
}

/**
 * Forces a manual full cache flush + reload (used by recovery UI & update button).
 */
export async function forceCleanReload(): Promise<void> {
  try {
    sessionStorage.removeItem(HEAL_COUNT_KEY);
    sessionStorage.removeItem(HEAL_ATTEMPT_KEY);
  } catch {
    // Ignore
  }
  await clearAllBrowserCachesAndSW();
  const url = new URL(window.location.href);
  url.searchParams.set('_refresh', String(Date.now()));
  window.location.replace(url.toString());
}

function detectPortalHint(): string {
  try {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('admin')) return 'Admin Portal';
    if (path.includes('teacher')) return 'Teacher Portal';
    if (path.includes('parent') || path.includes('student')) return 'Student/Parent Portal';

    // Check common persisted role/session hints in localStorage
    const storedRole =
      localStorage.getItem('ap_user_role') ||
      localStorage.getItem('ananda_pathshala_role') ||
      localStorage.getItem('activeRole');
    if (storedRole) return `Portal (${storedRole})`;
  } catch {
    // Ignore
  }
  return 'Public / General Portal';
}

function isRecentlyReported(fingerprint: string): boolean {
  try {
    const raw = sessionStorage.getItem(REPORTED_ERRORS_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    const lastSent = map[fingerprint] || 0;
    if (now - lastSent < REPORT_DEDUP_MS) {
      return true;
    }
    // Prune expired entries & record current
    const cleaned: Record<string, number> = {};
    for (const [k, ts] of Object.entries(map)) {
      if (now - ts < REPORT_DEDUP_MS) cleaned[k] = ts;
    }
    cleaned[fingerprint] = now;
    sessionStorage.setItem(REPORTED_ERRORS_KEY, JSON.stringify(cleaned));
    return false;
  } catch {
    return false;
  }
}

/**
 * Sends a structured error report to the Vercel AI Diagnostic Agent (/api/error-agent).
 */
export async function reportErrorToAgent(
  params: Omit<ClientErrorReport, 'url' | 'pathname' | 'portalHint' | 'appVersion' | 'userAgent' | 'online' | 'timestamp'>
): Promise<void> {
  if (typeof window === 'undefined') return;

  const fingerprint = `${params.type}|${params.message.slice(0, 140)}|${window.location.pathname}`;
  if (params.type !== 'manual_test' && isRecentlyReported(fingerprint)) {
    return;
  }

  const payload: ClientErrorReport = {
    ...params,
    message: params.message.slice(0, 1000),
    stack: params.stack?.slice(0, 3500),
    componentStack: params.componentStack?.slice(0, 2000),
    url: window.location.href,
    pathname: window.location.pathname,
    portalHint: detectPortalHint(),
    appVersion: CURRENT_APP_VERSION,
    userAgent: navigator.userAgent,
    online: navigator.onLine,
    timestamp: new Date().toISOString(),
  };

  try {
    let headers: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      const { getAuthorizedJsonHeaders } = await import('../lib/firebase');
      headers = await getAuthorizedJsonHeaders();
    } catch {}
    await fetch('/api/error-agent', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Fail silently if offline or running in local static preview without /api
  }
}

let listenersInitialized = false;
let lastHiddenAt = 0;
let swControllerChangedWhileHidden = false;
const SW_RELOAD_GUARD_KEY = 'ap_sw_controller_reloaded';
const STALE_RESUME_THRESHOLD_MS = 3 * 60_000; // 3 minutes in background

/**
 * Unlocks any stuck body/html scroll or pointer-events traps left behind by modals
 * and nudges mobile WebKit/Chrome compositors after waking from background.
 */
export function unlockMobileScrollAndTouch(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const html = document.documentElement;
    const body = document.body;
    if (html) {
      if (html.style.overflow === 'hidden') html.style.overflow = '';
      if (html.style.overflowY === 'hidden') html.style.overflowY = '';
      if (html.style.pointerEvents === 'none') html.style.pointerEvents = '';
      if (html.style.touchAction === 'none') html.style.touchAction = '';
    }
    if (body) {
      if (body.style.overflow === 'hidden') body.style.overflow = '';
      if (body.style.overflowY === 'hidden') body.style.overflowY = '';
      if (body.style.position === 'fixed') body.style.position = '';
      if (body.style.pointerEvents === 'none') body.style.pointerEvents = '';
      if (body.style.touchAction === 'none') body.style.touchAction = '';
    }
    // Wake up frozen mobile WebKit / Chrome PWA touch & scroll compositor layer
    window.requestAnimationFrame(() => {
      try {
        const y = window.scrollY;
        window.scrollTo(0, y);
      } catch {
        // Ignore
      }
    });
  } catch {
    // Ignore
  }
}

/**
 * Prevents the classic mobile Home Screen bookmark / PWA freeze where closing and
 * reopening the app leaves the screen visible but completely unresponsive to scroll or taps.
 */
function initMobileResumeRecovery(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const isStandaloneOrMobile = () => {
    try {
      const standalone =
        Boolean((window.navigator as { standalone?: boolean }).standalone) ||
        window.matchMedia('(display-mode: standalone)').matches;
      const mobileUa = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
      return standalone || mobileUa;
    } catch {
      return false;
    }
  };

  // 1. Mobile bfcache restore: frozen JS listeners & touch layers need a clean reload
  window.addEventListener('pageshow', (event) => {
    unlockMobileScrollAndTouch();
    if (event.persisted) {
      window.location.reload();
    }
  });

  // 2. Page Lifecycle API resume (Android Chrome freezes backgrounded tabs/PWAs)
  document.addEventListener('resume', () => {
    unlockMobileScrollAndTouch();
    if (isStandaloneOrMobile()) {
      window.location.reload();
    }
  });

  // 3. Track background duration & Service Worker controller changes
  // Only reload when an EXISTING service worker is replaced by a newer version —
  // NEVER reload on the first-ever visit when controller was initially null.
  if ('serviceWorker' in navigator) {
    const hadInitialController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadInitialController) return;
      if (document.visibilityState === 'hidden') {
        swControllerChangedWhileHidden = true;
        return;
      }
      try {
        const lastReload = Number(sessionStorage.getItem(SW_RELOAD_GUARD_KEY) || '0');
        if (Date.now() - lastReload > 30_000) {
          sessionStorage.setItem(SW_RELOAD_GUARD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignore
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      lastHiddenAt = Date.now();
      return;
    }

    // Returned to foreground
    unlockMobileScrollAndTouch();

    const hiddenDuration = lastHiddenAt > 0 ? Date.now() - lastHiddenAt : 0;
    lastHiddenAt = 0;

    // If a new SW activated while hidden, or mobile PWA slept > 3 mins, reload cleanly
    if (swControllerChangedWhileHidden) {
      swControllerChangedWhileHidden = false;
      window.location.reload();
      return;
    }

    if (isStandaloneOrMobile() && hiddenDuration >= STALE_RESUME_THRESHOLD_MS) {
      window.location.reload();
    }
  });

  window.addEventListener('focus', () => {
    unlockMobileScrollAndTouch();
  });
}

/**
 * Installs global self-healing & monitoring listeners once at application boot.
 */
export function initSelfHealingListeners(): void {
  if (typeof window === 'undefined' || listenersInitialized) return;
  listenersInitialized = true;

  // Enable mobile Home Screen / PWA resume & bfcache freeze protection
  initMobileResumeRecovery();

  // Clean temporary _heal / _refresh query params from the address bar after successful load
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('_heal') || url.searchParams.has('_refresh')) {
      url.searchParams.delete('_heal');
      url.searchParams.delete('_refresh');
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
    }
  } catch {
    // Ignore
  }

  // 1. Vite official preload error hook (stale JS/CSS chunks after deployment)
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const err = (event as CustomEvent).detail || event;
    const msg = extractErrorText(err);
    void attemptAutoHeal('vite:preloadError').then((reloaded) => {
      if (!reloaded) {
        void reportErrorToAgent({
          type: 'vite_preload',
          message: msg || 'Vite preload error persisted after auto-heal',
          stack: err instanceof Error ? err.stack : undefined,
          isCacheOrChunkError: true,
          autoHealAttempted: true,
          autoHealSucceeded: false,
        });
      }
    });
  });

  // 2. Global uncaught synchronous errors & script load errors
  window.addEventListener(
    'error',
    (event) => {
      // Detect failed <script> or <link> tag loads (stale chunk URLs)
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
        const src = (target as HTMLScriptElement).src || (target as HTMLLinkElement).href || '';
        if (src.includes('/assets/') || src.endsWith('.js') || src.endsWith('.css')) {
          void attemptAutoHeal(`asset-load-fail:${src}`).then((reloaded) => {
            if (!reloaded) {
              void reportErrorToAgent({
                type: 'window_error',
                message: `Asset failed to load: ${src}`,
                isCacheOrChunkError: true,
                autoHealAttempted: true,
                autoHealSucceeded: false,
              });
            }
          });
          return;
        }
      }

      const error = event.error;
      const message = event.message || extractErrorText(error);
      if (!message || message === 'ResizeObserver loop limit exceeded' || message === 'Script error.') {
        return;
      }

      const chunkErr = isCacheOrChunkError(error || message);
      if (chunkErr) {
        void attemptAutoHeal('window.error:chunk').then((reloaded) => {
          if (!reloaded) {
            void reportErrorToAgent({
              type: 'window_error',
              message,
              stack: error instanceof Error ? error.stack : undefined,
              isCacheOrChunkError: true,
              autoHealAttempted: true,
              autoHealSucceeded: false,
            });
          }
        });
        return;
      }

      void reportErrorToAgent({
        type: 'window_error',
        message,
        stack: error instanceof Error ? error.stack : undefined,
        isCacheOrChunkError: false,
        autoHealAttempted: false,
      });
    },
    true
  );

  // 3. Global unhandled promise rejections (lazy imports, API/Firebase failures)
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message = extractErrorText(reason);
    if (!message || message === 'Unknown error') return;

    const chunkErr = isCacheOrChunkError(reason);
    if (chunkErr) {
      event.preventDefault();
      void attemptAutoHeal('unhandledrejection:chunk').then((reloaded) => {
        if (!reloaded) {
          void reportErrorToAgent({
            type: 'unhandled_rejection',
            message,
            stack: reason instanceof Error ? reason.stack : undefined,
            isCacheOrChunkError: true,
            autoHealAttempted: true,
            autoHealSucceeded: false,
          });
        }
      });
      return;
    }

    void reportErrorToAgent({
      type: 'unhandled_rejection',
      message,
      stack: reason instanceof Error ? reason.stack : undefined,
      isCacheOrChunkError: false,
      autoHealAttempted: false,
    });
  });
}
