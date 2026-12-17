import crypto from 'crypto';
import { initializeApp, cert, applicationDefault, getApps, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

declare const process: {
  env: Record<string, string | undefined>;
};

interface VercelReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

interface StoredPortalAccount {
  id: string;
  nameBn: string;
  nameEn?: string;
  role: string;
  roleTitleBn?: string;
  portalNameBn?: string;
  email?: string;
  phone?: string;
  username?: string;
  passwordHint?: string;
  passwordHash?: string;
  avatarUrl?: string;
  directorId?: string;
  studentId?: string;
  className?: string;
  isAccessDisabled?: boolean;
  [key: string]: unknown;
}

const DEFAULT_DATABASE_ID =
  'ai-studio-kindergartenscho-9ee82096-0aea-4672-a0ef-ed73933e59d3';
const SUPER_ADMIN_EMAIL = 'msianik.bd@gmail.com';
const ADMIN_ROLES = new Set(['super_admin', 'admin', 'principal', 'director']);

// Warm-instance brute-force rate limiter (per IP + identifier)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (entry && now < entry.resetAt) {
    if (entry.count >= MAX_ATTEMPTS) {
      return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
    }
    return { allowed: true };
  }
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts.entries()) {
      if (now >= v.resetAt) loginAttempts.delete(k);
    }
  }
  return { allowed: true };
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (entry && now < entry.resetAt) {
    entry.count += 1;
  } else {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }
}

function clearAttempts(key: string): void {
  loginAttempts.delete(key);
}

function getClientIp(req: VercelReq): string {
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

function getFirebaseAdminApp(): App | null {
  const existing = getApps();
  if (existing.length > 0) {
    return existing[0];
  }

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawJson);
      return initializeApp({
        credential: cert(parsed),
        projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0036381817',
      });
    } catch (err) {
      console.error('[auth-login] Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON:', err);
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
      console.error('[auth-login] Failed to initialize with Google Cloud ADC:', err);
    }
  }

  return null;
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function normalizePhone(input: string): string {
  const bnToEn: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return input
    .replace(/[০-৯]/g, (d) => bnToEn[d] ?? d)
    .replace(/[^\d]/g, '');
}

function sanitizeAccountForClient(acc: StoredPortalAccount): Omit<StoredPortalAccount, 'passwordHint' | 'passwordHash'> {
  const { passwordHint: _ph, passwordHash: _hash, ...safe } = acc;
  return safe;
}

