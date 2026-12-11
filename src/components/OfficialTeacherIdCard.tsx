import React, { useState, useEffect } from 'react';
import { QrCode, Phone } from 'lucide-react';
import { TeacherMember } from '../types/school';

export const FACEBOOK_PAGE_URL = 'https://www.facebook.com/AnandaPathshalaKushtia';

const BENGALI_TO_ENGLISH_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => BENGALI_TO_ENGLISH_DIGITS[d] || d);
}

/**
 * Resolves known missing `teacher_*.jpg` photo paths (including cached localStorage entries)
 * to real existing photos in `/assets/biddalay/`.
 */
export function resolveTeacherPhotoUrl(teacher: TeacherMember): string {
  const bio = (teacher.biometricEnrollId || '').trim().toUpperCase();
  const idCode = (teacher.id || '').replace(/^staff-/i, '').trim().toUpperCase();
  const currentUrl = teacher.photoUrl || '';

  const isLegacyMissingOrEmpty =
    !currentUrl || /\/assets\/biddalay\/teacher_\d+\.jpg$/i.test(currentUrl);

  if (!isLegacyMissingOrEmpty) {
    return currentUrl;
  }

  if (OFFICIAL_STAFF_ID_CARD_CODES.has(bio)) {
    return `/assets/staff/${bio}.jpeg`;
  }
  if (OFFICIAL_STAFF_ID_CARD_CODES.has(idCode)) {
    return `/assets/staff/${idCode}.jpeg`;
  }

  const nameLower = (teacher.nameEn || '').toLowerCase();
  const nameBn = teacher.nameBn || '';

  if (nameLower.includes('shafee') || nameBn.includes('শাফী')) return '/assets/staff/P001.jpeg';
  if (nameLower.includes('mostofa al mamun') || nameBn.includes('মামুন')) return '/assets/staff/D001.jpeg';
  if (nameLower.includes('oaisy') || nameBn.includes('ওয়াইসি') || nameBn.includes('ঐশী')) return '/assets/staff/A001.jpeg';
  if (nameLower.includes('farjana') || nameBn.includes('ফারজানা')) return '/assets/staff/T0016.jpeg';
  if (nameLower.includes('fatema') || nameBn.includes('ফাতেমা')) return '/assets/staff/T006.jpeg';
  if (nameLower.includes('jannatul') || nameBn.includes('জান্নাতুল')) return '/assets/staff/T005.jpeg';
  if (nameLower.includes('mukta') || nameBn.includes('মুক্তা')) return '/assets/staff/T007.jpeg';
  if (nameLower.includes('sharmin') || nameBn.includes('শারমিন')) return '/assets/staff/T008.jpeg';
  if (nameLower.includes('rafi') || nameBn.includes('রাফি')) return '/assets/staff/T0010.jpeg';
  if (nameLower.includes('tandra') || nameBn.includes('তন্দ্রা')) return '/assets/staff/T0011.jpeg';
  if (nameLower.includes('tasmia') || nameBn.includes('তাসমিয়া')) return '/assets/staff/T0013.jpeg';
  if (nameLower.includes('sazia') || nameBn.includes('সাজিয়া')) return '/assets/staff/T0021.jpeg';
  if (nameLower.includes('sinthia alam') || nameBn.includes('সিনথিয়া আলম')) return '/assets/staff/T0022.jpeg';
  if (nameLower.includes('zinat') || nameBn.includes('জিনাত')) return '/assets/staff/T0023.jpeg';
  if (nameLower.includes('akhi') || nameBn.includes('আঁখি')) return '/assets/staff/T0024.jpeg';
  if (nameLower.includes('sabbir') || nameBn.includes('সাব্বির')) return '/assets/staff/T0025.jpeg';
  if (nameLower.includes('lota') || nameBn.includes('লতা')) return '/assets/staff/OSS01.jpeg';

  return currentUrl || '/assets/fb/logo.jpg';
}

