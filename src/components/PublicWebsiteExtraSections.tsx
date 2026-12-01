import React, { useMemo, useState } from 'react';
import { Student, SchoolClass, SchoolProfile } from '../types/school';
import { getSchoolClassNameBn, toBengaliNumber } from '../utils/schoolLogic';
import {
  Award,
  Users,
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  Navigation,
  Sparkles,
  BarChart3,
} from 'lucide-react';

interface PublicWebsiteExtraSectionsProps {
  students: Student[];
  schoolProfile: SchoolProfile;
}

const DEMOGRAPHICS_CLASSES: SchoolClass[] = [
  'HateKhori',
  'Play',
  'Nursery',
  'KG',
  'Class-1',
  'Class-2',
];

export const PublicWebsiteExtraSections: React.FC<PublicWebsiteExtraSectionsProps> = ({
  students,
  schoolProfile,
}) => {
  const [selectedDemoClass, setSelectedDemoClass] = useState<SchoolClass | 'all'>('all');

  // Contact inquiry form state
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryTopic, setInquiryTopic] = useState('ভর্তি সংক্রান্ত তথ্য');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  // Best Students (pick top roll / featured students per class, up to 6)
  const bestStudents = useMemo(() => {
    const sorted = [...students].sort((a, b) => {
      const ra = parseInt(a.rollNo, 10) || 999;
      const rb = parseInt(b.rollNo, 10) || 999;
      return ra - rb;
    });
    const seenClasses = new Set<string>();
    const featured: Student[] = [];
    for (const s of sorted) {
      if (!seenClasses.has(s.className)) {
        seenClasses.add(s.className);
        featured.push(s);
      }
      if (featured.length >= 6) break;
    }
    if (featured.length < 4) {
      for (const s of sorted) {
        if (!featured.find((f) => f.id === s.id)) {
          featured.push(s);
        }
        if (featured.length >= 4) break;
      }
    }
    return featured;
  }, [students]);

  // Class-wise demographic summary
  const classBreakdown = useMemo(() => {
    return DEMOGRAPHICS_CLASSES.map((cls) => {
      const list = students.filter((s) => s.className === cls);
      const male = list.filter((s) => s.gender === 'male').length;
      const female = list.filter((s) => s.gender === 'female').length;
      return {
        cls,
        nameBn: getSchoolClassNameBn(cls),
        male,
        female,
        total: list.length,
      };
    }).filter((row) => selectedDemoClass === 'all' || row.cls === selectedDemoClass);
  }, [students, selectedDemoClass]);

  const totalStats = useMemo(() => {
    const male = classBreakdown.reduce((acc, r) => acc + r.male, 0);
    const female = classBreakdown.reduce((acc, r) => acc + r.female, 0);
    return { male, female, total: male + female };
  }, [classBreakdown]);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryName.trim() || !inquiryPhone.trim()) return;
    setInquirySubmitted(true);
    setInquiryName('');
    setInquiryPhone('');
    setInquiryMessage('');
    setTimeout(() => setInquirySubmitted(false), 5000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 space-y-10">
      {/* ===================================================================== */}
      {/* 1. BEST STUDENTS SHOWCASE                                             */}
      {/* ===================================================================== */}
      {bestStudents.length > 0 && (
        <section className="bg-white rounded-3xl border border-amber-200/80 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
                <Sparkles className="w-3.5 h-3.5" />
                <span>মেধাবী শিক্ষার্থী হাইলাইট</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                আমাদের কৃতি ও সেরা শিক্ষার্থীরা (Best Students)
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-500">
              শিক্ষাবর্ষ: ২০২৬
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {bestStudents.map((std, idx) => (
              <div
                key={std.id}
                className="rounded-2xl border border-slate-200 bg-gradient-to-br from-amber-50/50 via-white to-emerald-50/40 p-4 flex items-center gap-4 hover:shadow-md transition"
              >
                <div className="relative shrink-0">
                  {std.photoUrl ? (
                    <img
                      src={std.photoUrl}
                      alt={std.nameBn}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-300"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-emerald-600 text-white flex items-center justify-center font-black text-2xl">
                      {std.nameBn.charAt(0)}
                    </div>
                  )}
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center shadow">
                    #{toBengaliNumber(idx + 1)}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500 shrink-0" />
                    <h3 className="font-black text-slate-900 text-sm truncate">
                      {std.nameBn}
                    </h3>
                  </div>
                  <p className="text-xs font-bold text-emerald-700">
                    শ্রেণি: {getSchoolClassNameBn(std.className)} ({std.section || 'গোলাপ'})
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    রোল নং: {toBengaliNumber(std.rollNo)} · সেশন: {std.academicYear || '২০২৬'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 2. RUNNING STUDENTS DEMOGRAPHICS                                      */}
      {/* ===================================================================== */}
      <section className="bg-white rounded-3xl border border-emerald-200/80 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>চলমান শিক্ষার্থীর পরিসংখ্যান</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              শ্রেণিভিত্তিক শিক্ষার্থী ও জনতাত্ত্বিক তথ্য
            </h2>
          </div>

          <select
            value={selectedDemoClass}
            onChange={(e) => setSelectedDemoClass(e.target.value as SchoolClass | 'all')}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
          >
            <option value="all">সকল শ্রেণি ({toBengaliNumber(students.length)} জন)</option>
            {DEMOGRAPHICS_CLASSES.map((c) => (
              <option key={c} value={c}>
                {getSchoolClassNameBn(c)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-center">
            <p className="text-xs font-bold text-slate-500">মোট শিক্ষার্থী</p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {toBengaliNumber(totalStats.total)}
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-center">
            <p className="text-xs font-bold text-sky-700">ছাত্র (ছেলে)</p>
            <p className="text-2xl font-black text-sky-900 mt-1">
              {toBengaliNumber(totalStats.male)}
            </p>
          </div>
          <div className="rounded-2xl bg-pink-50 border border-pink-200 p-4 text-center">
            <p className="text-xs font-bold text-pink-700">ছাত্রী (মেয়ে)</p>
            <p className="text-2xl font-black text-pink-900 mt-1">
              {toBengaliNumber(totalStats.female)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-emerald-900 text-white font-bold">
              <tr>
                <th className="px-4 py-3 text-left">শ্রেণি</th>
                <th className="px-4 py-3 text-center">ছাত্র (ছেলে)</th>
                <th className="px-4 py-3 text-center">ছাত্রী (মেয়ে)</th>
                <th className="px-4 py-3 text-center">মোট শিক্ষার্থী</th>
                <th className="px-4 py-3 text-left hidden sm:table-cell">অনুপাত</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classBreakdown.map((row) => {
                const malePct = row.total > 0 ? Math.round((row.male / row.total) * 100) : 0;
                return (
                  <tr key={row.cls} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-black text-slate-900">{row.nameBn}</td>
                    <td className="px-4 py-3 text-center font-bold text-sky-700">
                      {toBengaliNumber(row.male)}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-pink-700">
                      {toBengaliNumber(row.female)}
                    </td>
                    <td className="px-4 py-3 text-center font-black text-emerald-800">
                      {toBengaliNumber(row.total)}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <div className="w-full max-w-[160px] h-2 bg-pink-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sky-600"
                          style={{ width: `${malePct}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. CONTACT US, GOOGLE MAP & INQUIRY FORM                              */}
      {/* ===================================================================== */}
      <section
        id="contact-map"
        className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-2 gap-8"
      >
        {/* Left: Map & Address */}
        <div className="space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black">
              <MapPin className="w-3.5 h-3.5" />
              <span>ক্যাম্পাস লোকেশন ও যোগাযোগ</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
              আমাদের ঠিকানা ও ম্যাপ
            </h2>
          </div>

          <div className="rounded-2xl overflow-hidden border border-slate-200 h-56 bg-slate-100">
            <iframe
              title="Ananda Pathshala Location"
              src="https://maps.google.com/maps?q=Kushtia%20Bangladesh&t=&z=14&ie=UTF8&iwloc=&output=embed"
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>

          <div className="space-y-2 text-xs sm:text-sm text-slate-700">
            <p className="flex items-start gap-2 font-semibold">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{schoolProfile.addressBn}</span>
            </p>
            <p className="flex items-center gap-2 font-semibold">
              <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{schoolProfile.phoneBn}</span>
            </p>
            <p className="flex items-center gap-2 font-semibold">
              <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{schoolProfile.email}</span>
            </p>
          </div>

          <a
            href="https://maps.google.com/?q=19+Purno+Chandra+Lahiri+Lane+Kushtia"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black transition"
          >
            <Navigation className="w-4 h-4" />
            <span>গুগল ম্যাপে দিকনির্দেশনা দেখুন (Get Directions)</span>
          </a>
        </div>

        {/* Right: Inquiry Form */}
        <div className="bg-slate-50 rounded-2xl p-5 sm:p-6 border border-slate-200 space-y-4">
          <h3 className="text-lg font-black text-slate-900">
            সরাসরি বার্তা বা অনুসন্ধান পাঠান
          </h3>
          <p className="text-xs text-slate-500">
            ভর্তি, টিউশন ফি বা বিদ্যালয় সংক্রান্ত যেকোনো প্রশ্ন থাকলে নিচের ফর্মে লিখুন।
          </p>

          {inquirySubmitted && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>আপনার বার্তাটি সফলভাবে গৃহীত হয়েছে! শীঘ্রই কর্তৃপক্ষ যোগাযোগ করবে।</span>
            </div>
          )}

          <form onSubmit={handleInquirySubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                আপনার নাম *
              </label>
              <input
                type="text"
                required
                placeholder="অভিভাবকের নাম লিখুন"
                value={inquiryName}
                onChange={(e) => setInquiryName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  মোবাইল নম্বর *
                </label>
                <input
                  type="text"
                  required
                  placeholder="017XXXXXXXX"
                  value={inquiryPhone}
                  onChange={(e) => setInquiryPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  বিষয়
                </label>
                <select
                  value={inquiryTopic}
                  onChange={(e) => setInquiryTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  <option value="ভর্তি সংক্রান্ত তথ্য">ভর্তি সংক্রান্ত তথ্য</option>
                  <option value="টিউশন ফি ও সময়সূচি">টিউশন ফি ও সময়সূচি</option>
                  <option value="অন্যান্য / মতামত">অন্যান্য / মতামত</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                আপনার বার্তা
              </label>
              <textarea
                rows={3}
                placeholder="বিস্তারিত লিখুন..."
                value={inquiryMessage}
                onChange={(e) => setInquiryMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>বার্তা পাঠান</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
