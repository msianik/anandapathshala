import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Student, SchoolClass } from '../types/school';
import { getSchoolClassNameBn, toBengaliNumber } from '../utils/schoolLogic';
import { SCHOOL_PROFILE } from '../data/mockData';
import {
  Printer,
  FileBadge,
  ShieldCheck,
  Award,
  FileOutput,
  Calendar,
  MapPin,
  Phone,
  CheckCircle2,
  Users,
  Layers,
  UserCheck,
} from 'lucide-react';

export type AcademicCardDocType = 'admit_card' | 'guardian_card' | 'testimonial' | 'tc';

interface AcademicCertificatesPanelProps {
  docType: AcademicCardDocType;
  students: Student[];
  filteredStudents: Student[];
  currentStudent: Student | undefined;
  selectedClassFilter: SchoolClass | 'all';
  onSelectStudent: (id: string) => void;
}

const EXAM_OPTIONS = [
  '১ম সাময়িক মূল্যায়ন পরীক্ষা - ২০২৬',
  '২য় সাময়িক মূল্যায়ন পরীক্ষা - ২০২৬',
  'বার্ষিক মূল্যায়ন পরীক্ষা - ২০২৬',
  'মডেল টেস্ট পরীক্ষা - ২০২৬',
];

const TC_REASONS = [
  'অভিভাবকের কর্মস্থল বদলি',
  'বাসস্থান পরিবর্তন',
  'উচ্চতর শ্রেণিতে অন্য প্রতিষ্ঠানে ভর্তি',
  'পারিবারিক / ব্যক্তিগত কারণ',
];

