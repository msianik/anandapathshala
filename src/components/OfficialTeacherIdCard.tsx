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
  const idLower = (teacher.id || '').toLowerCase();
  const nameLower = (teacher.nameEn || '').toLowerCase();
  const nameBn = teacher.nameBn || '';
  const currentUrl = teacher.photoUrl || '';

  const isLegacyMissingOrEmpty = !currentUrl || /\/assets\/biddalay\/teacher_\d+\.jpg$/i.test(currentUrl);

  if (idLower === 'tch-12' || nameLower.includes('fatema') || nameBn.includes('ফাতেমা')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/fatema_akter.jpg';
  }
  if (idLower === 'tch-7' || nameLower.includes('shafee') || nameBn.includes('শাফী')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/shafee_abdullah.jpg';
  }
  if (idLower === 'tch-9' || nameLower.includes('arafat') || nameBn.includes('আরাফাত')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/arafat_huq.jpg';
  }
  if (idLower === 'tch-10' || nameLower.includes('jannatul') || nameBn.includes('জান্নাতুল')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/jannatul_meem.jpg';
  }
  if (idLower === 'tch-13' || nameLower.includes('mukta') || nameBn.includes('মুক্তা')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/mukta_parvin.jpg';
  }
  if (idLower === 'tch-18' || nameLower.includes('oaisy') || nameBn.includes('ওয়াইসি') || nameBn.includes('ঐশী')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/oaisy_mostofa.jpg';
  }
  if (idLower === 'tch-admin' || nameLower.includes('mamun') || nameBn.includes('মামুন')) {
    if (isLegacyMissingOrEmpty) return '/assets/biddalay/mostofa_mamun.jpg';
  }

  return currentUrl;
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
  const resolvedPhotoUrl = resolveTeacherPhotoUrl(teacher);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [resolvedPhotoUrl, teacher.id]);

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
        viewBox="0 0 325 256"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-0 left-0 w-full h-[256px] pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`frontGreen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0D4A2B" />
            <stop offset="60%" stopColor="#135D34" />
            <stop offset="100%" stopColor="#0E4D2E" />
          </linearGradient>
          <linearGradient id={`frontGoldTop-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C69535" />
            <stop offset="45%" stopColor="#F4D67B" />
            <stop offset="100%" stopColor="#B9892C" />
          </linearGradient>
          <linearGradient id={`frontGoldBottom-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B9892C" />
            <stop offset="45%" stopColor="#F2D272" />
            <stop offset="75%" stopColor="#E5C158" />
            <stop offset="100%" stopColor="#C89838" />
          </linearGradient>
        </defs>

        {/* Main Deep Forest Green Diagonal Body */}
        <path
          d="M0 0 H325 V158 C235 162 110 202 0 244 Z"
          fill={`url(#frontGreen-${uid})`}
        />

        {/* Upper Sweeping Leaf-Green Wave */}
        <path
          d="M0 44 C78 16 172 34 268 0 H325 V38 C232 76 112 44 0 94 Z"
          fill="#449448"
          opacity="0.78"
        />
        <path
          d="M0 78 C95 36 218 54 325 4 V22 C222 68 98 48 0 100 Z"
          fill="#55A649"
          opacity="0.52"
        />

        {/* Upper Right Vertical/Curved Gold Ribbon */}
        <path
          d="M276 0 H325 V132 C308 82 292 42 276 0 Z"
          fill="#449448"
          opacity="0.65"
        />
        <path
          d="M312 0 H325 V148 C318 100 315 50 312 0 Z"
          fill={`url(#frontGoldTop-${uid})`}
          opacity="0.92"
        />

        {/* Top Sweeping Metallic Gold Ribbon */}
        <path
          d="M0 64 C96 22 212 52 325 0 V13 C218 64 102 36 0 80 Z"
          fill={`url(#frontGoldTop-${uid})`}
        />

        {/* Lower-Left Vibrant Leaf-Green Wave Above Diagonal Split */}
        <path
          d="M0 198 C82 178 162 176 325 130 V156 C192 184 96 208 0 242 Z"
          fill="#469447"
          opacity="0.88"
        />

        {/* Primary Sweeping Gold Ribbon Along Diagonal Split */}
        <path
          d="M0 236 C98 192 210 170 325 148 V158 C212 180 102 204 0 250 Z"
          fill={`url(#frontGoldBottom-${uid})`}
        />

        {/* Thin Secondary Gold Accent Line Sweeping Into White Body */}
        <path
          d="M16 254 C112 206 218 182 325 162"
          stroke={`url(#frontGoldBottom-${uid})`}
          strokeWidth="1.5"
          fill="none"
          opacity="0.75"
        />
      </svg>

      {/* Main Vertical Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center px-4 pt-2.5 pb-2">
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
          className="mt-2.5 w-[100px] h-[108px] rounded-lg p-[2.5px] shadow-md shrink-0"
          style={{
            background: 'linear-gradient(135deg, #B9892C 0%, #F2D272 50%, #C89838 100%)',
          }}
        >
          <div className="w-full h-full rounded-[6px] overflow-hidden bg-white flex items-center justify-center">
            {resolvedPhotoUrl && !imgError ? (
              <img
                src={resolvedPhotoUrl}
                alt={displayName}
                className="w-full h-full object-cover object-top"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full bg-[#0E4D2E] text-[#F2D272] flex items-center justify-center">
                <span className="text-2xl font-black tracking-wide">
                  {getInitials(teacher.nameEn, teacher.nameBn)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Teacher Name */}
        <h3
          className={`mt-2 font-bold text-[#0E4D2E] text-center leading-tight max-w-full truncate ${nameFontSizeClass}`}
          style={{ fontFamily: 'Georgia, "Times New Roman", "Hind Siliguri", serif' }}
          title={displayName}
        >
          {displayName}
        </h3>

        {/* Rounded Warm Golden-Yellow Pill Designation Badge */}
        <div
          className="mt-1 px-5 py-0.5 rounded-full shadow-2xs max-w-[235px]"
          style={{
            background: 'linear-gradient(90deg, #DFB642 0%, #F2D36B 50%, #D9AE3A 100%)',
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
          <div className="w-[54px] h-[54px] bg-white flex items-center justify-center">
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
            background: 'linear-gradient(90deg, #B9892C 0%, #F2D272 50%, #C89838 100%)',
          }}
        />
        <div className="h-[12px] w-full bg-[#0E4D2E]" />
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
  const uid = React.useId().replace(/:/g, '');

  return (
    <div
      className={`teacher-id-card-back print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col justify-between relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
      style={{ aspectRatio: '650/1028' }}
    >
      {/* Top-Right Sweeping Green & Gold Corner Ribbon */}
      <svg
        viewBox="0 0 185 165"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-0 right-0 w-[185px] h-[165px] pointer-events-none"
      >
        <defs>
          <linearGradient id={`backCornerGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C89B3C" />
            <stop offset="50%" stopColor="#F4D67B" />
            <stop offset="100%" stopColor="#B9892C" />
          </linearGradient>
        </defs>
        <path
          d="M55 0 H185 V155 C168 88 126 32 55 0 Z"
          fill="#0E4D2E"
        />
        <path
          d="M36 0 H98 C134 34 166 84 185 138 V158 C154 94 106 38 36 0 Z"
          fill="#469447"
          opacity="0.88"
        />
        <path
          d="M22 0 H42 C108 38 156 96 185 162 V165 C150 100 98 44 22 0 Z"
          fill={`url(#backCornerGold-${uid})`}
        />
        <path
          d="M8 0 C88 42 146 98 185 165"
          stroke={`url(#backCornerGold-${uid})`}
          strokeWidth="1.5"
          fill="none"
          opacity="0.8"
        />
      </svg>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center pt-5">
        {/* Top Centered Open-Book Emblem */}
        <svg
          viewBox="0 0 120 78"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[92px] h-[60px] shrink-0"
        >
          {/* Outer Dark Forest Green Cover */}
          <path
            d="M12 20 C30 20 48 22 60 30 C72 22 90 20 108 20 V64 C90 64 72 66 60 74 C48 66 30 64 12 64 Z"
            stroke="#114B2D"
            strokeWidth="3.8"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          {/* Outer Warm Gold Page Layer */}
          <path
            d="M19 14 C35 14 50 17 60 25 C70 17 85 14 101 14 V57 C85 57 70 60 60 68 C50 60 35 57 19 57 Z"
            stroke="#CFA344"
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          {/* Inner Warm Gold Page Layer */}
          <path
            d="M26 9 C40 9 52 12 60 20 C68 12 80 9 94 9 V51 C80 51 68 54 60 62 C52 54 40 51 26 51 Z"
            stroke="#CFA344"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          {/* Center Spine */}
          <path
            d="M60 20 V72"
            stroke="#CFA344"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Centered School Branding & Address */}
        <div className="px-5 text-center mt-2">
          <h2
            className="text-[#0E4D2E] font-bold text-[24px] leading-tight tracking-tight"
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
        <div className="relative w-full mt-3 py-2.5 flex items-center justify-center">
          <svg
            viewBox="0 0 325 112"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={`backMidGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#B9892C" />
                <stop offset="50%" stopColor="#F2D272" />
                <stop offset="100%" stopColor="#C89838" />
              </linearGradient>
            </defs>

            {/* Leaf Green Upper Wave */}
            <path
              d="M0 16 C92 52 225 46 325 2 V44 C225 84 95 92 0 58 Z"
              fill="#469447"
            />

            {/* Deep Forest Green Main Wave */}
            <path
              d="M0 36 C96 74 228 66 325 22 V68 C225 106 96 112 0 82 Z"
              fill="#0E4D2E"
            />

            {/* Top Metallic Gold Wave Edge */}
            <path
              d="M0 34 C96 72 228 64 325 20 V26 C228 70 96 78 0 40 Z"
              fill={`url(#backMidGold-${uid})`}
            />

            {/* Subtle Lower Gold Accent */}
            <path
              d="M0 84 C96 112 225 106 325 68"
              stroke={`url(#backMidGold-${uid})`}
              strokeWidth="1.5"
              fill="none"
              opacity="0.7"
            />
          </svg>

          {/* Centered Large QR Code in White Rounded Square with Green & Gold Border */}
          <div className="relative z-10 w-[100px] h-[100px] rounded-xl border-[2.5px] border-[#C89B3C] ring-1 ring-[#114B2D]/40 p-1.5 bg-white flex items-center justify-center shadow-sm">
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
                d="M8 14 C28 11 54 11 100 8"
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
            background: 'linear-gradient(90deg, #B9892C 0%, #F2D272 50%, #C89838 100%)',
          }}
        />
        <div className="h-[12px] w-full bg-[#0E4D2E]" />
      </div>
    </div>
  );
};
