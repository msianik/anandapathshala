import React, { useState, useMemo } from 'react';
import { Student, UserRole } from '../types/school';
import { getSchoolClassNameBn, toBengaliNumber } from '../utils/schoolLogic';
import { getStoredStaffMembers } from '../utils/staffManagementLogic';
import {
  CalendarOff,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Users,
  Briefcase,
  Check,
  X,
} from 'lucide-react';

export interface LeaveRequestItem {
  id: string;
  applicantType: 'student' | 'staff';
  applicantId: string;
  applicantNameBn: string;
  subtitleBn: string; // Class/Roll or Designation
  leaveCategoryBn: string;
  fromDate: string;
  toDate: string;
  reasonBn: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

const LEAVE_STORAGE_KEY = 'ananda_leave_requests_v1';

const LEAVE_CATEGORIES = [
  'অসুস্থতাজনিত ছুটি (Sick Leave)',
  'পারিবারিক ও জরুরি কাজ (Casual Leave)',
  'ভ্রমণ / বিশেষ ছুটি (Special Leave)',
];

interface LeaveManagementPanelProps {
  students: Student[];
  currentRole: UserRole;
}

export const LeaveManagementPanel: React.FC<LeaveManagementPanelProps> = ({
  students,
  currentRole,
}) => {
  const canApprove =
    currentRole === 'super_admin' ||
    currentRole === 'admin' ||
    currentRole === 'principal' ||
    currentRole === 'director' ||
    currentRole === 'teacher';

  const staffList = useMemo(() => getStoredStaffMembers(), []);

  const [requests, setRequests] = useState<LeaveRequestItem[]>(() => {
    try {
      const raw = localStorage.getItem(LEAVE_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    const today = new Date().toISOString().slice(0, 10);
    return [
      {
        id: 'lv-demo-1',
        applicantType: 'student',
        applicantId: students[0]?.id || 'std-1',
        applicantNameBn: students[0]?.nameBn || 'আরিফ আহমেদ',
        subtitleBn: students[0]
          ? `${getSchoolClassNameBn(students[0].className)} · রোল ${toBengaliNumber(students[0].rollNo)}`
          : 'প্লে · রোল ১',
        leaveCategoryBn: LEAVE_CATEGORIES[0],
        fromDate: today,
        toDate: today,
        reasonBn: 'হালকা জ্বর ও ঠান্ডা লাগার কারণে ১ দিনের ছুটি প্রয়োজন।',
        status: 'pending',
        createdAt: today,
      },
    ];
  });

  const [filterType, setFilterType] = useState<'all' | 'student' | 'staff'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // New application form
  const [applicantType, setApplicantType] = useState<'student' | 'staff'>('student');
  const [applicantId, setApplicantId] = useState<string>(students[0]?.id || '');
  const [leaveCategory, setLeaveCategory] = useState<string>(LEAVE_CATEGORIES[0]);
  const [fromDate, setFromDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [reasonBn, setReasonBn] = useState<string>('');

  const saveRequests = (next: LeaveRequestItem[]) => {
    setRequests(next);
    localStorage.setItem(LEAVE_STORAGE_KEY, JSON.stringify(next));
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonBn.trim()) return;

    let nameBn = '';
    let subtitleBn = '';
    if (applicantType === 'student') {
      const std = students.find((s) => s.id === applicantId) || students[0];
      if (!std) return;
      nameBn = std.nameBn;
      subtitleBn = `${getSchoolClassNameBn(std.className)} · রোল ${toBengaliNumber(std.rollNo)}`;
    } else {
      const st = staffList.find((s) => s.id === applicantId) || staffList[0];
      if (!st) return;
      nameBn = st.nameBn;
      subtitleBn = st.designationBn;
    }

    const newItem: LeaveRequestItem = {
      id: `lv-${Date.now()}`,
      applicantType,
      applicantId,
      applicantNameBn: nameBn,
      subtitleBn,
      leaveCategoryBn: leaveCategory,
      fromDate,
      toDate,
      reasonBn: reasonBn.trim(),
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    saveRequests([newItem, ...requests]);
    setReasonBn('');
  };

  const handleUpdateStatus = (id: string, status: 'approved' | 'rejected') => {
    saveRequests(requests.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const stats = useMemo(() => {
    const pending = requests.filter((r) => r.status === 'pending').length;
    const approved = requests.filter((r) => r.status === 'approved').length;
    const onLeaveToday = requests.filter(
      (r) => r.status === 'approved' && r.fromDate <= todayStr && r.toDate >= todayStr
    ).length;
    return { total: requests.length, pending, approved, onLeaveToday };
  }, [requests, todayStr]);

  const filteredRequests = requests.filter((r) => {
    const matchType = filterType === 'all' || r.applicantType === filterType;
    const matchStatus = filterStatus === 'all' || r.status === filterStatus;
    return matchType && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs font-bold text-slate-500">মোট ছুটির আবেদন</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{toBengaliNumber(stats.total)}</p>
        </div>
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 shadow-2xs">
          <span className="text-xs font-bold text-amber-800">অপেক্ষমাণ (Pending)</span>
          <p className="text-2xl font-black text-amber-900 mt-1">{toBengaliNumber(stats.pending)}</p>
        </div>
        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 shadow-2xs">
          <span className="text-xs font-bold text-emerald-800">অনুমোদিত ছুটি</span>
          <p className="text-2xl font-black text-emerald-900 mt-1">{toBengaliNumber(stats.approved)}</p>
        </div>
        <div className="bg-indigo-50/70 rounded-2xl border border-indigo-200 p-4 shadow-2xs">
          <span className="text-xs font-bold text-indigo-800">আজ ছুটিতে আছেন (On Leave)</span>
          <p className="text-2xl font-black text-indigo-900 mt-1">{toBengaliNumber(stats.onLeaveToday)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* New Leave Application Form */}
        <form
          onSubmit={handleSubmitLeave}
          className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 h-fit shadow-2xs"
        >
          <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" /> নতুন ছুটির আবেদন
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setApplicantType('student');
                setApplicantId(students[0]?.id || '');
              }}
              className={`py-2 rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
                applicantType === 'student'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> শিক্ষার্থী
            </button>
            <button
              type="button"
              onClick={() => {
                setApplicantType('staff');
                setApplicantId(staffList[0]?.id || '');
              }}
              className={`py-2 rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
                applicantType === 'staff'
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" /> শিক্ষক / স্টাফ
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {applicantType === 'student' ? 'শিক্ষার্থী নির্বাচন' : 'শিক্ষক / স্টাফ নির্বাচন'}
            </label>
            <select
              value={applicantId}
              onChange={(e) => setApplicantId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
            >
              {applicantType === 'student'
                ? students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameBn} ({getSchoolClassNameBn(s.className)} - রোল {toBengaliNumber(s.rollNo)})
                    </option>
                  ))
                : staffList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nameBn} ({st.designationBn})
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">ছুটির ধরন</label>
            <select
              value={leaveCategory}
              onChange={(e) => setLeaveCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
            >
              {LEAVE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">শুরুর তারিখ</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">শেষ তারিখ</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">ছুটির কারণ *</label>
            <textarea
              rows={3}
              required
              placeholder="সংক্ষেপে কারণ লিখুন..."
              value={reasonBn}
              onChange={(e) => setReasonBn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
          >
            আবেদন জমা দিন
          </button>
        </form>

        {/* Leave Requests List */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
              <CalendarOff className="w-4 h-4 text-amber-600" /> ছুটির আবেদন ও অনুমোদন তালিকা
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as 'all' | 'student' | 'staff')}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50"
              >
                <option value="all">সকল আবেদন</option>
                <option value="student">শুধু শিক্ষার্থী</option>
                <option value="staff">শুধু শিক্ষক/স্টাফ</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as 'all' | 'pending' | 'approved' | 'rejected')
                }
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50"
              >
                <option value="all">সব স্ট্যাটাস</option>
                <option value="pending">অপেক্ষমাণ</option>
                <option value="approved">অনুমোদিত</option>
                <option value="rejected">বাতিল</option>
              </select>
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs font-bold">
              কোনো ছুটির আবেদন পাওয়া যায়নি।
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                          req.applicantType === 'student'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {req.applicantType === 'student' ? 'শিক্ষার্থী' : 'স্টাফ'}
                      </span>
                      <h4 className="font-black text-slate-900 text-sm">{req.applicantNameBn}</h4>
                      <span className="text-[11px] text-slate-500 font-semibold">
                        ({req.subtitleBn})
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-700">{req.leaveCategoryBn}</p>
                    <p className="text-xs text-slate-600">{req.reasonBn}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      তারিখ: {req.fromDate} থেকে {req.toDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {req.status === 'pending' && canApprove ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(req.id, 'approved')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> অনুমোদন
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(req.id, 'rejected')}
                          className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> বাতিল
                        </button>
                      </>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1 ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status === 'approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {req.status === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                        {req.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                        {req.status === 'approved'
                          ? 'অনুমোদিত (On Leave)'
                          : req.status === 'rejected'
                          ? 'বাতিল'
                          : 'অপেক্ষমাণ'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
