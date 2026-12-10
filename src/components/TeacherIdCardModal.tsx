import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { TeacherMember } from '../types/school';
import {
  Printer,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  OfficialTeacherIdCardFront,
  OfficialTeacherIdCardBack,
  getTeacherQrPayload,
  FACEBOOK_PAGE_URL,
} from './OfficialTeacherIdCard';

interface TeacherIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: TeacherMember | null;
}

export const TeacherIdCardModal: React.FC<TeacherIdCardModalProps> = ({
  isOpen,
  onClose,
  teacher,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [fbQrDataUrl, setFbQrDataUrl] = useState<string>('');
  const [cardSideView, setCardSideView] = useState<'both' | 'front' | 'back'>('both');

  useEffect(() => {
    QRCode.toDataURL(FACEBOOK_PAGE_URL, {
      width: 200,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setFbQrDataUrl(url))
      .catch((err) => console.error('FB QR code error:', err));
  }, []);

  useEffect(() => {
    if (teacher) {
      const qrPayload = getTeacherQrPayload(teacher);
      QRCode.toDataURL(qrPayload, {
        width: 180,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('QR code error:', err));
    }
  }, [teacher]);

  if (!isOpen || !teacher) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white print:static"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#f8f5ec] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 max-h-[95vh] flex flex-col print:border-none print:shadow-none print:w-full print:max-w-none print:max-h-none print:m-0 print:bg-white"
      >
        {/* Header (Non-print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-[#0E4D2E] text-white print:hidden shrink-0 border-b-2 border-[#D4AF37]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#F4D67B]" />
            <div>
              <h3 className="font-bold text-base sm:text-lg leading-tight">
                শিক্ষক ও স্টাফ অফিসিয়াল ডিজিটাল আইডি কার্ড
              </h3>
              <p className="text-[11px] text-emerald-100/90">
                {teacher.nameBn} ({teacher.nameEn}) · {teacher.designationBn}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Side View Toggle */}
            <div className="flex items-center bg-white/10 p-1 rounded-xl border border-white/15 text-xs">
              <button
                type="button"
                onClick={() => setCardSideView('both')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  cardSideView === 'both'
                    ? 'bg-[#F4D67B] text-[#0E4D2E]'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                উভয় পিঠ
              </button>
              <button
                type="button"
                onClick={() => setCardSideView('front')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  cardSideView === 'front'
                    ? 'bg-[#F4D67B] text-[#0E4D2E]'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                সম্মুখভাগ
              </button>
              <button
                type="button"
                onClick={() => setCardSideView('back')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  cardSideView === 'back'
                    ? 'bg-[#F4D67B] text-[#0E4D2E]'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                পেছনভাগ
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F4D67B] hover:bg-[#f7df96] text-[#0E4D2E] rounded-xl text-xs sm:text-sm font-black transition-all shadow-sm cursor-pointer"
              title="আইডি কার্ড প্রিন্ট করুন"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-emerald-200 hover:text-white hover:bg-white/10 rounded-lg transition-all cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Card Area */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1 flex flex-col lg:flex-row items-center justify-center gap-8 print:p-4 print:m-0 print:flex-row print:gap-6 print:overflow-visible">
          {(cardSideView === 'both' || cardSideView === 'front') && (
            <div className="flex flex-col items-center gap-2.5">
              {cardSideView === 'both' && (
                <span className="text-xs font-black tracking-widest text-slate-800 uppercase print:hidden">
                  FRONT
                </span>
              )}
              <OfficialTeacherIdCardFront teacher={teacher} qrUrl={qrDataUrl} />
            </div>
          )}

          {(cardSideView === 'both' || cardSideView === 'back') && (
            <div className="flex flex-col items-center gap-2.5">
              {cardSideView === 'both' && (
                <span className="text-xs font-black tracking-widest text-slate-800 uppercase print:hidden">
                  BACK
                </span>
              )}
              <OfficialTeacherIdCardBack fbQrUrl={fbQrDataUrl} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
