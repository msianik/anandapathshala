import crypto from 'crypto';
import { initializeApp, cert, applicationDefault, getApps, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { applyApiCors } from './_security';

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
  assignedClass?: string;
  rollNo?: string;
  isAccessDisabled?: boolean;
  [key: string]: unknown;
}

interface StoredStudentRecord {
  id?: string;
  rollNo?: string;
  nameBn?: string;
  nameEn?: string;
  className?: string;
  emergencyPhone?: string;
  email?: string;
  username?: string;
  password?: string;
  photoUrl?: string;
  portalRole?: string;
}

interface StoredTeacherRecord {
  id?: string;
  nameBn?: string;
  nameEn?: string;
  designationBn?: string;
  departmentBn?: string;
  staffCategory?: string;
  phone?: string;
  email?: string;
  username?: string;
  password?: string;
  photoUrl?: string;
  portalRole?: string;
  assignedClass?: string;
}

interface StoredDirectorRecord {
  id?: string;
  nameBn?: string;
  nameEn?: string;
  roleBn?: string;
  phone?: string;
  email?: string;
  username?: string;
  password?: string;
  photoUrl?: string;
  portalRole?: string;
}

const DEFAULT_DATABASE_ID =
  'ai-studio-kindergartenscho-9ee82096-0aea-4672-a0ef-ed73933e59d3';
const DEFAULT_PORTAL_PASSWORD = process.env.DEFAULT_PORTAL_PASSWORD || 'Ananda123#';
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

const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

function convertBnDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d);
}

function normalizeIdentifier(input: string): string {
  return convertBnDigits(input).trim().toLowerCase();
}

function normalizePhone(input: string): string {
  const digits = convertBnDigits(input).replace(/[^\d]/g, '');
  if (digits.length === 13 && digits.startsWith('880')) {
    return `0${digits.slice(3)}`;
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `0${digits}`;
  }
  return digits;
}

function resolveEffectivePassword(raw?: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned || cleaned === '123456') return DEFAULT_PORTAL_PASSWORD;
  return cleaned;
}

