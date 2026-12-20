import React, { useState, useEffect, useMemo } from 'react';
import { PortalAccount, Student } from '../types/school';
import {
  DEFAULT_PORTAL_PASSWORD,
  getPortalRoleLabelBn,
  getSchoolClassNameBn,
  resetPortalAccountCredentials,
  toBengaliNumber,
} from '../utils/schoolLogic';
import {
  User,
  X,
  KeyRound,
  ShieldCheck,
  Phone,
  Mail,
  AtSign,
  GraduationCap,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Lock,
  Copy,
  Check,
  MapPin,
  Droplets,
  Hash,
} from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: PortalAccount | null;
  students?: Student[];
  logoUrl?: string;
  onAccountUpdated?: (updated: PortalAccount) => void;
  onLogout?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  account,
  students = [],
  logoUrl = '/assets/fb/logo.jpg',
  onAccountUpdated,
  onLogout,
}) => {
  const [activeView, setActiveView] = useState<'profile' | 'password'>('profile');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveView('profile');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, account?.id]);

  const linkedStudent = useMemo(() => {
    if (!account) return null;
    if (account.studentId) {
      return students.find((s) => s.id === account.studentId) || null;
    }
    if (account.role === 'parent') {
      return (
        students.find(
          (s) =>
            s.username?.toLowerCase() === account.username.toLowerCase() ||
            s.nameBn === account.nameBn
        ) || null
      );
    }
    return null;
  }, [account, students]);

  if (!isOpen || !account) return null;

  const isSuper = account.role === 'super_admin';
  const headerGradient =
    account.role === 'super_admin'
      ? 'from-amber-700 via-emerald-900 to-slate-950'
      : account.role === 'admin'
      ? 'from-blue-900 via-indigo-900 to-slate-900'
      : account.role === 'director'
      ? 'from-teal-900 via-emerald-800 to-amber-800'
      : account.role === 'principal'
      ? 'from-emerald-800 via-teal-800 to-slate-900'
      : account.role === 'teacher'
      ? 'from-indigo-900 via-violet-800 to-teal-800'
      : account.role === 'parent'
      ? 'from-amber-700 via-rose-800 to-emerald-900'
      : 'from-slate-800 via-emerald-800 to-slate-900';

  const handleCopy = (value: string, field: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1800);
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const expectedCurrent = (account.passwordHint || DEFAULT_PORTAL_PASSWORD).trim();
    const enteredCurrent = currentPassword.trim();
    const cleanNew = newPassword.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!enteredCurrent) {
      setErrorMsg('অনুগ্রহ করে আপনার বর্তমান পাসওয়ার্ড লিখুন।');
      return;
    }
    if (enteredCurrent !== expectedCurrent) {
      setErrorMsg('বর্তমান পাসওয়ার্ডটি সঠিক নয়। অনুগ্রহ করে সঠিক পাসওয়ার্ড দিন।');
      return;
    }
    if (cleanNew.length < 4) {
      setErrorMsg('নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
      return;
    }
    if (cleanNew === enteredCurrent) {
      setErrorMsg('নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ডের চেয়ে ভিন্ন হতে হবে।');
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setErrorMsg('নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।');
      return;
    }

    const updated = resetPortalAccountCredentials(account.id, cleanNew);
    if (!updated) {
      setErrorMsg('পাসওয়ার্ড আপডেট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      return;
    }

    onAccountUpdated?.(updated);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSuccessMsg('✅ আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! পরবর্তী লগইনে নতুন পাসওয়ার্ড ব্যবহার করুন।');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ব্যবহারকারীর প্রোফাইল"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-auto animate-in fade-in zoom-in-95"
      >
        {/* Top Profile Banner */}
        <div className={`bg-gradient-to-r ${headerGradient} text-white p-5 relative`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="w-16 h-16 rounded-2xl bg-white p-0.5 shadow-lg shrink-0 ring-2 ring-amber-300/80 overflow-hidden">
              <img
                src={account.avatarUrl || linkedStudent?.photoUrl || logoUrl}
                alt={account.nameBn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-[14px] bg-slate-100"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                  {isSuper ? '👑 সুপার অ্যাডমিন' : getPortalRoleLabelBn(account.role)}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white truncate mt-1 leading-tight">
                {account.nameBn}
              </h2>
              {account.nameEn && (
                <p className="text-[11px] text-amber-100/90 font-medium truncate">
                  {account.nameEn}
                </p>
              )}
              <p className="text-[11px] text-white/80 truncate mt-0.5">
                {account.roleTitleBn === 'student' ? 'শিক্ষার্থী / অভিভাবক' : account.roleTitleBn}
              </p>
            </div>
          </div>

          {/* Tabs inside Modal Header */}
          <div className="grid grid-cols-2 gap-1.5 mt-4 bg-black/25 p-1 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => {
                setActiveView('profile');
                setErrorMsg(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeView === 'profile'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-white/85 hover:bg-white/10'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>আমার প্রোফাইল</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('password');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeView === 'password'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-white/85 hover:bg-white/10'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>পাসওয়ার্ড পরিবর্তন</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 max-h-[68vh] overflow-y-auto space-y-4">
          {activeView === 'profile' ? (
            <>
              {/* Account Credentials & Contact Card */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
                <div className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>অ্যাকাউন্ট ও যোগাযোগের তথ্য</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <AtSign className="w-3 h-3 text-indigo-500" />
                        <span>ইউজার আইডি</span>
                      </div>
                      <div className="text-xs font-mono font-black text-slate-900 truncate mt-0.5">
                        {account.username}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(account.username, 'username')}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                      title="ইউজার আইডি কপি করুন"
                    >
                      {copiedField === 'username' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                    <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <span>মোবাইল নম্বর</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-slate-900 truncate mt-0.5">
                      {account.phone || 'নির্ধারিত নয়'}
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 sm:col-span-2">
                    <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-rose-500" />
                      <span>ইমেইল এড্রেস</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-800 truncate mt-0.5">
                      {account.email || 'নির্ধারিত নয়'}
                    </div>
                  </div>

                  {account.assignedClass && (
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 sm:col-span-2">
                      <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <GraduationCap className="w-3 h-3 text-amber-600" />
                        <span>নির্ধারিত শ্রেণি</span>
                      </div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {getSchoolClassNameBn(account.assignedClass as any)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Extra Student Profile Info if Parent/Student */}
              {linkedStudent && (
                <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-3.5 space-y-2.5">
                  <div className="text-[11px] font-black text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-amber-700" />
                    <span>শিক্ষার্থীর প্রোফাইল তথ্য</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white p-2 rounded-xl border border-amber-100">
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Hash className="w-3 h-3 text-amber-600" /> আইডি নম্বর
                      </span>
                      <p className="font-black text-slate-900 mt-0.5">
                        {toBengaliNumber(linkedStudent.rollNo || '০১')}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-amber-100">
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-rose-500" /> রক্তের গ্রুপ
                      </span>
                      <p className="font-black text-slate-900 mt-0.5">
                        {linkedStudent.bloodGroup || 'তথ্য নেই'}
                      </p>
                    </div>
                    {linkedStudent.fatherNameBn && (
                      <div className="bg-white p-2 rounded-xl border border-amber-100">
                        <span className="text-[10px] text-slate-400 font-bold block">পিতার নাম</span>
                        <p className="font-bold text-slate-800 truncate mt-0.5">
                          {linkedStudent.fatherNameBn}
                        </p>
                      </div>
                    )}
                    {linkedStudent.motherNameBn && (
                      <div className="bg-white p-2 rounded-xl border border-amber-100">
                        <span className="text-[10px] text-slate-400 font-bold block">মাতার নাম</span>
                        <p className="font-bold text-slate-800 truncate mt-0.5">
                          {linkedStudent.motherNameBn}
                        </p>
                      </div>
                    )}
                    {linkedStudent.addressBn && (
                      <div className="bg-white p-2 rounded-xl border border-amber-100 col-span-2">
                        <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-600" /> ঠিকানা
                        </span>
                        <p className="font-semibold text-slate-700 mt-0.5">
                          {linkedStudent.addressBn}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Quick CTA to Change Password */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('password');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-black transition cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>পাসওয়ার্ড পরিবর্তন করুন</span>
                </button>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>লগআউট</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            /* Change Password View */
            <form onSubmit={handlePasswordChangeSubmit} className="space-y-3.5">
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 font-semibold flex items-start gap-2">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  আপনার অ্যাকাউন্টের নিরাপত্তার জন্য বর্তমান পাসওয়ার্ড যাচাই করে নতুন পাসওয়ার্ড সেট করুন। পরিবর্তন সাথে সাথে কার্যকর হবে।
                </span>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Current Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  বর্তমান পাসওয়ার্ড *
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="আপনার বর্তমান পাসওয়ার্ড লিখুন"
                    className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                    title={showCurrent ? 'লুকান' : 'দেখুন'}
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  নতুন পাসওয়ার্ড *
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="কমপক্ষে ৪ অক্ষরের নতুন পাসওয়ার্ড"
                    className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                    title={showNew ? 'লুকান' : 'দেখুন'}
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  নতুন পাসওয়ার্ড নিশ্চিত করুন *
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="নতুন পাসওয়ার্ড আবার লিখুন"
                    className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                    title={showConfirm ? 'লুকান' : 'দেখুন'}
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveView('profile')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  ফিরে যান
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black transition cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>পাসওয়ার্ড আপডেট করুন</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
