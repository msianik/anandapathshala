import React, { useState, useEffect } from 'react';
import { QrCode } from 'lucide-react';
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
      ? 'text-[16px]'
      : displayName.length > 17
        ? 'text-[18px]'
        : 'text-[20px]';

  const uid = React.useId().replace(/:/g, '');

  return (
    <div
      className={`teacher-id-card-front print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
      style={{ aspectRatio: '650/1028' }}
    >
      {/* Top Curved Deep Forest Green Header with Layered Emerald & Metallic Gold Wave Ribbons */}
      <div className="relative w-full h-[218px] shrink-0 overflow-hidden">
        <svg
          viewBox="0 0 325 218"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={`goldWave-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#B5842A" />
              <stop offset="35%" stopColor="#F4D67B" />
              <stop offset="65%" stopColor="#E6BD5A" />
              <stop offset="100%" stopColor="#C69738" />
            </linearGradient>
            <linearGradient id={`goldEdge-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B8872C" />
              <stop offset="50%" stopColor="#F3D37A" />
              <stop offset="100%" stopColor="#BD8D31" />
            </linearGradient>
            <linearGradient id={`emeraldBase-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#125634" />
              <stop offset="100%" stopColor="#0E4D2E" />
            </linearGradient>
          </defs>

          {/* Main Concave Deep Forest Green Header Body */}
          <path
            d="M0 0 H325 V174 Q162.5 224 0 174 Z"
            fill={`url(#emeraldBase-${uid})`}
          />

          {/* Upper Left & Right Flowing Emerald Ribbon Layers */}
          <path
            d="M0 0 H195 C140 28 70 42 0 72 Z"
            fill="#1D6B42"
            opacity="0.85"
          />
          <path
            d="M0 24 C85 8 195 28 325 0 V28 C215 58 100 32 0 88 Z"
            fill="#2E7D4F"
            opacity="0.72"
          />
          <path
            d="M0 54 C95 16 215 44 325 14 V34 C225 68 115 36 0 102 Z"
            fill="#3B8E5C"
            opacity="0.55"
          />

          {/* Metallic Gold Flowing Wave Ribbon Across Top */}
          <path
            d="M0 78 C88 26 210 54 325 0 V14 C216 66 95 40 0 94 Z"
            fill={`url(#goldWave-${uid})`}
          />

          {/* Sweeping Metallic Gold Bottom Trim Border Along Concave Curve */}
          <path
            d="M0 174 Q162.5 224 325 174 L325 184 Q162.5 234 0 184 Z"
            fill={`url(#goldEdge-${uid})`}
          />
        </svg>

        {/* Centered School Crest & Bengali/English Branding */}
        <div className="relative z-10 flex flex-col items-center pt-3 px-4 text-center">
          {/* Circular School Logo Badge */}
          <div className="w-[70px] h-[70px] rounded-full bg-white border-[2.5px] border-[#D4AF37] shadow-md overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/assets/fb/logo.jpg"
              alt="Ananda Pathshala Logo"
              className="w-full h-full object-cover object-[50%_22%] scale-[1.38]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          {/* School Name (Bengali) */}
          <h2
            className="text-white font-bold text-[24px] leading-tight mt-1.5 tracking-tight drop-shadow-xs"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            আনন্দ পাঠশালা
          </h2>

          {/* School Name (English) */}
          <p className="text-[#DFB95E] font-bold text-[12px] tracking-[0.12em] uppercase leading-tight mt-0.5">
            ANANDA PATHSHALA
          </p>

          {/* Tagline */}
          <p
            className="text-white/95 text-[9.5px] font-medium leading-tight mt-0.5"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            বিজ্ঞানসম্মতভাবে শিশুর সার্বিক বিকাশের বিদ্যালয়
          </p>
        </div>
      </div>

      {/* Portrait Photo Frame Overlapping Curved Seam */}
      <div className="relative z-20 flex flex-col items-center -mt-[34px] px-4">
        <div
          className="w-[104px] h-[112px] rounded-xl p-[2.5px] shadow-md shrink-0"
          style={{
            background: 'linear-gradient(135deg, #B5842A 0%, #F4D67B 48%, #C69738 100%)',
          }}
        >
          <div className="w-full h-full rounded-[9.5px] overflow-hidden bg-slate-100 flex items-center justify-center">
            {resolvedPhotoUrl && !imgError ? (
              <img
                src={resolvedPhotoUrl}
                alt={displayName}
                className="w-full h-full object-cover object-top"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full bg-[#0E4D2E] text-[#F4D67B] flex flex-col items-center justify-center">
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

        {/* Asymmetric Gold Ribbon Designation Badge */}
        <div
          className="mt-1 px-5 py-0.5 rounded-tl-xl rounded-br-xl shadow-xs max-w-[240px]"
          style={{
            background: 'linear-gradient(90deg, #B98A2E 0%, #E7C36A 50%, #C69636 100%)',
          }}
        >
          <p className="text-[#103A22] font-bold text-[12px] text-center leading-snug truncate">
            {displayDesignation}
          </p>
        </div>
      </div>

      {/* Lower Metadata & Teacher QR Section */}
      <div className="flex items-end justify-between px-4 mt-auto pb-2.5 gap-2">
        {/* Left: 4 Bulleted Info Rows */}
        <div className="space-y-1 text-[10.5px] text-slate-900 font-semibold leading-tight min-w-0 flex-1">
          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-1.5 shrink-0" />
            <span className="w-[70px] shrink-0 text-slate-800">ID No</span>
            <span className="mr-1.5 text-slate-700">:</span>
            <span className="font-bold text-slate-950 truncate">{formattedId}</span>
          </div>

          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-1.5 shrink-0" />
            <span className="w-[70px] shrink-0 text-slate-800">Blood Group</span>
            <span className="mr-1.5 text-slate-700">:</span>
            <span className="font-bold text-slate-950 truncate">{formattedBloodGroup}</span>
          </div>

          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-1.5 shrink-0" />
            <span className="w-[70px] shrink-0 text-slate-800">Validity</span>
            <span className="mr-1.5 text-slate-700">:</span>
            <span className="font-bold text-slate-950 truncate">31/12/2027</span>
          </div>

          <div className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15653B] mr-1.5 shrink-0" />
            <span className="w-[70px] shrink-0 text-slate-800">Contact</span>
            <span className="mr-1.5 text-slate-700">:</span>
            <span className="font-bold text-slate-950 truncate">{formattedPhone}</span>
          </div>
        </div>

        {/* Right: Teacher Info QR Code */}
        <div className="flex flex-col items-center shrink-0">
          <div className="w-[72px] h-[72px] bg-white border border-slate-300 rounded-md p-1 flex items-center justify-center shadow-2xs">
            {qrUrl ? (
              <img src={qrUrl} alt="Teacher Info QR" className="w-full h-full object-contain" />
            ) : (
              <QrCode className="w-11 h-11 text-[#0E4D2E]" />
            )}
          </div>
          <span className="text-[6.5px] font-extrabold text-slate-900 tracking-tight uppercase mt-1 leading-none">
            SCAN FOR TEACHER INFO
          </span>
          <span
            className="text-[6px] font-semibold text-slate-700 leading-tight mt-0.5"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            শিক্ষকের তথ্যের জন্য স্ক্যান করুন
          </span>
        </div>
      </div>

      {/* Bottom Metallic Gold & Deep Green Trim */}
      <div className="w-full shrink-0">
        <div
          className="h-[3px] w-full"
          style={{
            background: 'linear-gradient(90deg, #B5842A 0%, #F4D67B 50%, #C69738 100%)',
          }}
        />
        <div className="h-[14px] w-full bg-[#0E4D2E]" />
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
  return (
    <div
      className={`teacher-id-card-back print-avoid-break break-inside-avoid w-[325px] h-[514px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col justify-between relative select-none print:shadow-none print:border print:border-slate-300 ${className}`}
      style={{ aspectRatio: '650/1028' }}
    >
      {/* Main Body */}
      <div className="flex-1 flex flex-col items-center px-5 pt-5 pb-3">
        {/* Top Centered Open-Book Emblem */}
        <svg
          viewBox="0 0 110 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[82px] h-[54px] shrink-0"
        >
          {/* Outer Dark Green Cover */}
          <path
            d="M12 18 C28 18 45 20 55 27 C65 20 82 18 98 18 V58 C82 58 65 60 55 67 C45 60 28 58 12 58 Z"
            stroke="#114B2D"
            strokeWidth="3.5"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Inner Metallic Gold Pages */}
          <path
            d="M21 12 C34 12 47 15 55 22 C63 15 76 12 89 12 V51 C76 51 63 54 55 61 C47 54 34 51 21 51 Z"
            stroke="#C89B3C"
            strokeWidth="2.8"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          {/* Center Spine */}
          <path
            d="M55 22 V66"
            stroke="#114B2D"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>

        {/* Centered School Branding */}
        <h2
          className="text-[#0E4D2E] font-bold text-[25px] leading-tight mt-2 tracking-tight text-center"
          style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
        >
          আনন্দ পাঠশালা
        </h2>
        <p className="text-[#B88A2E] font-bold text-[13px] tracking-[0.1em] uppercase leading-tight text-center">
          ANANDA PATHSHALA
        </p>

        {/* Campus Address */}
        <p
          className="text-[10.5px] font-bold text-slate-900 text-center mt-2 leading-snug"
          style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
        >
          ১৯, পূর্ণ চন্দ্র লাহিড়ী লেন (গোশালা), কুষ্টিয়া
        </p>
        <p className="text-[9.5px] font-semibold text-slate-700 text-center leading-snug">
          19, Purna Chandra Lahiri Lane (Goshala), Kushtia
        </p>

        {/* Centered Facebook QR Code inside Metallic Gold Rounded Square Frame */}
        <div className="mt-4 flex flex-col items-center">
          <div className="relative w-[96px] h-[96px] rounded-xl border-[2.5px] border-[#C89B3C] p-1.5 bg-white flex items-center justify-center shadow-2xs">
            {fbQrUrl ? (
              <img
                src={fbQrUrl}
                alt="Ananda Pathshala Facebook QR"
                className="w-full h-full object-contain"
              />
            ) : (
              <QrCode className="w-16 h-16 text-slate-900" />
            )}
            {/* Centered Blue Facebook 'f' Circle Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-5 h-5 rounded-full bg-[#1877F2] border-2 border-white flex items-center justify-center shadow-xs">
                <span className="text-white font-black text-[11px] leading-none font-sans">
                  f
                </span>
              </div>
            </div>
          </div>

          <span className="text-[7px] font-extrabold text-slate-900 uppercase tracking-wide mt-1.5 leading-none">
            SCAN FOR FACEBOOK PAGE
          </span>
          <span
            className="text-[6.5px] font-semibold text-slate-700 mt-0.5 leading-none"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            (ফেসবুক পেজের জন্য স্ক্যান করুন)
          </span>
          <span className="text-[9.5px] font-semibold text-slate-800 mt-1 leading-tight">
            facebook.com/AnandaPathshalaKushtia
          </span>
        </div>

        {/* Left-Aligned Phone & Property Notice */}
        <div className="w-full mt-4 text-left space-y-1">
          <p className="text-[11px] font-bold text-slate-900 leading-tight">
            Phone: 01914-057511
          </p>
          <p
            className="text-[9.5px] text-slate-800 font-medium leading-relaxed"
            style={{ fontFamily: '"Hind Siliguri", "Nirmala UI", sans-serif' }}
          >
            এই কার্ডটি আনন্দ পাঠশালা-এর নিজস্ব সম্পত্তি। কার্ডটি কোথাও পাওয়া গেলে অনুগ্রহপূর্বক উপরোক্ত ঠিকানায় ফেরত দেওয়ার জন্য অনুরোধ করা হলো।
          </p>
        </div>

        {/* Bottom-Right Authorized Signature Block */}
        <div className="w-full flex justify-end mt-auto pt-2">
          <div className="flex flex-col items-center w-[124px]">
            {/* Cursive SVG Signature */}
            <svg
              viewBox="0 0 120 34"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[88px] h-[24px] -mb-0.5"
            >
              <path
                d="M14 27 C22 10 29 5 31 18 C32 24 27 25 22 22 C30 19 42 18 48 16 C45 20 43 24 47 24 C52 24 56 17 59 17 C58 22 57 29 54 31 C52 32 54 24 62 19 C67 16 70 21 73 20 C76 19 80 15 84 18 C88 21 96 17 104 17"
                stroke="#0F172A"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="w-full h-[1px] bg-slate-700" />
            <span className="text-[9px] font-bold text-slate-900 mt-1 leading-tight">
              Authorized Signature
            </span>
            <span className="text-[8.5px] font-medium text-slate-700 leading-tight">
              Principal / Authority
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Metallic Gold & Deep Green Trim */}
      <div className="w-full shrink-0">
        <div
          className="h-[3px] w-full"
          style={{
            background: 'linear-gradient(90deg, #B5842A 0%, #F4D67B 50%, #C69738 100%)',
          }}
        />
        <div className="h-[14px] w-full bg-[#0E4D2E]" />
      </div>
    </div>
  );
};