export const AcademicCertificatesPanel: React.FC<AcademicCertificatesPanelProps> = ({
  docType,
  filteredStudents,
  currentStudent,
  onSelectStudent,
}) => {
  const [viewMode, setViewMode] = useState<'single' | 'batch'>('single');
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  // Admit Card fields
  const [examName, setExamName] = useState<string>(EXAM_OPTIONS[0]);
  const [examStartDate, setExamStartDate] = useState<string>('১৫ মে ২০২৬');
  const [examRoom, setExamRoom] = useState<string>('রুম ১০১ (পলাশ)');
  const [examTime, setExamTime] = useState<string>('সকাল ০৯:৩০ টা - ১১:৩০ টা');

  // Testimonial fields
  const [testimonialNo, setTestimonialNo] = useState<string>('AP/TEST/2026/001');
  const [issueDateBn, setIssueDateBn] = useState<string>('০১ ডিসেম্বর ২০২৬');
  const [conductNote, setConductNote] = useState<string>('অত্যন্ত ভদ্র, বিনয়ী ও নিয়মিত');
  const [academicNote, setAcademicNote] = useState<string>(
    'সে অত্র প্রতিষ্ঠানের সকল শ্রেণি কার্যক্রম ও সহ-শিক্ষা কার্যক্রমে সক্রিয়ভাবে অংশগ্রহণ করেছে।'
  );

  // TC fields
  const [tcSerialNo, setTcSerialNo] = useState<string>('AP/TC/2026/014');
  const [tcReason, setTcReason] = useState<string>(TC_REASONS[0]);
  const [lastAttendDateBn, setLastAttendDateBn] = useState<string>('৩০ নভেম্বর ২০২৬');
  const [duesStatusBn, setDuesStatusBn] = useState<string>('সকল বেতন ও ফি পরিশোধিত (বকেয়া নেই)');

  // Generate QR codes for current student or batch
  useEffect(() => {
    const targets = viewMode === 'batch' ? filteredStudents : currentStudent ? [currentStudent] : [];
    if (targets.length === 0) return;

    let cancelled = false;
    const generate = async () => {
      const nextMap: Record<string, string> = {};
      for (const std of targets) {
        const payload =
          docType === 'admit_card'
            ? [
                'ANANDA PATHSHALA - EXAM ADMIT CARD',
                `Name: ${std.nameEn || std.nameBn} (${std.nameBn})`,
                `Student ID: ${std.id} | Roll: ${std.rollNo}`,
                `Class: ${std.className} (${std.section || 'Golap'})`,
                `Father: ${std.fatherNameBn}`,
                `Mother: ${std.motherNameBn}`,
                `Phone: ${std.emergencyPhone}`,
                `Exam: ${examName}`,
                `Room: ${examRoom}`,
              ].join('\n')
            : JSON.stringify({
                docType,
                studentId: std.id,
                name: std.nameEn,
                class: std.className,
                roll: std.rollNo,
                school: 'Ananda Pathshala',
              });
        try {
          nextMap[std.id] = await QRCode.toDataURL(payload, {
            width: 180,
            margin: 1,
            color: { dark: '#24461e', light: '#ffffff' },
          });
        } catch {
          // ignore
        }
      }
      if (!cancelled) {
        setQrMap((prev) => ({ ...prev, ...nextMap }));
      }
    };
    generate();
    return () => {
      cancelled = true;
    };
  }, [docType, viewMode, currentStudent, filteredStudents]);

  if (!currentStudent) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-slate-500">
        কোনো শিক্ষার্থী পাওয়া যায়নি।
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const renderAdmitCard = (std: Student) => {
    const qrUrl = qrMap[std.id];
    return (
      <div
        key={std.id}
        className="bg-[#fcfcf8] border border-slate-300 rounded-xl px-6 sm:px-10 pt-6 pb-8 shadow-md relative overflow-hidden print:shadow-none print:break-inside-avoid max-w-4xl mx-auto"
      >
        {/* Bottom-Left Curved Forest Green & Gold Corner Accent */}
        <svg
          viewBox="0 0 220 90"
          className="absolute bottom-0 left-0 w-44 sm:w-52 h-20 pointer-events-none select-none"
          preserveAspectRatio="none"
        >
          <path d="M0,10 Q65,70 215,90 L0,90 Z" fill="#e2b838" opacity="0.9" />
          <path d="M0,32 Q70,75 190,90 L0,90 Z" fill="#24461e" />
        </svg>

        {/* Bottom-Right Curved Forest Green & Gold Corner Accent */}
        <svg
          viewBox="0 0 220 90"
          className="absolute bottom-0 right-0 w-44 sm:w-52 h-20 pointer-events-none select-none"
          preserveAspectRatio="none"
        >
          <path d="M220,10 Q140,70 10,90 L220,90 Z" fill="#24461e" />
          <path d="M220,30 Q165,72 80,90 L220,90 Z" fill="#e2b838" opacity="0.92" />
        </svg>

        {/* Top Header: Logo (Left) + School Title & Address (Center) */}
        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-5">
          <div className="flex flex-col items-center shrink-0 sm:mt-1">
            <div className="w-20 h-20 rounded-full border-2 border-[#24461e] bg-white p-1 shadow-xs overflow-hidden flex items-center justify-center">
              <img
                src="/assets/fb/logo.jpg"
                alt="Ananda Pathshala Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <span className="mt-1.5 text-xs font-extrabold text-[#24461e] tracking-tight">
              আনন্দ পাঠশালা
            </span>
          </div>

          <div className="flex-1 text-center sm:pr-16">
            <h2 className="text-3xl sm:text-4xl font-serif font-black text-[#24461e] tracking-tight leading-none">
              Ananda Pathshala
            </h2>
            <p className="text-xs sm:text-[13px] font-semibold text-[#2b3a28] mt-2">
              22, Purna Chandra Lahiri Lane, Goshala, Courtpara, Kushtia, Bangladesh-7000
            </p>
            <p className="text-xs sm:text-[13px] font-semibold text-[#2b3a28] mt-0.5">
              E-mail- {SCHOOL_PROFILE.email || 'anandapathshala.bd@gmail.com'} &nbsp;&nbsp; Mobile- 01914-057511
            </p>

            {/* Gold-Bordered EXAM ADMIT CARD Badge */}
            <div className="mt-3.5 inline-block border-2 border-[#d4af37] bg-white/80 px-6 py-1.5 shadow-2xs">
              <span className="text-base sm:text-lg font-black tracking-wide text-[#2c3329]">
                EXAM ADMIT CARD
              </span>
            </div>
            <p className="text-[11px] font-bold text-[#24461e] mt-1">
              {examName} · {examStartDate} · {examRoom}
            </p>
          </div>
        </div>

        {/* Middle Section: Underlined Student Details (Left) + Photo & QR Code (Right) */}
        <div className="relative z-10 grid grid-cols-12 gap-5 items-start mt-4">
          {/* Left Form Lines */}
          <div className="col-span-12 sm:col-span-8 space-y-3.5 text-xs sm:text-sm text-[#1e261c] pt-2">
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[115px]">Student Name :</span>
              <div className="flex-1 border-b border-slate-500 pb-0.5 font-black text-slate-900 px-1">
                {std.nameEn || std.nameBn}{' '}
                {std.nameEn && std.nameBn ? (
                  <span className="text-xs font-semibold text-slate-600">({std.nameBn})</span>
                ) : null}
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[115px]">Father&apos;s Name :</span>
              <div className="flex-1 border-b border-slate-500 pb-0.5 font-bold text-slate-800 px-1">
                {std.fatherNameBn}
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[115px]">Mother&apos;s Name :</span>
              <div className="flex-1 border-b border-slate-500 pb-0.5 font-bold text-slate-800 px-1">
                {std.motherNameBn}
              </div>
            </div>

            <div className="grid grid-cols-12 gap-3 pt-1">
              <div className="col-span-6 flex items-baseline gap-2">
                <span className="font-bold whitespace-nowrap">Class :</span>
                <div className="flex-1 border-b border-slate-500 pb-0.5 font-black text-[#24461e] px-1">
                  {std.className} ({std.section || 'Golap'})
                </div>
              </div>
              <div className="col-span-6 flex items-baseline gap-2">
                <span className="font-bold whitespace-nowrap">Student&apos;s ID :</span>
                <div className="flex-1 border-b border-slate-500 pb-0.5 font-mono font-black text-slate-900 px-1">
                  {std.id} (Roll: {std.rollNo})
                </div>
              </div>
            </div>
          </div>

          {/* Right: Double-Bordered Student Photo + Scannable QR Code */}
          <div className="col-span-12 sm:col-span-4 flex items-center justify-center sm:justify-end gap-3">
            {/* Student Photo Frame */}
            <div className="p-1 rounded-xl border-2 border-[#d4af37] bg-white shadow-2xs">
              <div className="w-28 h-32 rounded-lg border border-[#24461e] flex flex-col items-center justify-center overflow-hidden bg-[#fcfcf8]">
                {std.photoUrl ? (
                  <img
                    src={std.photoUrl}
                    alt={std.nameBn}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-[#24461e] px-2 text-center">
                    <svg viewBox="0 0 64 64" className="w-12 h-12 stroke-[#24461e] fill-none" strokeWidth="2.5">
                      <circle cx="32" cy="22" r="10" />
                      <path d="M14 52c0-10 8-16 18-16s18 6 18 16" strokeLinecap="round" />
                    </svg>
                    <span className="text-[11px] font-bold leading-tight mt-1">
                      Student
                      <br />
                      Photo
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Scannable QR Code for Student Details */}
            {qrUrl && (
              <div className="flex flex-col items-center p-1.5 rounded-xl border-2 border-[#d4af37] bg-white shadow-2xs">
                <img
                  src={qrUrl}
                  alt={`QR ${std.id}`}
                  className="w-20 h-20 rounded"
                />
                <span className="text-[9px] font-black text-[#24461e] mt-1 tracking-tight">
                  SCAN DETAILS
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Rules Box (Soft Sage-Green Rounded Container) */}
        <div className="relative z-10 mt-6 rounded-xl border border-[#c5d1bc] bg-[#f3f6ef] px-5 py-3.5 text-xs text-[#263123] space-y-1.5">
          <p className="flex items-start gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#24461e] mt-1.5 shrink-0" />
            <span>Every student must arrive 10 minutes before the start of the exam.</span>
          </p>
          <p className="flex items-start gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#24461e] mt-1.5 shrink-0" />
            <span>If a student arrives more than 15 minutes late, they will not be allowed to participate in the exam.</span>
          </p>
          <p className="flex items-start gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#24461e] mt-1.5 shrink-0" />
            <span>Each exam will be conducted according to the exam routine.</span>
          </p>
          <p className="flex items-start gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#24461e] mt-1.5 shrink-0" />
            <span>
              Before entering the exam room, students must bring necessary items such as a board, pencil or pen, eraser, sharpener, and scale.
            </span>
          </p>
        </div>

        {/* Bottom Signatures */}
        <div className="relative z-10 mt-10 mb-2 px-6 sm:px-14 flex items-end justify-between text-xs sm:text-sm font-bold text-[#222b20]">
          <div className="text-center">
            <div className="w-40 sm:w-44 border-t border-slate-700 pt-1.5">
              Guardian&apos;s Signature
            </div>
          </div>

          <div className="text-center relative">
            {/* Stylized Principal Signature */}
            <svg
              viewBox="0 0 120 42"
              className="w-24 h-9 mx-auto -mb-2 text-slate-800"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path
                d="M18,28 C22,8 44,6 42,20 C40,32 24,28 28,18 C32,10 48,18 44,32 C41,38 35,34 40,26 C46,18 58,20 64,22 C70,24 78,18 92,22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="w-40 sm:w-44 border-t border-slate-700 pt-1.5">
              Principal&apos;s Signature
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderGuardianCard = (std: Student) => {
    const qrUrl = qrMap[std.id];
    const primaryPickup =
      std.authorizedPickups?.find((p) => p.isPrimary) || std.authorizedPickups?.[0];
    const guardianName = primaryPickup?.nameBn || std.fatherNameBn || std.motherNameBn;
    const guardianRel = primaryPickup?.relationBn || 'অভিভাবক (পিতা/মাতা)';
    const guardianPhone = primaryPickup?.phone || std.emergencyPhone;

    return (
      <div
        key={std.id}
        className="bg-white border-2 border-indigo-600 rounded-2xl p-5 shadow-sm relative overflow-hidden print:shadow-none print:break-inside-avoid max-w-md mx-auto w-full"
      >
        <div className="bg-indigo-700 -mx-5 -mt-5 px-5 py-3 mb-4 text-white flex items-center justify-between">
          <div>
            <h4 className="font-black text-sm">{SCHOOL_PROFILE.nameBn}</h4>
            <p className="text-[10px] text-indigo-100">অভিভাবক ও পিকআপ নিরাপত্তা কার্ড</p>
          </div>
          <span className="text-[10px] font-black bg-white/20 px-2.5 py-1 rounded-full">
            GUARDIAN PASS
          </span>
        </div>

        <div className="flex items-start gap-4">
          <div className="space-y-2 text-center shrink-0">
            {std.photoUrl ? (
              <img
                src={std.photoUrl}
                alt={std.nameBn}
                className="w-16 h-16 rounded-xl object-cover border-2 border-indigo-200 mx-auto"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center text-indigo-700 font-black text-xl mx-auto">
                {std.nameBn.charAt(0)}
              </div>
            )}
            <span className="block text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
              রোল: {toBengaliNumber(std.rollNo)}
            </span>
          </div>

          <div className="flex-1 text-xs space-y-1">
            <p className="text-slate-500 text-[10px] font-bold uppercase">শিক্ষার্থীর তথ্য</p>
            <p className="font-black text-slate-900 text-sm">{std.nameBn}</p>
            <p className="text-slate-600 font-semibold">
              শ্রেণি: {getSchoolClassNameBn(std.className)} ({std.section || 'গোলাপ'})
            </p>
            <div className="pt-2 mt-2 border-t border-slate-100">
              <p className="text-indigo-700 text-[10px] font-bold uppercase">অনুমোদিত অভিভাবক</p>
              <p className="font-bold text-slate-900">{guardianName}</p>
              <p className="text-slate-600">সম্পর্ক: {guardianRel}</p>
              <p className="font-bold text-emerald-700 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3" /> {guardianPhone}
              </p>
            </div>
          </div>

          {qrUrl && (
            <div className="shrink-0 flex flex-col items-center">
              <img src={qrUrl} alt="QR" className="w-16 h-16 border border-slate-200 rounded-lg" />
              <span className="text-[9px] text-slate-400 mt-1 font-bold">গেট স্ক্যান</span>
            </div>
          )}
        </div>

        <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
          <span>ছুটির সময় গেটে এই কার্ড প্রদর্শন বাধ্যতামূলক</span>
          <span className="font-bold text-indigo-700">অধ্যক্ষ স্বাক্ষরিত</span>
        </div>
      </div>
    );
  };

  const renderTestimonial = (std: Student) => {
    const qrUrl = qrMap[std.id];
    return (
      <div className="bg-white border-4 border-double border-amber-600 rounded-2xl p-8 sm:p-10 shadow-sm print:shadow-none max-w-3xl mx-auto">
        <div className="text-center border-b-2 border-amber-200 pb-5 mb-6">
          <p className="text-xs font-bold text-amber-700 tracking-widest uppercase">
            বিসমিল্লাহির রাহমানির রাহিম
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {SCHOOL_PROFILE.nameBn}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
            {SCHOOL_PROFILE.addressBn} · ফোন: {SCHOOL_PROFILE.phoneBn}
          </p>
          <div className="inline-block mt-4 px-6 py-1.5 bg-amber-50 border border-amber-400 rounded-full text-amber-900 font-black text-base">
            প্রশংসাপত্র (TESTIMONIAL)
          </div>
        </div>

        <div className="flex justify-between text-xs font-bold text-slate-600 mb-6">
          <span>স্মারক নং: {testimonialNo}</span>
          <span>তারিখ: {issueDateBn}</span>
        </div>

        <div className="text-sm sm:text-base leading-8 text-slate-800 space-y-4 text-justify">
          <p>
            এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <strong>{std.nameBn}</strong> ({std.nameEn}), পিতা:{' '}
            <strong>{std.fatherNameBn}</strong>, মাতা: <strong>{std.motherNameBn}</strong>, জন্ম
            তারিখ: <strong>{std.birthDate}</strong>, অত্র প্রতিষ্ঠানের{' '}
            <strong>{getSchoolClassNameBn(std.className)}</strong> শ্রেণির (শাখা:{' '}
            {std.section || 'গোলাপ'}, রোল নং: <strong>{toBengaliNumber(std.rollNo)}</strong>, শিক্ষাবর্ষ:{' '}
            <strong>{std.academicYear || '২০২৬'}</strong>) একজন নিয়মিত শিক্ষার্থী।
          </p>
          <p>{academicNote}</p>
          <p>
            আমার জানামতে প্রতিষ্ঠানে অধ্যয়নকালীন সময়ে তার স্বভাব-চরিত্র ও আচরণ{' '}
            <strong>{conductNote}</strong> ছিল এবং সে রাষ্ট্র বা বিদ্যালয়ের শৃঙ্খলা পরিপন্থী কোনো
            কাজে জড়িত ছিল না।
          </p>
          <p>আমি তার জীবনের সর্বাঙ্গীণ মঙ্গল ও উজ্জ্বল ভবিষ্যৎ কামনা করি।</p>
        </div>

        <div className="mt-12 pt-6 flex items-end justify-between">
          <div className="flex items-center gap-3">
            {qrUrl && (
              <img src={qrUrl} alt="QR" className="w-16 h-16 border border-slate-200 rounded-lg p-0.5" />
            )}
            <div className="text-[11px] text-slate-500">
              <p className="font-bold text-slate-700">যাচাইকরণ কোড</p>
              <p>ID: {std.id}</p>
            </div>
          </div>

          <div className="flex gap-10 text-center text-xs font-bold text-slate-800">
            <div>
              <div className="w-32 border-t border-slate-400 pt-1.5">শ্রেণি শিক্ষক</div>
            </div>
            <div>
              <div className="w-36 border-t border-slate-400 pt-1.5">প্রধান শিক্ষক / অধ্যক্ষ</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTC = (std: Student) => {
    const qrUrl = qrMap[std.id];
    return (
      <div className="bg-white border-4 border-double border-rose-700 rounded-2xl p-8 sm:p-10 shadow-sm print:shadow-none max-w-3xl mx-auto">
        <div className="text-center border-b-2 border-rose-200 pb-5 mb-6">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            {SCHOOL_PROFILE.nameBn}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
            {SCHOOL_PROFILE.addressBn} · ফোন: {SCHOOL_PROFILE.phoneBn}
          </p>
          <div className="inline-block mt-4 px-6 py-1.5 bg-rose-50 border border-rose-400 rounded-full text-rose-900 font-black text-base">
            ছাড়পত্র / TRANSFER CERTIFICATE (TC)
          </div>
        </div>

        <div className="flex justify-between text-xs font-bold text-slate-600 mb-6">
          <span>টিসি ক্রমিক নং: {tcSerialNo}</span>
          <span>ইস্যুর তারিখ: {issueDateBn}</span>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden text-xs sm:text-sm mb-6">
          <table className="w-full">
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600 w-2/5">শিক্ষার্থীর নাম</td>
                <td className="px-4 py-2.5 font-black text-slate-900">{std.nameBn} ({std.nameEn})</td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">পিতার নাম</td>
                <td className="px-4 py-2.5 font-semibold text-slate-900">{std.fatherNameBn}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">মাতার নাম</td>
                <td className="px-4 py-2.5 font-semibold text-slate-900">{std.motherNameBn}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">জন্ম তারিখ ও ঠিকানা</td>
                <td className="px-4 py-2.5 text-slate-800">{std.birthDate} · {std.homeAddressBn}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">শ্রেণি, শাখা ও রোল</td>
                <td className="px-4 py-2.5 font-bold text-emerald-800">
                  {getSchoolClassNameBn(std.className)} · {std.section || 'গোলাপ'} · রোল {toBengaliNumber(std.rollNo)}
                </td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">সর্বশেষ উপস্থিতির তারিখ</td>
                <td className="px-4 py-2.5 text-slate-800">{lastAttendDateBn}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">বকেয়া ও ফি অবস্থা</td>
                <td className="px-4 py-2.5 font-bold text-emerald-700">{duesStatusBn}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">প্রতিষ্ঠান ত্যাগের কারণ</td>
                <td className="px-4 py-2.5 text-slate-800">{tcReason}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          অভিভাবকের আবেদনের প্রেক্ষিতে এবং বিদ্যালয়ের সকল পাওনাদি পরিশোধ সাপেক্ষে তাকে এই ছাড়পত্র প্রদান করা হলো। তার চরিত্র ও আচরণ সন্তোষজনক।
        </p>

        <div className="mt-12 pt-6 flex items-end justify-between">
          <div className="flex items-center gap-3">
            {qrUrl && (
              <img src={qrUrl} alt="QR" className="w-16 h-16 border border-slate-200 rounded-lg p-0.5" />
            )}
            <div className="text-[11px] text-slate-500">
              <p className="font-bold text-slate-700">ডিজিটাল ভেরিফিকেশন</p>
              <p>ID: {std.id}</p>
            </div>
          </div>

          <div className="flex gap-10 text-center text-xs font-bold text-slate-800">
            <div>
              <div className="w-32 border-t border-slate-400 pt-1.5">হিসাবরক্ষক</div>
            </div>
            <div>
              <div className="w-36 border-t border-slate-400 pt-1.5">প্রধান শিক্ষক / অধ্যক্ষ</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar (Screen Only) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {docType === 'admit_card' && <FileBadge className="w-5 h-5 text-emerald-700" />}
            {docType === 'guardian_card' && <ShieldCheck className="w-5 h-5 text-indigo-700" />}
            {docType === 'testimonial' && <Award className="w-5 h-5 text-amber-600" />}
            {docType === 'tc' && <FileOutput className="w-5 h-5 text-rose-700" />}
            <h3 className="font-black text-slate-900">
              {docType === 'admit_card' && 'পরীক্ষার প্রবেশপত্র (Admit Card)'}
              {docType === 'guardian_card' && 'অভিভাবক ও পিকআপ কার্ড (Guardian Pass)'}
              {docType === 'testimonial' && 'প্রশংসাপত্র (Testimonial Certificate)'}
              {docType === 'tc' && 'ছাড়পত্র (Transfer Certificate - TC)'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {(docType === 'admit_card' || docType === 'guardian_card') && (
              <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setViewMode('single')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                    viewMode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" /> একক
                </button>
                <button
                  onClick={() => setViewMode('batch')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                    viewMode === 'batch' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> ব্যাচ ({toBengaliNumber(filteredStudents.length)})
                </button>
              </div>
            )}

            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition"
            >
              <Printer className="w-4 h-4" /> প্রিন্ট / PDF সেভ
            </button>
          </div>
        </div>

        {/* Student selector + Doc-specific configuration */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">শিক্ষার্থী নির্বাচন</label>
            <select
              value={currentStudent.id}
              onChange={(e) => onSelectStudent(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
            >
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameBn} — {getSchoolClassNameBn(s.className)} (রোল {toBengaliNumber(s.rollNo)})
                </option>
              ))}
            </select>
          </div>

          {docType === 'admit_card' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">পরীক্ষার নাম</label>
                <select
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  {EXAM_OPTIONS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">পরীক্ষা শুরুর তারিখ</label>
                <input
                  type="text"
                  value={examStartDate}
                  onChange={(e) => setExamStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">কক্ষ ও সময়</label>
                <input
                  type="text"
                  value={examRoom}
                  onChange={(e) => setExamRoom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
            </>
          )}

          {docType === 'testimonial' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">স্মারক নং</label>
                <input
                  type="text"
                  value={testimonialNo}
                  onChange={(e) => setTestimonialNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">ইস্যুর তারিখ</label>
                <input
                  type="text"
                  value={issueDateBn}
                  onChange={(e) => setIssueDateBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">আচরণ / চরিত্র</label>
                <input
                  type="text"
                  value={conductNote}
                  onChange={(e) => setConductNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
            </>
          )}

          {docType === 'tc' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">টিসি ক্রমিক নং</label>
                <input
                  type="text"
                  value={tcSerialNo}
                  onChange={(e) => setTcSerialNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">ত্যাগের কারণ</label>
                <select
                  value={tcReason}
                  onChange={(e) => setTcReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  {TC_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">বকেয়া স্ট্যাটাস</label>
                <input
                  type="text"
                  value={duesStatusBn}
                  onChange={(e) => setDuesStatusBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Printable Preview Area */}
      {docType === 'admit_card' && (
        <div className={viewMode === 'batch' ? 'grid grid-cols-1 gap-5' : ''}>
          {(viewMode === 'batch' ? filteredStudents : [currentStudent]).map((std) =>
            renderAdmitCard(std)
          )}
        </div>
      )}

      {docType === 'guardian_card' && (
        <div className={viewMode === 'batch' ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : ''}>
          {(viewMode === 'batch' ? filteredStudents : [currentStudent]).map((std) =>
            renderGuardianCard(std)
          )}
        </div>
      )}

      {docType === 'testimonial' && renderTestimonial(currentStudent)}
      {docType === 'tc' && renderTC(currentStudent)}
    </div>
  );
};
