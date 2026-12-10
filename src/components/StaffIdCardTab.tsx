import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { TeacherMember } from '../types/school';
import {
  Printer,
  IdCard,
  Search,
  Filter,
  Eye,
} from 'lucide-react';
import {
  OfficialTeacherIdCardFront,
  OfficialTeacherIdCardBack,
  getTeacherQrPayload,
  FACEBOOK_PAGE_URL,
} from './OfficialTeacherIdCard';

interface StaffIdCardTabProps {
  staffList: TeacherMember[];
  onOpenSingleModal?: (teacher: TeacherMember) => void;
}

export const StaffIdCardTab: React.FC<StaffIdCardTabProps> = ({
  staffList,
  onOpenSingleModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'teacher' | 'support_staff' | 'principal'>('all');
  const [cardSideView, setCardSideView] = useState<'both' | 'front' | 'back'>('both');
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [fbQrUrl, setFbQrUrl] = useState<string>('');

  // Filter staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter((m) => {
      const matchesSearch =
        m.nameBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.designationBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.designationEn && m.designationEn.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.phone && m.phone.includes(searchQuery));
      const matchesCat = categoryFilter === 'all' || m.staffCategory === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [staffList, searchQuery, categoryFilter]);

  // Generate shared Facebook QR code once on mount
  useEffect(() => {
    QRCode.toDataURL(FACEBOOK_PAGE_URL, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => setFbQrUrl(url))
      .catch(() => {});
  }, []);

  // Generate QR codes for all filtered staff
  useEffect(() => {
    filteredStaff.forEach((tch) => {
      if (!qrMap[tch.id]) {
        const qrPayload = getTeacherQrPayload(tch);
        QRCode.toDataURL(qrPayload, {
          width: 160,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#0f172a', light: '#ffffff' },
        })
          .then((url) => {
            setQrMap((prev) => ({ ...prev, [tch.id]: url }));
          })
          .catch(() => {});
      }
    });
  }, [filteredStaff, qrMap]);

  const handlePrintAll = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-indigo-900 rounded-3xl p-6 sm:p-7 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 border-b-4 border-amber-400 print:hidden">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-amber-200">
            <IdCard className="w-3.5 h-3.5" />
            <span>অফিশিয়াল ডিজিটাল সার্ভিস কার্ড সেন্টার</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            শিক্ষক ও স্টাফ ডিজিটাল আইডি কার্ড
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl leading-relaxed">
            আনন্দ পাঠশালার সকল শিক্ষক ও কর্মকর্তা-কর্মচারীদের অফিসিয়াল ফ্রন্ট ও ব্যাক ডিজিটাল কিউআর সমৃদ্ধ স্মার্ট আইডি কার্ড প্রিভিউ ও প্রিন্ট কনসোল।
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handlePrintAll}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 active:scale-95 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-all"
            title="সকল ফিল্টারকৃত আইডি কার্ড একসাথে প্রিন্ট করুন"
          >
            <Printer className="w-4 h-4 text-slate-900" />
            <span>একযোগে সকল আইডি কার্ড প্রিন্ট ({filteredStaff.length})</span>
          </button>
        </div>
      </div>

      {/* Filter, Search, and Card Side View Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3 print:hidden">
        <div className="relative w-full xl:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="শিক্ষক বা স্টাফের নাম খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1 shrink-0">
              <Filter className="w-3.5 h-3.5" /> ফিল্টার:
            </span>
            {[
              { id: 'all', label: `সকল (${staffList.length})` },
              { id: 'teacher', label: 'শিক্ষকমণ্ডলী' },
              { id: 'principal', label: 'প্রশাসন' },
              { id: 'support_staff', label: 'সহায়ক স্টাফ' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id as 'all' | 'teacher' | 'support_staff' | 'principal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setCardSideView('both')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                cardSideView === 'both'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              উভয় পিঠ
            </button>
            <button
              type="button"
              onClick={() => setCardSideView('front')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                cardSideView === 'front'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              সম্মুখভাগ (Front)
            </button>
            <button
              type="button"
              onClick={() => setCardSideView('back')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                cardSideView === 'back'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              পেছনভাগ (Back)
            </button>
          </div>
        </div>
      </div>

      {/* Grid of Printable Official Teacher & Staff ID Cards */}
      <div
        className={`grid gap-6 ${
          cardSideView === 'both'
            ? 'grid-cols-1 2xl:grid-cols-2 print:grid-cols-1 print:gap-6'
            : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-2 print:gap-4'
        }`}
      >
        {filteredStaff.map((teacher) => {
          const qrUrl = qrMap[teacher.id];
          const originalIdx = staffList.findIndex((s) => s.id === teacher.id);

          return (
            <div
              key={teacher.id}
              className="bg-[#f8f5ec] rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between print:bg-white print:border-none print:shadow-none print:break-inside-avoid"
            >
              {/* Teacher Header Strip (Screen only) */}
              <div className="px-5 py-3 bg-white/80 border-b border-slate-200/80 flex items-center justify-between gap-2 print:hidden">
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 text-sm truncate">
                    {teacher.nameBn} ({teacher.nameEn})
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium truncate">
                    {teacher.designationBn}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {teacher.biometricEnrollId || teacher.id.toUpperCase()}
                </span>
              </div>

              {/* ID Card Visuals (Front & Back) */}
              <div className="p-4 sm:p-6 flex flex-wrap items-center justify-center gap-6 print:p-2 print:gap-4">
                {(cardSideView === 'both' || cardSideView === 'front') && (
                  <div className="flex flex-col items-center gap-2">
                    {cardSideView === 'both' && (
                      <span className="text-[11px] font-black tracking-widest text-slate-800 uppercase print:hidden">
                        FRONT
                      </span>
                    )}
                    <OfficialTeacherIdCardFront
                      teacher={teacher}
                      qrUrl={qrUrl}
                      index={originalIdx >= 0 ? originalIdx : undefined}
                    />
                  </div>
                )}

                {(cardSideView === 'both' || cardSideView === 'back') && (
                  <div className="flex flex-col items-center gap-2">
                    {cardSideView === 'both' && (
                      <span className="text-[11px] font-black tracking-widest text-slate-800 uppercase print:hidden">
                        BACK
                      </span>
                    )}
                    <OfficialTeacherIdCardBack fbQrUrl={fbQrUrl} />
                  </div>
                )}
              </div>

              {/* Card Footer Actions (Non-print) */}
              <div className="p-3 bg-white border-t border-slate-200/80 flex items-center justify-between gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => onOpenSingleModal?.(teacher)}
                  className="flex-1 py-2 px-3 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>বড় করে দেখুন</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenSingleModal?.(teacher);
                    setTimeout(() => window.print(), 300);
                  }}
                  className="py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                  title="এই আইডি কার্ডটি প্রিন্ট করুন"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredStaff.length === 0 && (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <IdCard className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h4 className="font-bold text-slate-700 text-base">কোনো শিক্ষক বা স্টাফ আইডি কার্ড পাওয়া যায়নি</h4>
          <p className="text-slate-400 text-xs mt-1">অনুসন্ধানের কি-ওয়ার্ড পরিবর্তন করে চেষ্টা করুন।</p>
        </div>
      )}
    </div>
  );
};