function setCorsHeaders(req: VercelReq, res: VercelRes): void {
  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : '';
  const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  const isAllowedOrigin =
    !origin ||
    origin === appUrl ||
    origin.endsWith('.web.app') ||
    origin.endsWith('.firebaseapp.com') ||
    origin.endsWith('.run.app') ||
    origin.endsWith('.vercel.app') ||
    origin.endsWith('.netlify.app') ||
    origin.startsWith('http://localhost:') ||
    origin.startsWith('http://127.0.0.1:') ||
    origin.startsWith('capacitor://') ||
    origin.startsWith('https://localhost');

  if (isAllowedOrigin && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed. Use POST.' });
    return;
  }

  const adminApp = getFirebaseAdminApp();
  if (!adminApp) {
    res.status(503).json({
      ok: false,
      code: 'AUTH_BACKEND_NOT_CONFIGURED',
      errorBn:
        'সার্ভারে Firebase Admin সিকিউরিটি কনফিগার করা হয়নি। Vercel-এ FIREBASE_SERVICE_ACCOUNT_JSON যোগ করুন অথবা Google দিয়ে লগইন করুন।',
    });
    return;
  }

  let body: {
    mode?: 'credentials' | 'google';
    identifier?: string;
    password?: string;
    idToken?: string;
  } = {};
  try {
    body =
      typeof req.body === 'string'
        ? JSON.parse(req.body || '{}')
        : ((req.body || {}) as typeof body);
  } catch {
    res.status(400).json({ ok: false, errorBn: 'অবৈধ রিকোয়েস্ট ফরম্যাট।' });
    return;
  }

  const adminAuth = getAuth(adminApp);
  const databaseId = process.env.FIREBASE_DATABASE_ID || DEFAULT_DATABASE_ID;
  const adminDb = getFirestore(adminApp, databaseId);

  try {
    const accountsRef = adminDb.collection('portal_data').doc('portal_accounts');
    const accountsSnap = await accountsRef.get();
    const accounts: StoredPortalAccount[] = accountsSnap.exists && Array.isArray(accountsSnap.data()?.items)
      ? (accountsSnap.data()?.items as StoredPortalAccount[])
      : [];

    // Mode 1: Google Sign-In Verification & Custom Claims Sync
    if (body.mode === 'google' || body.idToken) {
      const idToken = (body.idToken || '').trim();
      if (!idToken) {
        res.status(400).json({ ok: false, errorBn: 'Google আইডি টোকেন পাওয়া যায়নি।' });
        return;
      }

      const decoded = await adminAuth.verifyIdToken(idToken, true);
      if (!decoded.email || !decoded.email_verified) {
        res.status(403).json({
          ok: false,
          errorBn: 'আপনার Google ইমেইলটি ভেরিফাইড নয়।',
        });
        return;
      }

      const emailLower = decoded.email.toLowerCase();
      let matched = accounts.find((a) => (a.email || '').toLowerCase() === emailLower);

      if (!matched && emailLower === SUPER_ADMIN_EMAIL) {
        matched = {
          id: 'acc-super-admin',
          nameBn: 'এম এস আই অনিক',
          nameEn: 'MSI Anik',
          role: 'super_admin',
          roleTitleBn: 'সুপার অ্যাডমিন · সম্মানিত পরিচালক ও আইটি হেড',
          portalNameBn: 'সুপার অ্যাডমিন ও কেন্দ্রীয় নিয়ন্ত্রণ পোর্টাল',
          email: SUPER_ADMIN_EMAIL,
          username: 'anik',
        };
      }

      if (!matched) {
        res.status(403).json({
          ok: false,
          errorBn: 'এই Google ইমেইলটি আনন্দ পাঠশালা পোর্টালে নিবন্ধিত নয়।',
        });
        return;
      }

      if (matched.isAccessDisabled) {
        res.status(403).json({
          ok: false,
          errorBn: '🚫 আপনার অ্যাকাউন্টটির অ্যাক্সেস বর্তমানে স্থগিত (Blocked) রয়েছে।',
        });
        return;
      }

      const claims = {
        role: matched.role,
        accountId: matched.id,
        studentId: matched.studentId || null,
        directorId: matched.directorId || null,
        isAdmin: ADMIN_ROLES.has(matched.role),
      };

      await adminAuth.setCustomUserClaims(decoded.uid, claims);

      res.status(200).json({
        ok: true,
        account: sanitizeAccountForClient(matched),
        claimsUpdated: true,
      });
      return;
    }

    // Mode 2: Username / Phone / Email + Password Verification
    const identifier = (body.identifier || '').trim();
    const password = (body.password || '').trim();
    if (!identifier || !password) {
      res.status(400).json({
        ok: false,
        errorBn: 'অনুগ্রহ করে ইউজার আইডি ও পাসওয়ার্ড প্রদান করুন।',
      });
      return;
    }

    const rateKey = `${getClientIp(req)}|${identifier.toLowerCase()}`;
    const rateCheck = checkRateLimit(rateKey);
    if (!rateCheck.allowed) {
      res.status(429).json({
        ok: false,
        errorBn: `অতিরিক্ত ভুল চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে ${Math.ceil((rateCheck.retryAfterSec || 60) / 60)} মিনিট পর চেষ্টা করুন।`,
      });
      return;
    }

    const idLower = identifier.toLowerCase();
    const idPhone = normalizePhone(identifier);

    const matchedIndex = accounts.findIndex((acc) => {
      if ((acc.username || '').trim().toLowerCase() === idLower) return true;
      if ((acc.email || '').trim().toLowerCase() === idLower) return true;
      if (idPhone.length >= 6 && normalizePhone(acc.phone || '') === idPhone) return true;
      if (acc.id === identifier) return true;
      return false;
    });

    if (matchedIndex === -1) {
      recordFailedAttempt(rateKey);
      res.status(401).json({
        ok: false,
        errorBn: 'ইউজার আইডি অথবা পাসওয়ার্ড সঠিক নয়।',
      });
      return;
    }

    const matched = accounts[matchedIndex];
    if (matched.isAccessDisabled) {
      res.status(403).json({
        ok: false,
        errorBn: '🚫 আপনার অ্যাকাউন্টটির অ্যাক্সেস বর্তমানে সুপার অ্যাডমিন কর্তৃক স্থগিত (Blocked) রয়েছে।',
      });
      return;
    }

    let passwordValid = false;
    let needsHashUpgrade = false;

    if (matched.passwordHash && matched.passwordHash.startsWith('scrypt$')) {
      passwordValid = verifyPasswordHash(password, matched.passwordHash);
    } else if (matched.passwordHint && matched.passwordHint.length > 0) {
      passwordValid = timingSafeStringEqual(password, matched.passwordHint);
      if (passwordValid) {
        needsHashUpgrade = true;
      }
    }

    if (!passwordValid) {
      recordFailedAttempt(rateKey);
      res.status(401).json({
        ok: false,
        errorBn: 'ইউজার আইডি অথবা পাসওয়ার্ড সঠিক নয়।',
      });
      return;
    }

    clearAttempts(rateKey);

    // Opportunistically migrate legacy plaintext passwordHint to salted scrypt hash
    if (needsHashUpgrade) {
      try {
        const updatedAccounts = [...accounts];
        const { passwordHint: _removed, ...rest } = matched;
        updatedAccounts[matchedIndex] = {
          ...rest,
          passwordHash: hashPasswordScrypt(password),
        };
        await accountsRef.set(
          {
            items: updatedAccounts,
            updatedAt: new Date().toISOString(),
            updatedAtMs: Date.now(),
            count: updatedAccounts.length,
          },
          { merge: true }
        );
      } catch (upgradeErr) {
        console.warn('[auth-login] Password hash upgrade skipped:', upgradeErr);
      }
    }

    const safeUid = `portal_${matched.id.replace(/[^a-zA-Z0-9_\-]/g, '_')}`.slice(0, 128);
    const claims = {
      role: matched.role,
      accountId: matched.id,
      studentId: matched.studentId || null,
      directorId: matched.directorId || null,
      isAdmin: ADMIN_ROLES.has(matched.role),
    };

    const customToken = await adminAuth.createCustomToken(safeUid, claims);

    res.status(200).json({
      ok: true,
      customToken,
      account: sanitizeAccountForClient(matched),
    });
  } catch (err) {
    console.error('[auth-login] Error:', err);
    res.status(500).json({
      ok: false,
      errorBn: 'লগইন যাচাই করতে সার্ভার ত্রুটি হয়েছে। একটু পর আবার চেষ্টা করুন।',
    });
  }
}