/**
 * Formats teacher ID number: uses biometricEnrollId if present, else zero-padded 4-digit numeric ID
 * extracted from `teacher.id` (e.g. `tch-3` -> `0003`) or `index + 1` padded to 4 digits.
 */
export function formatTeacherIdNo(teacher: TeacherMember, index?: number): string {
  const bio = teacher.biometricEnrollId?.trim();
  if (bio) return bio;

  const numMatch = (teacher.id || '').match(/\d+/);
  if (numMatch) {
    return numMatch[0].padStart(4, '0');
  }

  if (typeof index === 'number' && index >= 0) {
    return String(index + 1).padStart(4, '0');
  }

  return (teacher.id || '0001').toUpperCase();
}

/**
 * Formats blood group like `B+` -> `B (+)`, `O-` -> `O (-)`, `AB+` -> `AB (+)`, or `N/A`.
 */
export function formatTeacherBloodGroup(bloodGroup?: string): string {
  const raw = (bloodGroup || '').trim().toUpperCase();
  if (!raw) return 'N/A';

  const alreadyFormatted = raw.match(/^(A|B|AB|O)\s*\(([+-])\)$/);
  if (alreadyFormatted) {
    return `${alreadyFormatted[1]} (${alreadyFormatted[2]})`;
  }

  const compactMatch = raw.match(/^(AB|A|B|O)\s*([+-])$/);
  if (compactMatch) {
    return `${compactMatch[1]} (${compactMatch[2]})`;
  }

  return raw;
}

/**
 * Formats 11-digit Bangladeshi phone numbers `01XXXXXXXXX` as `01XXX-XXXXXX`, fallback `01914-057511`.
 */
export function formatTeacherPhone(phone?: string): string {
  const raw = (phone || '').trim();
  if (!raw) return '01914-057511';

  const normalized = normalizeDigits(raw);
  const digitsOnly = normalized.replace(/\D/g, '');

  if (digitsOnly.length === 11 && digitsOnly.startsWith('01')) {
    return `${digitsOnly.slice(0, 5)}-${digitsOnly.slice(5)}`;
  }

  if (digitsOnly.length === 13 && digitsOnly.startsWith('8801')) {
    const local = digitsOnly.slice(2);
    return `${local.slice(0, 5)}-${local.slice(5)}`;
  }

  return normalized;
}

export function getTeacherQrPayload(teacher: TeacherMember): string {
  return JSON.stringify({
    school: 'Ananda Pathshala, Kushtia',
    id: teacher.id,
    idNo: formatTeacherIdNo(teacher),
    nameEn: teacher.nameEn,
    nameBn: teacher.nameBn,
    designation: teacher.designationEn || teacher.designationBn,
    phone: formatTeacherPhone(teacher.phone),
    validity: '31/12/2027',
  });
}

function getInitials(nameEn?: string, nameBn?: string): string {
  const en = (nameEn || '').trim();
  if (en) {
    const parts = en.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return en.slice(0, 2).toUpperCase();
  }
  return (nameBn || 'আ').slice(0, 1);
}

/**
 * Maps each active staff member to their official pre-designed Front ID Card image
 * stored in `/assets/staff_id_cards/<PersonID>.jpg`.
 */
const OFFICIAL_STAFF_ID_CARD_CODES = new Set([
  'A001',
  'D001',
  'OSS01',
  'P001',
  'T005',
  'T006',
  'T007',
  'T008',
  'T0010',
  'T0011',
  'T0013',
  'T0016',
  'T0021',
  'T0022',
  'T0023',
  'T0024',
  'T0025',
]);

export const OFFICIAL_STAFF_ID_CARD_BACK_URL = '/assets/staff_id_cards/Back.jpg';