function sanitizeAccountForClient(acc: StoredPortalAccount): Omit<StoredPortalAccount, 'passwordHint' | 'passwordHash'> {
  const { passwordHint: _ph, passwordHash: _hash, ...safe } = acc;
  return safe;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const originAllowed = applyApiCors(req, res);

  if (req.method === 'OPTIONS') {
    res.status(originAllowed ? 204 : 403).end();
    return;
  }

  if (!originAllowed) {
    res.status(403).json({ ok: false, errorBn: 'এই ডোমেইন থেকে অনুরোধ অনুমোদিত নয়।' });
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
    const portalCollection = adminDb.collection('portal_data');
    const accountsRef = portalCollection.doc('portal_accounts');
    const [accountsSnap, studentsSnap, teachersSnap, directorsSnap] = await Promise.all([
      accountsRef.get(),
      portalCollection.doc('students').get(),
      portalCollection.doc('teachers').get(),
      portalCollection.doc('directors').get(),
    ]);

    const rawPortalAccounts: StoredPortalAccount[] =
      accountsSnap.exists && Array.isArray(accountsSnap.data()?.items)
        ? (accountsSnap.data()?.items as StoredPortalAccount[])
        : [];

    const accounts: StoredPortalAccount[] = rawPortalAccounts.map((a) => ({ ...a }));
    const rawIndexById = new Map<string, number>();
    rawPortalAccounts.forEach((a, idx) => {
      if (a.id) rawIndexById.set(a.id, idx);
    });

    // Merge Student accounts from portal_data/students so every student can log in
    // even if their account was not manually edited in portal_accounts
    const students: StoredStudentRecord[] =
      studentsSnap.exists && Array.isArray(studentsSnap.data()?.items)
        ? (studentsSnap.data()?.items as StoredStudentRecord[])
        : [];

    for (const std of students) {
      if (!std || !std.id) continue;
      const normRoll = convertBnDigits(String(std.rollNo || '01')).replace(/[^a-zA-Z0-9]/g, '');
      const username =
        (std.username || '').trim() ||
        (std.id === 'std-1' ? 'parent' : `std${normRoll || std.id.replace('std-', '')}`);
      const accId = std.id === 'std-1' ? 'acc-parent' : `acc-std-${std.id}`;
      const cleanPhone = normalizePhone(String(std.emergencyPhone || ''));
      const effectivePass = resolveEffectivePassword(std.password);

      const existing = accounts.find(
        (a) => a.id === accId || (a.studentId && a.studentId === std.id)
      );

      if (existing) {
        if (!existing.rollNo && std.rollNo) existing.rollNo = String(std.rollNo);
        if (!existing.phone && cleanPhone) existing.phone = cleanPhone;
        if (!existing.username && username) existing.username = username;
        if (!existing.className && std.className) existing.className = std.className;
        if (!existing.assignedClass && std.className) existing.assignedClass = std.className;
        if (!existing.passwordHash && !(existing.passwordHint || '').trim()) {
          existing.passwordHint = effectivePass;
        }
      } else {
        const studentNum = std.id.replace('std-zk-', '');
        const fallbackPhoto =
          studentNum && studentNum !== std.id
            ? `/assets/students/${studentNum}.jpg`
            : '/assets/biddalay/student_hasin.jpg';
        accounts.push({
          id: accId,
          nameBn: std.nameBn || username,
          nameEn: std.nameEn || std.nameBn || username,
          role: std.portalRole || 'parent',
          roleTitleBn: 'student',
          portalNameBn: 'শিক্ষার্থী ও অভিভাবক পোর্টাল',
          email: std.email || `${username}@anandapathshala.edu.bd`,
          phone: cleanPhone,
          username,
          passwordHint: effectivePass,
          avatarUrl: std.photoUrl || fallbackPhoto,
          studentId: std.id,
          className: std.className,
          assignedClass: std.className,
          rollNo: std.rollNo ? String(std.rollNo) : undefined,
        });
      }
    }

    // Merge Teacher accounts from portal_data/teachers if not already present
    const teachers: StoredTeacherRecord[] =
      teachersSnap.exists && Array.isArray(teachersSnap.data()?.items)
        ? (teachersSnap.data()?.items as StoredTeacherRecord[])
        : [];

    for (const tch of teachers) {
      if (!tch || !tch.id) continue;
      const role =
        tch.portalRole ||
        ((tch.designationBn || '').includes('প্রিন্সিপাল')
          ? 'principal'
          : tch.staffCategory === 'support_staff' ||
            (tch.designationBn || '').includes('সিকিউরিটি') ||
            (tch.designationBn || '').includes('স্টাফ')
          ? 'gate_security'
          : 'teacher');
      const username =
        (tch.username || '').trim() ||
        (role === 'principal'
          ? 'principal'
          : (tch.nameEn || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || `tch_${tch.id}`);
      const accId = `acc-tch-${tch.id}`;
      const existing = accounts.find(
        (a) => a.id === accId || normalizeIdentifier(a.username || '') === normalizeIdentifier(username)
      );
      if (existing) {
        if (!existing.passwordHash && !(existing.passwordHint || '').trim()) {
          existing.passwordHint = resolveEffectivePassword(tch.password);
        }
      } else {
        accounts.push({
          id: accId,
          nameBn: tch.nameBn || username,
          nameEn: tch.nameEn || tch.nameBn || username,
          role,
          roleTitleBn: `${tch.designationBn || 'শিক্ষক'}${tch.departmentBn ? ` (${tch.departmentBn})` : ''}`,
          portalNameBn: role === 'principal' ? 'প্রধান শিক্ষক পোর্টাল' : 'শিক্ষক পোর্টাল',
          email: tch.email || `${username}@anandapathshala.edu.bd`,
          phone: normalizePhone(String(tch.phone || '')),
          username,
          passwordHint: resolveEffectivePassword(tch.password),
          avatarUrl: tch.photoUrl || '/assets/fb/logo.jpg',
          assignedClass: tch.assignedClass || 'Nursery',
        });
      }
    }

    // Merge Director accounts from portal_data/directors if not already present
    const directors: StoredDirectorRecord[] =
      directorsSnap.exists && Array.isArray(directorsSnap.data()?.items)
        ? (directorsSnap.data()?.items as StoredDirectorRecord[])
        : [];

    for (const dir of directors) {
      if (!dir || !dir.id) continue;
      const username = (dir.username || '').trim() || `dir_${dir.id}`;
      const accId = `acc-dir-${dir.id}`;
      const existing = accounts.find(
        (a) =>
          a.id === accId ||
          (a.directorId && a.directorId === dir.id) ||
          normalizeIdentifier(a.username || '') === normalizeIdentifier(username)
      );
      if (existing) {
        if (!existing.passwordHash && !(existing.passwordHint || '').trim()) {
          existing.passwordHint = resolveEffectivePassword(dir.password);
        }
      } else {
        accounts.push({
          id: accId,
          nameBn: dir.nameBn || username,
          nameEn: dir.nameEn || dir.nameBn || username,
          role: dir.portalRole || 'director',
          roleTitleBn: dir.roleBn || 'পরিচালক',
          portalNameBn: 'পরিচালনা পর্ষদ পোর্টাল',
          email: dir.email || `${username}@anandapathshala.edu.bd`,
          phone: normalizePhone(String(dir.phone || '')),
          username,
          passwordHint: resolveEffectivePassword(dir.password),
          avatarUrl: dir.photoUrl || '/assets/fb/logo.jpg',
          directorId: dir.id,
        });
      }
    }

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

    const idLower = normalizeIdentifier(identifier);
    const idPhone = normalizePhone(identifier);

    const matchedIndex = accounts.findIndex((acc) => {
      if (normalizeIdentifier(acc.username || '') === idLower) return true;
      const accEmail = (acc.email || '').trim().toLowerCase();
      if (accEmail && accEmail === idLower) return true;
      if (accEmail.includes('@') && accEmail.split('@')[0].trim() === idLower) return true;
      if (idPhone.length >= 6 && normalizePhone(acc.phone || '') === idPhone) return true;
      if (acc.id === identifier) return true;
      if (acc.rollNo) {
        const normRoll = convertBnDigits(String(acc.rollNo)).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        if (normRoll && (normRoll === idLower || `std${normRoll}` === idLower)) return true;
      }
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

    const rawHint = (matched.passwordHint || '').trim();
    const effectiveHint = rawHint === '123456' ? DEFAULT_PORTAL_PASSWORD : rawHint;

    // Check explicit passwordHint first so admin password resets always take effect
    if (effectiveHint.length > 0 && timingSafeStringEqual(password, effectiveHint)) {
      passwordValid = true;
      needsHashUpgrade = true;
    } else if (matched.passwordHash && matched.passwordHash.startsWith('scrypt$')) {
      passwordValid = verifyPasswordHash(password, matched.passwordHash);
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
    // for accounts persisted in portal_data/portal_accounts
    const rawIdx = rawIndexById.get(matched.id);
    if (needsHashUpgrade && rawIdx !== undefined) {
      try {
        const updatedAccounts = [...rawPortalAccounts];
        const { passwordHint: _removed, ...rest } = updatedAccounts[rawIdx];
        updatedAccounts[rawIdx] = {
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
