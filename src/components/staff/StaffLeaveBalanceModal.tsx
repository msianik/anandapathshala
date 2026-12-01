import React from 'react';
import { TeacherMember } from '../../types/school';
import { getTeacherLeaveBalance } from '../../utils/staffManagementLogic';

interface StaffLeaveBalanceModalProps {
  balanceTeacher: TeacherMember | null;
  onClose: () => void;
}

export const StaffLeaveBalanceModal: React.FC<StaffLeaveBalanceModalProps> = ({
  balanceTeacher,
  onClose,
}) => {
  if (!balanceTeacher) return null;

  const b = getTeacherLeaveBalance(balanceTeacher.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center font-bold text-emerald-800">
              {balanceTeacher.nameBn.charAt(0)}
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-base">{balanceTeacher.nameBn}</h4>
              <p className="text-xs text-slate-400">{balanceTeacher.designationBn}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
          বাৎসরিক ছুটির কোটা ও হিসাব (২০২৬)
        </h5>

        <div className="space-y-3 text-sm">
          <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 flex items-center justify-between">
            <div>
              <span className="font-bold text-emerald-900 block text-xs">নৈমিত্তিক ছুটি (CL)</span>
              <span className="text-[11px] text-emerald-600">
                মোট কোটা: {b.totalCasualAllowed} দিন
              </span>
            </div>
            <div className="text-right">
              <span className="text-sm font-black text-emerald-800">
                গৃহীত: {b.casualTaken} দিন
              </span>
              <span className="text-[11px] text-emerald-600 block">
                অবশিষ্ট: {b.totalCasualAllowed - b.casualTaken} দিন
              </span>
            </div>
          </div>

          <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100 flex items-center justify-between">
            <div>
              <span className="font-bold text-blue-900 block text-xs">মেডিকেল ছুটি (SL)</span>
              <span className="text-[11px] text-blue-600">
                মোট কোটা: {b.totalSickAllowed} দিন
              </span>
            </div>
            <div className="text-right">
              <span className="text-sm font-black text-blue-800">
                গৃহীত: {b.sickTaken} দিন
              </span>
              <span className="text-[11px] text-blue-600 block">
                অবশিষ্ট: {b.totalSickAllowed - b.sickTaken} দিন
              </span>
            </div>
          </div>

          <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-100 flex items-center justify-between">
            <div>
              <span className="font-bold text-amber-900 block text-xs">জরুরি ছুটি (EL)</span>
              <span className="text-[11px] text-amber-600">
                মোট কোটা: {b.totalEmergencyAllowed} দিন
              </span>
            </div>
            <div className="text-right">
              <span className="text-sm font-black text-amber-800">
                গৃহীত: {b.emergencyTaken} দিন
              </span>
              <span className="text-[11px] text-amber-600 block">
                অবশিষ্ট: {b.totalEmergencyAllowed - b.emergencyTaken} দিন
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer"
        >
          বন্ধ করুন
        </button>
      </div>
    </div>
  );
};
