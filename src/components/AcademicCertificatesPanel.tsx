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
        const payload = JSON.stringify({
          docType,
          studentId: std.id,
          name: std.nameEn,
          class: std.className,
          roll: std.rollNo,
          school: 'Ananda Pathshala',
        });
        try {
          nextMap[std.id] = await QRCode.toDataURL(payload, {
            width: 140,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' },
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
        className="bg-white border-2 border-emerald-700 rounded-2xl p-5 shadow-sm relative overflow-hidden print:shadow-none print:break-inside-avoid"
      >
        {/* Top School Header */}
        <div className="flex items-center justify-between border-b-2 border-emerald-100 pb-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black text-xl shrink-0">
              আ
            </div>
            <div>
              <h3 className="text-lg font-black text-emerald-900 leading-tight">
                {SCHOOL_PROFILE.nameBn}
              </h3>
              <p className="text-[11px] font-semibold text-slate-600">
                {SCHOOL_PROFILE.addressBn} · মোবাইল: {SCHOOL_PROFILE.phoneBn}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 rounded-lg text-xs font-black tracking-wide">
              প্রবেশপত্র / ADMIT CARD
            </span>
            <p className="text-[11px] font-bold text-slate-600 mt-1">{examName}</p>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-12 gap-4 items-center">
          <div className="col-span-3 sm:col-span-2 flex flex-col items-center">
            {std.photoUrl ? (
              <img
                src={std.photoUrl}
                alt={std.nameBn}
                className="w-20 h-24 object-cover rounded-xl border-2 border-emerald-200"
              />
            ) : (
              <div className="w-20 h-24 rounded-xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-emerald-700 font-black text-2xl">
                {std.nameBn.charAt(0)}
              </div>
            )}
            <span className="mt-1.5 text-[10px] font-bold text-slate-500">
              ID: {std.id}
            </span>
          </div>

          <div className="col-span-9 sm:col-span-7 space-y-1.5 text-xs">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
              <p>
                <span className="text-slate-500 font-semibold">নাম:</span>{' '}
                <strong className="text-slate-900">{std.nameBn}</strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">রোল নং:</span>{' '}
                <strong className="text-emerald-800">{toBengaliNumber(std.rollNo)}</strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">শ্রেণি:</span>{' '}
                <strong className="text-slate-900">{getSchoolClassNameBn(std.className)}</strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">শাখা:</span>{' '}
                <strong className="text-slate-900">{std.section || 'গোলাপ'}</strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">পিতা:</span>{' '}
                <span className="text-slate-800 font-medium">{std.fatherNameBn}</span>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">মাতা:</span>{' '}
                <span className="text-slate-800 font-medium">{std.motherNameBn}</span>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">পরীক্ষা শুরু:</span>{' '}
                <strong className="text-slate-900">{examStartDate}</strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">কক্ষ নং:</span>{' '}
                <strong className="text-slate-900">{examRoom}</strong>
              </p>
            </div>
            <p className="pt-1 text-[11px] text-emerald-800 font-bold">
              সময়: {examTime}
            </p>
          </div>

          <div className="col-span-12 sm:col-span-3 flex sm:flex-col items-center justify-between sm:justify-center gap-2 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-3">
            {qrUrl && (
              <img src={qrUrl} alt="QR" className="w-16 h-16 border border-slate-200 rounded-lg p-0.5" />
            )}
            <div className="text-center mt-2">
              <div className="w-24 border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-700">
                প্রধান শিক্ষকের স্বাক্ষর
              </div>
            </div>
          </div>
        </div>

        {/* Footer Rules */}
        <div className="mt-4 pt-2.5 border-t border-dashed border-slate-200 flex flex-wrap items-center justify-between text-[10px] text-slate-500 font-medium">
          <span>* পরীক্ষা শুরুর ১৫ মিনিট পূর্বে আসন গ্রহণ করতে হবে।</span>
          <span>* প্রবেশপত্র ব্যতীত পরীক্ষায় অংশগ্রহণ করা যাবে না।</span>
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
