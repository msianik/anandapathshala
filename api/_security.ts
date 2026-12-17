import { initializeApp, cert, applicationDefault, getApps, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

declare const process: {
  env: Record<string, string | undefined>;
};

export interface VercelReqLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export interface VercelResLike {
  status: (code: number) => VercelResLike;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

export interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: string;
  isAdmin: boolean;
}

const SUPER_ADMIN_EMAIL = 'msianik.bd@gmail.com';
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: VercelReqLike): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim();
  }
  return 'unknown';
}

const EXACT_ALLOWED_ORIGINS = new Set<string>([
  'https://anandapathshala.web.app',
  'https://anandapathshala.firebaseapp.com',
  'https://ananda-pathshala-api-597589396096.asia-south1.run.app',
  'https://gen-lang-client-0036381817.web.app',
  'https://gen-lang-client-0036381817.firebaseapp.com',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'capacitor://localhost',
  'https://localhost',
]);

export function applyApiCors(req: VercelReqLike, res: VercelResLike): boolean {
  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin.replace(/\/$/, '') : '';
  const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');

  const isAllowedOrigin =
    !origin ||
    EXACT_ALLOWED_ORIGINS.has(origin) ||
    (appUrl.length > 0 && origin === appUrl);

  if (isAllowedOrigin && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  return isAllowedOrigin;
}

export function checkApiRateLimit(
  req: VercelReqLike,
  scope: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const key = `${scope}|${getClientIp(req)}`;
  const entry = rateLimitBuckets.get(key);

  if (entry && now < entry.resetAt) {
    if (entry.count >= maxRequests) {
      return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
    }
    entry.count += 1;
    return { allowed: true };
  }

  rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
  if (rateLimitBuckets.size > 1000) {
    for (const [k, v] of rateLimitBuckets.entries()) {
      if (now >= v.resetAt) rateLimitBuckets.delete(k);
    }
  }
  return { allowed: true };
}

export function getSharedAdminApp(): App | null {
  const existing = getApps();
  if (existing.length > 0) return existing[0];

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawJson);
      return initializeApp({
        credential: cert(parsed),
        projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0036381817',
      });
    } catch (err) {
      console.error('[_security] Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON:', err);
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
  }

  // Native Google Cloud Run / GCP Application Default Credentials (no static key needed!)
  if (process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      return initializeApp({
        credential: applicationDefault(),
        projectId: process.env.GOOGLE_CLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0036381817',
      });
    } catch (err) {
      console.error('[_security] Failed to initialize with Google Cloud ADC:', err);
    }
  }

  return null;
}

export async function verifyFirebaseBearerToken(
  req: VercelReqLike
): Promise<{ configured: boolean; caller: VerifiedCaller | null }> {
  const adminApp = getSharedAdminApp();
  if (!adminApp) {
    return { configured: false, caller: null };
  }

  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || !raw.startsWith('Bearer ')) {
    return { configured: true, caller: null };
  }

  const token = raw.slice('Bearer '.length).trim();
  if (!token) {
    return { configured: true, caller: null };
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    const claimRole = typeof decoded.role === 'string' ? decoded.role : '';
    const resolvedRole =
      claimRole || (emailVerified && email === SUPER_ADMIN_EMAIL ? 'super_admin' : '');
    const isAdmin =
      Boolean(decoded.isAdmin) ||
      ['super_admin', 'admin', 'principal', 'director'].includes(resolvedRole) ||
      (emailVerified && email === SUPER_ADMIN_EMAIL);

    return {
      configured: true,
      caller: {
        uid: decoded.uid,
        email,
        emailVerified,
        role: resolvedRole,
        isAdmin,
      },
    };
  } catch {
    return { configured: true, caller: null };
  }
}