export function resolveOfficialStaffIdCardFrontUrl(teacher: TeacherMember): string | null {
  const bio = (teacher.biometricEnrollId || '').trim().toUpperCase();
  if (OFFICIAL_STAFF_ID_CARD_CODES.has(bio)) {
    return `/assets/staff_id_cards/${bio}.jpg`;
  }

  const idCode = (teacher.id || '').replace(/^staff-/i, '').trim().toUpperCase();
  if (OFFICIAL_STAFF_ID_CARD_CODES.has(idCode)) {
    return `/assets/staff_id_cards/${idCode}.jpg`;
  }

  const nameEn = (teacher.nameEn || '').toLowerCase();
  const nameBn = teacher.nameBn || '';

  if (nameEn.includes('shafee') || nameBn.includes('শাফী')) return '/assets/staff_id_cards/P001.jpg';
  if (nameEn.includes('mostofa al mamun') || nameBn.includes('মোস্তফা আল মামুন')) return '/assets/staff_id_cards/D001.jpg';
  if (nameEn.includes('oaisy') || nameBn.includes('ওয়াইসি') || nameBn.includes('ঐশী')) return '/assets/staff_id_cards/A001.jpg';
  if (nameEn.includes('farjana') || nameBn.includes('ফারজানা')) return '/assets/staff_id_cards/T0016.jpg';
  if (nameEn.includes('fatema') || nameBn.includes('ফাতেমা')) return '/assets/staff_id_cards/T006.jpg';
  if (nameEn.includes('jannatul') || nameBn.includes('জান্নাতুল')) return '/assets/staff_id_cards/T005.jpg';
  if (nameEn.includes('mukta') || nameBn.includes('মুক্তা')) return '/assets/staff_id_cards/T007.jpg';
  if (nameEn.includes('sharmin') || nameBn.includes('শারমিন')) return '/assets/staff_id_cards/T008.jpg';
  if (nameEn.includes('rafi') || nameBn.includes('রাফি')) return '/assets/staff_id_cards/T0010.jpg';
  if (nameEn.includes('tandra') || nameBn.includes('তন্দ্রা')) return '/assets/staff_id_cards/T0011.jpg';
  if (nameEn.includes('tasmia') || nameBn.includes('তাসমিয়া')) return '/assets/staff_id_cards/T0013.jpg';
  if (nameEn.includes('sazia') || nameBn.includes('সাজিয়া')) return '/assets/staff_id_cards/T0021.jpg';
  if (nameEn.includes('sinthia alam') || nameBn.includes('সিনথিয়া আলম')) return '/assets/staff_id_cards/T0022.jpg';
  if (nameEn.includes('zinat') || nameBn.includes('জিনাত')) return '/assets/staff_id_cards/T0023.jpg';
  if (nameEn.includes('akhi') || nameBn.includes('আঁখি')) return '/assets/staff_id_cards/T0024.jpg';
  if (nameEn.includes('sabbir') || nameBn.includes('সাব্বির')) return '/assets/staff_id_cards/T0025.jpg';
  if (nameEn.includes('lota') || nameBn.includes('লতা')) return '/assets/staff_id_cards/OSS01.jpg';

  return null;
}

interface OfficialTeacherIdCardFrontProps {
  teacher: TeacherMember;
  qrUrl?: string;
  index?: number;
  className?: string;
}

export const OfficialTeacherIdCardFront: React.FC<OfficialTeacherIdCardFrontProps> = ({
  teacher,
  qrUrl,
  index,
  className = '',
}) => {
  const officialFrontUrl = resolveOfficialStaffIdCardFrontUrl(teacher);
  const [officialFrontError, setOfficialFrontError] = useState(false);
  const resolvedPhotoUrl = resolveTeacherPhotoUrl(teacher);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setOfficialFrontError(false);
    setImgError(false);
  }, [officialFrontUrl, resolvedPhotoUrl, teacher.id]);

  if (officialFrontUrl && !officialFrontError) {
    return (
      <div
        className={`teacher-id-card-front print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
        style={{ aspectRatio: '650/1028' }}
      >
        <img
          src={officialFrontUrl}
          alt={`${teacher.nameEn || teacher.nameBn} — Official ID Card Front`}
          className="w-full h-full object-cover block"
          onError={() => setOfficialFrontError(true)}
        />
      </div>
    );
  }

  const displayName = teacher.nameEn?.trim() || teacher.nameBn;
  const displayDesignation = teacher.designationEn?.trim() || teacher.designationBn;
  const formattedId = formatTeacherIdNo(teacher, index);
  const formattedBloodGroup = formatTeacherBloodGroup(teacher.bloodGroup);
  const formattedPhone = formatTeacherPhone(teacher.phone);

  const nameFontSizeClass =
    displayName.length > 22
      ? 'text-[15.5px]'
      : displayName.length > 17
        ? 'text-[17.5px]'
        : 'text-[19px]';

  const uid = React.useId().replace(/:/g, '');

  return (
    <div
      className={`teacher-id-card-front print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col justify-between relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
      style={{ aspectRatio: '650/1028' }}
    >
      {/* Top Sweeping Forest Green, Leaf Green & Metallic Gold Diagonal Wave Background */}
      <svg
        viewBox="0 0 325 350"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-0 left-0 w-full h-[350px] pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`frontGreen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0E4E2E" />
            <stop offset="65%" stopColor="#135D34" />
            <stop offset="100%" stopColor="#0F5230" />
          </linearGradient>
          <linearGradient id={`frontGoldTop-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C99A3B" />
            <stop offset="50%" stopColor="#F6DF87" />
            <stop offset="100%" stopColor="#BE8F2D" />
          </linearGradient>
          <linearGradient id={`frontGoldBottom-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#BE8F2D" />
            <stop offset="48%" stopColor="#F6DF87" />
            <stop offset="80%" stopColor="#E6C25A" />
            <stop offset="100%" stopColor="#C99A3B" />
          </linearGradient>
        </defs>

        {/* Main Deep Forest Green Diagonal Body */}
        <path
          d="M0 0 H325 V178 C242 204 128 242 0 318 Z"
          fill={`url(#frontGreen-${uid})`}
        />

        {/* Upper-Left to Top-Right Sweeping Leaf-Green Wave Behind Logo */}
        <path
          d="M0 72 C76 34 176 58 294 0 H325 V52 C226 98 112 64 0 112 Z"
          fill="#4B9A4A"
          opacity="0.82"
        />
        <path
          d="M225 0 H298 C312 18 320 34 325 56 V0 H225 Z"
          fill="#115030"
          opacity="0.85"
        />

        {/* Upper Sweeping Metallic Gold Ribbon */}
        <path
          d="M0 98 C94 46 218 72 325 18 V36 C214 84 96 60 0 112 Z"
          fill={`url(#frontGoldTop-${uid})`}
        />

        {/* Lower Diagonal Leaf-Green Wave Above Split */}
        <path
          d="M0 268 C88 228 198 206 325 144 V172 C202 222 92 252 0 306 Z"
          fill="#4B9A4A"
          opacity="0.92"
        />

        {/* Primary Bold Metallic Gold Ribbon Along Diagonal Split */}
        <path
          d="M0 316 C98 258 214 224 325 170 V184 C216 238 102 272 0 326 Z"
          fill={`url(#frontGoldBottom-${uid})`}
        />

        {/* Delicate Thin Gold Hairline Accent Sweeping Onto White Body */}
        <path
          d="M0 338 C108 278 218 240 325 194"
          stroke={`url(#frontGoldBottom-${uid})`}
          strokeWidth="1.6"
          fill="none"
          opacity="0.82"
        />
      </svg>

      {/* Main Vertical Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center px-4 pt-2.5 pb-1.5">
        {/* Centered Circular Logo Emblem */}
        <div className="w-[66px] h-[66px] rounded-full bg-white border-[2px] border-[#D4AF37] shadow-sm overflow-hidden flex items-center justify-center shrink-0">
          <img
            src="/assets/fb/logo.jpg"
            alt="Ananda Pathshala Logo"
            className="w-full h-full object-cover object-[50%_22%] scale-[1.38]"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        </div>

        {/* Centered School Branding inside Green Header */}
        <h2
          className="text-white font-bold text-[23px] leading-tight mt-1 tracking-tight text-center drop-shadow-2xs"
          style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
        >
          আনন্দ পাঠশালা
        </h2>
        <p className="text-[#E5C158] font-bold text-[11.5px] tracking-[0.09em] uppercase leading-tight text-center">
          ANANDA PATHSHALA
        </p>
        <p
          className="text-white/95 text-[8.5px] font-medium leading-tight mt-0.5 text-center"
          style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
        >
          বিজ্ঞানসম্মতভাবে শিশুর সার্বিক বিকাশের বিদ্যালয়
        </p>

        {/* Portrait Photo Frame Overlapping Diagonal Wave Boundary */}
        <div
          className="mt-2.5 w-[112px] h-[112px] rounded-xl p-[2.5px] shadow-md shrink-0"
          style={{
            background: 'linear-gradient(135deg, #BE8F2D 0%, #F6DF87 50%, #C99A3B 100%)',
          }}
        >
          <div className="w-full h-full rounded-[9.5px] overflow-hidden bg-white flex items-center justify-center">
            {resolvedPhotoUrl && !imgError ? (
              <img
                src={resolvedPhotoUrl}
                alt={displayName}
                className="w-full h-full object-cover object-top"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full bg-[#0E512F] text-[#F6DF87] flex items-center justify-center">
                <span className="text-2xl font-black tracking-wide">
                  {getInitials(teacher.nameEn, teacher.nameBn)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Teacher Name (Clean Bold Sans-Serif) */}
        <h3
          className={`mt-2 font-sans font-bold text-[#0E512F] text-center leading-tight max-w-full truncate ${nameFontSizeClass}`}
          title={displayName}
        >
          {displayName}
        </h3>

        {/* Compact Rounded-Rectangle Warm Golden-Yellow Designation Badge */}
        <div
          className="mt-1 px-5 py-0.5 rounded-md shadow-2xs max-w-[235px]"
          style={{
            background: 'linear-gradient(90deg, #DFB543 0%, #F2D269 50%, #D8AA3A 100%)',
          }}
        >
          <p className="text-[#103A22] font-bold text-[11px] text-center leading-snug truncate">
            {displayDesignation}
          </p>
        </div>

        {/* Centered 4-Row Metadata List with Green Dots */}
        <div className="mt-2.5 mx-auto w-fit space-y-1 text-[10px] text-slate-900 font-semibold leading-tight">
          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-2 shrink-0" />
            <span className="w-[68px] shrink-0 text-slate-800">ID No</span>
            <span className="mr-2 text-slate-700">:</span>
            <span className="font-bold text-slate-950">{formattedId}</span>
          </div>

          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-2 shrink-0" />
            <span className="w-[68px] shrink-0 text-slate-800">Blood Group</span>
            <span className="mr-2 text-slate-700">:</span>
            <span className="font-bold text-slate-950">{formattedBloodGroup}</span>
          </div>

          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-2 shrink-0" />
            <span className="w-[68px] shrink-0 text-slate-800">Validity</span>
            <span className="mr-2 text-slate-700">:</span>
            <span className="font-bold text-slate-950">31/12/2027</span>
          </div>

          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-2 shrink-0" />
            <span className="w-[68px] shrink-0 text-slate-800">Contact</span>
            <span className="mr-2 text-slate-700">:</span>
            <span className="font-bold text-slate-950">{formattedPhone}</span>
          </div>
        </div>

        {/* Centered Compact QR Code (No Caption Underneath) */}
        <div className="mt-auto pt-1.5 pb-1 flex items-center justify-center">
          <div className="w-[56px] h-[56px] bg-white flex items-center justify-center">
            {qrUrl ? (
              <img src={qrUrl} alt="Teacher Info QR" className="w-full h-full object-contain" />
            ) : (
              <QrCode className="w-11 h-11 text-slate-900" />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Straight Horizontal Gold-Trimmed Deep Forest Green Bar */}
      <div className="w-full shrink-0">
        <div
          className="h-[3px] w-full"
          style={{
            background: 'linear-gradient(90deg, #BE8F2D 0%, #F6DF87 50%, #C99A3B 100%)',
          }}
        />
        <div className="h-[12px] w-full bg-[#0E4E2E]" />
      </div>
    </div>
  );
};

interface OfficialTeacherIdCardBackProps {
  fbQrUrl?: string;
  className?: string;
}

export const OfficialTeacherIdCardBack: React.FC<OfficialTeacherIdCardBackProps> = ({
  fbQrUrl,
  className = '',
}) => {
  const [backImgError, setBackImgError] = useState(false);
  const uid = React.useId().replace(/:/g, '');

  if (!backImgError) {
    return (
      <div
        className={`teacher-id-card-back print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
        style={{ aspectRatio: '650/1028' }}
      >
        <img
          src={OFFICIAL_STAFF_ID_CARD_BACK_URL}
          alt="আনন্দ পাঠশালা — Official ID Card Back"
          className="w-full h-full object-cover block"
          onError={() => setBackImgError(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`teacher-id-card-back print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col justify-between relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
      style={{ aspectRatio: '650/1028' }}
    >
      {/* Top-Right Sweeping Green & Gold Corner Ribbon */}
      <svg
        viewBox="0 0 215 170"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-0 right-0 w-[215px] h-[170px] pointer-events-none"
      >
        <defs>
          <linearGradient id={`backCornerGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C99A3B" />
            <stop offset="50%" stopColor="#F6DF87" />
            <stop offset="100%" stopColor="#BE8F2D" />
          </linearGradient>
        </defs>
        <path
          d="M78 0 H215 V132 C194 74 148 28 78 0 Z"
          fill="#0E4E2E"
        />
        <path
          d="M42 0 H112 C158 34 192 78 215 128 V146 C182 88 122 36 42 0 Z"
          fill="#4B9A4A"
          opacity="0.9"
        />
        <path
          d="M14 0 H44 C118 38 176 86 215 144 V156 C172 98 106 44 14 0 Z"
          fill={`url(#backCornerGold-${uid})`}
        />
        <path
          d="M116 42 C158 76 192 114 215 162"
          stroke={`url(#backCornerGold-${uid})`}
          strokeWidth="1.5"
          fill="none"
          opacity="0.82"
        />
      </svg>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center pt-5">
        {/* Top Centered Open-Book Emblem (Open-Top Dark Green Cradle + Double Gold Inner Pages) */}
        <svg
          viewBox="0 0 124 76"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[92px] h-[58px] shrink-0"
        >
          {/* Open-Top Dark Forest Green Outer Cover Cradle */}
          <path
            d="M18 18 H12 V60 C34 60 50 63 62 70 C74 63 90 60 112 60 V18 H106"
            stroke="#114B2D"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Outer Warm Gold Page Layer */}
          <path
            d="M19 13 C36 13 51 16 62 24 C73 16 88 13 105 13 V55 C88 55 73 58 62 66 C51 58 36 55 19 55 Z"
            stroke="#CFA344"
            strokeWidth="2.3"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          {/* Inner Warm Gold Page Layer */}
          <path
            d="M27 8 C41 8 53 11 62 19 C71 11 83 8 97 8 V49 C83 49 71 52 62 60 C53 52 41 49 27 49 Z"
            stroke="#CFA344"
            strokeWidth="2.1"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          {/* Center Gold Spine */}
          <path
            d="M62 19 V66"
            stroke="#CFA344"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>

        {/* Centered School Branding & Address */}
        <div className="px-5 text-center mt-2">
          <h2
            className="text-[#0E4E2E] font-bold text-[24px] leading-tight tracking-tight"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            আনন্দ পাঠশালা
          </h2>
          <p className="text-[#C09336] font-bold text-[12.5px] tracking-[0.09em] uppercase leading-tight">
            ANANDA PATHSHALA
          </p>

          <p
            className="text-[10.5px] font-bold text-slate-900 mt-1.5 leading-snug"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            ১৯, পূর্ণ চন্দ্র লাহিড়ী লেন (গোশানা), কুষ্টিয়া
          </p>
          <p className="text-[9.5px] font-semibold text-slate-700 leading-snug">
            19, Purna Chandra Lahiri Lane (Goshana), Kushtia
          </p>
        </div>

        {/* Mid-Card Sweeping Wave Band + Centered QR Code */}
        <div className="relative w-full mt-3 py-2 flex items-center justify-center">
          <svg
            viewBox="0 0 325 118"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={`backMidGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#BE8F2D" />
                <stop offset="50%" stopColor="#F6DF87" />
                <stop offset="100%" stopColor="#C99A3B" />
              </linearGradient>
            </defs>

            {/* Leaf Green Upper Wave */}
            <path
              d="M0 14 C94 56 226 52 325 4 V48 C226 92 94 98 0 58 Z"
              fill="#4B9A4A"
            />

            {/* Deep Forest Green Main Wave */}
            <path
              d="M0 36 C96 78 228 72 325 26 V74 C226 112 96 118 0 84 Z"
              fill="#0E4E2E"
            />

            {/* Top Metallic Gold Wave Edge */}
            <path
              d="M0 10 C94 52 226 48 325 0 V8 C226 56 94 60 0 18 Z"
              fill={`url(#backMidGold-${uid})`}
            />

            {/* Subtle Lower Gold Accent */}
            <path
              d="M0 86 C96 118 226 112 325 74"
              stroke={`url(#backMidGold-${uid})`}
              strokeWidth="1.5"
              fill="none"
              opacity="0.72"
            />
          </svg>

          {/* Centered Large QR Code in White Rounded Square with Green & Gold Border */}
          <div className="relative z-10 w-[104px] h-[104px] rounded-xl border-[2.5px] border-[#C89B3C] ring-1 ring-[#114B2D]/40 p-1.5 bg-white flex items-center justify-center shadow-sm">
            {fbQrUrl ? (
              <img
                src={fbQrUrl}
                alt="Ananda Pathshala Facebook QR"
                className="w-full h-full object-contain"
              />
            ) : (
              <QrCode className="w-16 h-16 text-slate-900" />
            )}
          </div>
        </div>

        {/* Lower Contact & Property Notice */}
        <div className="w-full px-5 mt-2 text-left space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-[#146138] text-white flex items-center justify-center shrink-0">
              <Phone className="w-2.5 h-2.5 fill-current" />
            </span>
            <p className="text-[10.5px] font-bold text-slate-900 leading-tight">
              Phone: 01914-057511
            </p>
          </div>
          <p
            className="text-[9px] text-slate-800 font-medium leading-[1.45]"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            এই কার্ডটি আনন্দ পাঠশালা-এর নিজস্ব সম্পত্তি। কার্ডটি কোথাও পাওয়া গেলে অনুগ্রহপূর্বক উপরোক্ত ঠিকানায় ফেরত দেওয়ার জন্য অনুরোধ করা হলো।
          </p>
        </div>

        {/* Bottom Signature Row (Left & Right Split) */}
        <div className="w-full px-5 flex items-end justify-between mt-auto pb-2.5 pt-2">
          <span className="text-[9.5px] font-semibold text-slate-900 leading-tight">
            Authorized Signature
          </span>

          <div className="flex flex-col items-center w-[112px]">
            <svg
              viewBox="0 0 110 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[82px] h-[14px] mb-0.5"
            >
              <path
                d="M12 14 C32 11 58 11 100 8"
                stroke="#0F172A"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M34 11 C38 8 42 13 46 10"
                stroke="#0F172A"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
            <div className="w-full h-[1px] bg-slate-700" />
            <span className="text-[8.5px] font-medium text-slate-800 mt-0.5 leading-tight">
              Principal / Authority
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Straight Horizontal Gold-Trimmed Deep Forest Green Bar */}
      <div className="w-full shrink-0">
        <div
          className="h-[3px] w-full"
          style={{
            background: 'linear-gradient(90deg, #BE8F2D 0%, #F6DF87 50%, #C99A3B 100%)',
          }}
        />
        <div className="h-[12px] w-full bg-[#0E4E2E]" />
      </div>
    </div>
  );
};
