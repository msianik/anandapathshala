import React, { useState, useEffect } from 'react';
import { PortalAccount } from '../types/school';
import {
  detectAccountFromIdentifier,
} from '../utils/schoolLogic';
import {
  auth,
  portalGoogleSignIn,
  firebaseCustomTokenSignIn,
  firebaseEmailSignIn,
  firebaseSendPasswordReset,
} from '../lib/firebase';
import {
  getStoredBiometricCredential,
  registerBiometricCredential,
  verifyBiometricAuth,
  isBiometricAlreadyRegistered,
  StoredBiometricCredential,
} from '../utils/biometricAuthStorage';
import {
  Lock,
  User,
  Sparkles,
  X,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  Mail,
  Phone,
  Eye,
  EyeOff,
  RotateCcw,
  ArrowLeft,
  Send,
  AlertCircle,
  Loader2,
  Fingerprint,
} from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (account: PortalAccount) => void;
  logoUrl?: string;
  isStandalonePage?: boolean;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  logoUrl = '/assets/fb/logo.jpg',
  isStandalonePage = false,
}) => {
  // Input fields (clean, empty by default)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorBn, setErrorBn] = useState<string | null>(null);
  const [resetNoticeBn, setResetNoticeBn] = useState<string | null>(null);

  // Smooth animation states: 'idle' | 'authenticating' | 'success'
  const [loginState, setLoginState] = useState<'idle' | 'authenticating' | 'success'>('idle');
  const [authenticatedAccount, setAuthenticatedAccount] = useState<PortalAccount | null>(null);

  // Forgot Password Flow State (Secure Server/Firebase Email Reset Only — No Client-Side OTP)
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<'verify' | 'sent'>('verify');
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotErrorBn, setForgotErrorBn] = useState<string | null>(null);
  const [isGoogleAuthenticating, setIsGoogleAuthenticating] = useState(false);

  // Biometric / Fingerprint Authentication State (default OFF if already registered to avoid repeated prompts)
  const [storedBiometricCred, setStoredBiometricCred] = useState<StoredBiometricCredential | null>(() =>
    getStoredBiometricCredential()
  );
  const [isBiometricAuthenticating, setIsBiometricAuthenticating] = useState(false);
  const [enableBiometricOnLogin, setEnableBiometricOnLogin] = useState<boolean>(
    () => !getStoredBiometricCredential()
  );

  // Reset state & Load Biometric Credential when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setIdentifier('');
      setPassword('');
      setErrorBn(null);
      setLoginState('idle');
      setAuthenticatedAccount(null);
      setIsForgotMode(false);
      setForgotStep('verify');
      setForgotErrorBn(null);
      setIsBiometricAuthenticating(false);
      setIsGoogleAuthenticating(false);
    } else {
      const cred = getStoredBiometricCredential();
      setStoredBiometricCred(cred);
      setEnableBiometricOnLogin(!cred);
    }
  }, [isOpen]);

  // Reset any stuck authenticating/biometric overlay when mobile PWA resumes from background
  useEffect(() => {
    if (!isOpen) return;
    const handleResumeReset = () => {
      if (document.visibilityState === 'visible') {
        setIsBiometricAuthenticating(false);
        setLoginState((prev) => (prev === 'authenticating' ? 'idle' : prev));
      }
    };
    document.addEventListener('visibilitychange', handleResumeReset);
    window.addEventListener('pageshow', handleResumeReset);
    return () => {
      document.removeEventListener('visibilitychange', handleResumeReset);
      window.removeEventListener('pageshow', handleResumeReset);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Direct Biometric Login Handler (Requires an active verified Firebase Auth session)
  const handleBiometricLogin = async () => {
    setErrorBn(null);
    setIsBiometricAuthenticating(true);

    try {
      if (!auth.currentUser) {
        setErrorBn('নিরাপত্তার স্বার্থে প্রথমে পাসওয়ার্ড অথবা Google দিয়ে একবার লগইন করুন।');
        setIsBiometricAuthenticating(false);
        return;
      }

      const cred = await verifyBiometricAuth();
      if (!cred) {
        setErrorBn('বায়োমেট্রিক তথ্য যাচাই করা যায়নি। অনুগ্রহ করে ইউজার আইডি ও পাসওয়ার্ড দিয়ে লগইন করুন।');
        setIsBiometricAuthenticating(false);
        return;
      }

      const account = detectAccountFromIdentifier(cred.accountId);
      if (!account) {
        setErrorBn('সংরক্ষিত বায়োমেট্রিক অ্যাকাউন্টের জন্য কোনো সক্রিয় অ্যাকাউন্ট পাওয়া যায়নি।');
        setIsBiometricAuthenticating(false);
        return;
      }

      if (account.isAccessDisabled) {
        setErrorBn('🚫 আপনার অ্যাকাউন্টটির অ্যাক্সেস বর্তমানে ব্লকড রয়েছে।');
        setIsBiometricAuthenticating(false);
        return;
      }

      setAuthenticatedAccount(account);
      setLoginState('success');
      setTimeout(() => {
        onLoginSuccess(account);
        setLoginState('idle');
        setIsBiometricAuthenticating(false);
      }, 900);
    } catch (err) {
      console.error('Biometric login error:', err);
      setErrorBn('বায়োমেট্রিক অথেন্টিকেশন ব্যর্থ হয়েছে। পুনরায় চেষ্টা করুন।');
      setIsBiometricAuthenticating(false);
    }
  };

  const handleGooglePortalLogin = async () => {
    setErrorBn(null);
    setIsGoogleAuthenticating(true);
    setLoginState('authenticating');

    try {
      const { user, idToken } = await portalGoogleSignIn();
      const email = (user.email || '').toLowerCase();

      // Verify Google ID Token with backend & sync Firebase Custom Claims (role/isAdmin)
      let verifiedAccount: PortalAccount | null = null;
      try {
        const resp = await fetch('/api/auth-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'google', idToken }),
        });
        const data = await resp.json();
        if (resp.ok && data?.ok && data?.account) {
          // Refresh Firebase ID Token so newly-set Custom Claims are active immediately
          await user.getIdToken(true);
          verifiedAccount = data.account as PortalAccount;
        } else if (resp.status === 503 && data?.code === 'AUTH_BACKEND_NOT_CONFIGURED') {
          // Bootstrap fallback for verified Super Admin email before Admin SDK env is set
          if (user.emailVerified && email === 'msianik.bd@gmail.com') {
            verifiedAccount = detectAccountFromIdentifier(email) || {
              id: 'acc-super-admin',
              nameBn: 'এম এস আই অনিক',
              nameEn: 'MSI Anik',
              role: 'super_admin',
              roleTitleBn: 'সুপার অ্যাডমিন · সম্মানিত পরিচালক ও আইটি হেড',
              portalNameBn: 'সুপার অ্যাডমিন ও কেন্দ্রীয় নিয়ন্ত্রণ পোর্টাল',
              email,
              phone: '01914057511',
              username: 'anik',
              passwordHint: '',
            };
          } else {
            throw new Error(data?.errorBn || 'সার্ভারে Firebase Admin কনফিগার করা হয়নি।');
          }
        } else {
          throw new Error(data?.errorBn || 'এই Google অ্যাকাউন্টটি পোর্টালে অনুমোদিত নয়।');
        }
      } catch (apiErr) {
        if (user.emailVerified && email === 'msianik.bd@gmail.com') {
          verifiedAccount = detectAccountFromIdentifier(email) || {
            id: 'acc-super-admin',
            nameBn: 'এম এস আই অনিক',
            nameEn: 'MSI Anik',
            role: 'super_admin',
            roleTitleBn: 'সুপার অ্যাডমিন · সম্মানিত পরিচালক ও আইটি হেড',
            portalNameBn: 'সুপার অ্যাডমিন ও কেন্দ্রীয় নিয়ন্ত্রণ পোর্টাল',
            email,
            phone: '01914057511',
            username: 'anik',
            passwordHint: '',
          };
        } else {
          throw apiErr;
        }
      }

      if (!verifiedAccount) {
        throw new Error('অ্যাকাউন্ট যাচাই করা যায়নি।');
      }

      setAuthenticatedAccount(verifiedAccount);
      setLoginState('success');
      setTimeout(() => {
        onLoginSuccess(verifiedAccount!);
        setLoginState('idle');
        setIsGoogleAuthenticating(false);
      }, 900);
    } catch (err) {
      console.error('Google portal login error:', err);
      setLoginState('idle');
      setIsGoogleAuthenticating(false);
      setErrorBn(
        err instanceof Error && err.message
          ? err.message
          : 'Google দিয়ে লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBn(null);

    const cleanId = identifier.trim();
    const cleanPass = password.trim();

    if (!cleanId) {
      setErrorBn('অনুগ্রহ করে ইউজার নেম, ইমেইল অথবা মোবাইল নম্বর লিখুন।');
      return;
    }
    if (!cleanPass) {
      setErrorBn('অনুগ্রহ করে পাসওয়ার্ড প্রদান করুন।');
      return;
    }

    // Start verification animation
    setLoginState('authenticating');

    try {
      const resp = await fetch('/api/auth-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'credentials',
          identifier: cleanId,
          password: cleanPass,
        }),
      });

      const data = await resp.json().catch(() => ({}));

      let account: PortalAccount | null = null;

      if (resp.ok && data?.ok && data?.customToken && data?.account) {
        // Exchange server-minted Custom Token for a real Firebase Auth session (with Custom Claims)
        await firebaseCustomTokenSignIn(data.customToken);
        account = data.account as PortalAccount;
      } else if (
        (resp.status === 503 || resp.status === 404) &&
        cleanId.includes('@')
      ) {
        // Direct Firebase Email/Password Auth fallback when /api/auth-login is not configured
        const fbUser = await firebaseEmailSignIn(cleanId, cleanPass);
        account = detectAccountFromIdentifier(fbUser.email || cleanId) || {
          id: fbUser.uid,
          nameBn: fbUser.displayName || fbUser.email || cleanId,
          nameEn: fbUser.displayName || cleanId,
          role: (fbUser.email || '').toLowerCase() === 'msianik.bd@gmail.com' ? 'super_admin' : 'teacher',
          roleTitleBn: 'পোর্টাল ইউজার',
          portalNameBn: 'আনন্দ পাঠশালা পোর্টাল',
          email: fbUser.email || cleanId,
          phone: '',
          username: cleanId,
          passwordHint: '',
        };
      } else {
        setLoginState('idle');
        setErrorBn(data?.errorBn || 'ইউজার আইডি অথবা পাসওয়ার্ড সঠিক নয়।');
        return;
      }

      if (!account) {
        setLoginState('idle');
        setErrorBn('অ্যাকাউন্ট যাচাই করা যায়নি।');
        return;
      }

      if (account.isAccessDisabled) {
        setLoginState('idle');
        setErrorBn('🚫 আপনার অ্যাকাউন্টটির অ্যাক্সেস বর্তমানে সুপার অ্যাডমিন কর্তৃক স্থগিত (Blocked) রয়েছে।');
        return;
      }

      // Register biometric credential ONLY ONCE (never nag again once saved/prompted)
      const accountId = account.username || account.phone || String(account.id);
      if (enableBiometricOnLogin && !isBiometricAlreadyRegistered(accountId)) {
        const roleLabel =
          account.role === 'super_admin'
            ? 'সুপার অ্যাডমিন'
            : account.role === 'principal'
            ? 'প্রধান শিক্ষক / পরিচালক'
            : account.role === 'teacher'
            ? 'শিক্ষক'
            : 'অভিভাবক';
        void registerBiometricCredential(accountId, account.nameBn || account.username, roleLabel);
      }

      // Success animation phase
      setAuthenticatedAccount(account);
      setLoginState('success');

      // Smooth transition into dashboard
      setTimeout(() => {
        onLoginSuccess(account!);
        setLoginState('idle');
      }, 900);
    } catch (err) {
      console.error('Login error:', err);
      setLoginState('idle');
      setErrorBn('লগইন যাচাই করা যায়নি। অনুগ্রহ করে সঠিক ইমেইল/পাসওয়ার্ড দিন অথবা Google দিয়ে লগইন করুন।');
    }
  };

  const openForgotPasswordFlow = () => {
    setIsForgotMode(true);
    setForgotStep('verify');
    setForgotErrorBn(null);
    setResetNoticeBn(null);
    setRecoveryIdentifier(identifier.trim().includes('@') ? identifier.trim() : '');
  };

  const closeForgotPasswordFlow = () => {
    setIsForgotMode(false);
    setForgotStep('verify');
    setForgotErrorBn(null);
  };

  const handleSendPasswordResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = recoveryIdentifier.trim();
    if (!email || !email.includes('@')) {
      setForgotErrorBn('অনুগ্রহ করে আপনার নিবন্ধিত ইমেইল এড্রেস লিখুন। মোবাইল-ভিত্তিক অ্যাকাউন্টের পাসওয়ার্ড রিসেটের জন্য স্কুল অফিসে যোগাযোগ করুন।');
      return;
    }

    setForgotSubmitting(true);
    setForgotErrorBn(null);
    try {
      await firebaseSendPasswordReset(email);
      setForgotStep('sent');
    } catch (err) {
      console.error('Password reset error:', err);
      setForgotErrorBn('পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি। ইমেইলটি Firebase Auth-এ নিবন্ধিত আছে কিনা যাচাই করুন অথবা সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।');
    } finally {
      setForgotSubmitting(false);
    }
  };

  const modalContent = (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100 ${
        isStandalonePage ? 'my-auto shadow-emerald-950/20' : 'my-4'
      } flex flex-col animate-in fade-in zoom-in-95 duration-200`}
    >
      {/* Top Header Banner */}
      <div className="bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-950 text-white p-5 sm:p-6 relative shrink-0">
        {!isStandalonePage && loginState === 'idle' && (
          <button
            onClick={onClose}
            aria-label="লগইন উইন্ডো বন্ধ করুন"
            className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

          <div className="flex items-center gap-3.5 sm:gap-4">
            <img
              src={logoUrl}
              alt="আনন্দ পাঠশালা লোগো"
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-white p-1 border-2 border-amber-300 shadow-md shrink-0"
            />
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-amber-100 to-yellow-300 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(251,191,36,0.35)] font-['Ruhul_Amin',sans-serif] leading-tight">
                আনন্দ পাঠশালা
              </h2>
              <span className="inline-flex items-center gap-1 bg-white/15 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-200 mt-1.5 border border-amber-300/20 shadow-xs">
                <Sparkles className="w-3 h-3 text-amber-300" />
                স্মার্ট স্কুল পোর্টাল
              </span>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {resetNoticeBn && !isForgotMode && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-2 text-xs text-emerald-900 font-bold animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{resetNoticeBn}</span>
              </div>
              <button
                type="button"
                onClick={() => setResetNoticeBn(null)}
                className="text-[11px] text-emerald-700 hover:underline shrink-0 cursor-pointer"
              >
                বন্ধ
              </button>
            </div>
          )}

          {/* SUCCESS ANIMATION VIEW */}
          {loginState === 'success' && authenticatedAccount && (
            <div className="py-8 px-4 text-center space-y-4 animate-in zoom-in-95 fade-in duration-300">
              <div className="relative inline-block">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-emerald-100 border-4 border-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 animate-bounce">
                  {authenticatedAccount.avatarUrl ? (
                    <img
                      src={authenticatedAccount.avatarUrl}
                      alt={authenticatedAccount.nameBn}
                      className="w-full h-full rounded-2xl object-cover"
                    />
                  ) : (
                    <ShieldCheck className="w-10 h-10 text-emerald-600" />
                  )}
                </div>
                <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white p-1 rounded-full shadow-md">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-1">
                <span className="inline-block text-[11px] font-bold px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                  {authenticatedAccount.roleTitleBn}
                </span>
                <h3 className="text-lg font-black text-slate-900">
                  স্বাগতম, {authenticatedAccount.nameBn}!
                </h3>
                <p className="text-xs text-slate-500">
                  লগইন সফল হয়েছে। ড্যাশবোর্ডে প্রবেশ করানো হচ্ছে...
                </p>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-48 mx-auto h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full animate-pulse w-full" />
              </div>
            </div>
          )}

          {/* FORGOT PASSWORD FLOW */}
          {loginState !== 'success' && isForgotMode && (
            <div className="bg-amber-50/70 p-4 sm:p-5 rounded-2xl border border-amber-300 space-y-4">
              <div className="flex items-center justify-between border-b border-amber-200/80 pb-3 gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900">
                      পাসওয়ার্ড পুনরুদ্ধার
                    </h3>
                    <p className="text-[11px] text-slate-600">
                      নিবন্ধিত তথ্য যাচাই করে নতুন পাসওয়ার্ড দিন
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeForgotPasswordFlow}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>ফিরে যান</span>
                </button>
              </div>

              {forgotErrorBn && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{forgotErrorBn}</span>
                </div>
              )}

              {forgotStep === 'verify' && (
                <form onSubmit={handleSendPasswordResetEmail} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">
                      আপনার নিবন্ধিত ইমেইল এড্রেস লিখুন:
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-emerald-600 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        value={recoveryIdentifier}
                        onChange={(e) => {
                          setRecoveryIdentifier(e.target.value);
                          setForgotErrorBn(null);
                        }}
                        placeholder="যেমন: name@anandapathshala.edu.bd"
                        className="w-full pl-10 pr-3 py-2.5 text-base sm:text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-900"
                      />
                    </div>
                    <p className="text-[11px] text-slate-600 mt-2">
                      নিরাপত্তার স্বার্থে পাসওয়ার্ড রিসেট লিংক শুধুমাত্র আপনার ভেরিফাইড ইমেইলে পাঠানো হবে। মোবাইল-ভিত্তিক অ্যাকাউন্টের জন্য স্কুল অফিস/সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotSubmitting}
                    className="w-full py-2.5 text-xs font-black text-white bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70"
                  >
                    {forgotSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>পাঠানো হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>পাসওয়ার্ড রিসেট লিংক পাঠান</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {forgotStep === 'sent' && (
                <div className="p-4 rounded-2xl bg-white border border-emerald-400 space-y-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        রিসেট লিংক পাঠানো হয়েছে!
                      </h4>
                      <p className="text-xs text-slate-600">
                        আপনার ইমেইল ইনবক্স (এবং স্প্যাম ফোল্ডার) চেক করে নিরাপদে নতুন পাসওয়ার্ড সেট করুন।
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={closeForgotPasswordFlow}
                      className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer"
                    >
                      লগইন ফর্মে ফিরুন
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STANDARD CLEAN LOGIN FORM */}
          {loginState !== 'success' && !isForgotMode && (
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Biometric Quick Login Card if stored */}
              {storedBiometricCred && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50 border border-emerald-300 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Fingerprint className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-900">{storedBiometricCred.userName}</p>
                        <p className="text-[10.5px] text-emerald-800 font-semibold">{storedBiometricCred.userRole} • সেভ করা বায়োমেট্রিক</p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBiometricAuthenticating}
                    onClick={handleBiometricLogin}
                    className="w-full py-2.5 px-3 text-xs font-black text-white bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 active:scale-[0.99] rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                  >
                    {isBiometricAuthenticating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>বায়োমেট্রিক স্ক্যান হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Fingerprint className="w-4 h-4 text-emerald-200" />
                        <span>ফিঙ্গারপ্রিন্ট / ফেস-আনলক দিয়ে সরাসরি লগইন</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {errorBn && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="flex-1">{errorBn}</span>
                </div>
              )}

              {/* Username / Identifier Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-700" />
                  <span>ইউজার আইডি:</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="username"
                    autoComplete="username"
                    disabled={loginState === 'authenticating'}
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setErrorBn(null);
                    }}
                    placeholder="ইউজারনেম বা মোবাইল নম্বর"
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 font-medium text-slate-900 transition-all placeholder:text-slate-400 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>পাসওয়ার্ড:</span>
                  </label>
                  <button
                    type="button"
                    onClick={openForgotPasswordFlow}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    disabled={loginState === 'authenticating'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorBn(null);
                    }}
                    placeholder="আপনার পাসওয়ার্ড লিখুন"
                    className="w-full pl-3.5 pr-10 py-2.5 text-base sm:text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 font-mono font-bold text-slate-900 transition-all placeholder:text-slate-400 placeholder:font-sans placeholder:font-normal disabled:opacity-60"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    title={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Save Biometric Option Checkbox — shown ONLY if not already saved on this device */}
              {!storedBiometricCred && (
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="checkbox"
                    id="enableBiometric"
                    checked={enableBiometricOnLogin}
                    onChange={(e) => setEnableBiometricOnLogin(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                  />
                  <label htmlFor="enableBiometric" className="text-xs font-bold text-slate-700 cursor-pointer select-none flex items-center gap-1">
                    <Fingerprint className="w-3.5 h-3.5 text-emerald-700 inline" />
                    <span>পরবর্তী লগইনে ফিঙ্গারপ্রিন্ট / ফেস-আনলক সেভ রাখুন (একবারই জিজ্ঞাসা করবে)</span>
                  </label>
                </div>
              )}

              {/* Submit Button with Smooth Animation */}
              <button
                type="submit"
                disabled={loginState === 'authenticating'}
                className="w-full mt-2 py-3 px-4 text-xs font-black text-white bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 hover:from-emerald-800 hover:to-teal-900 active:scale-[0.99] rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-80"
              >
                {loginState === 'authenticating' && !isGoogleAuthenticating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>যাচাই করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <span>লগইন করুন</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Secure Firebase Google Sign-In for Admin / Staff */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[11px]">
                  <span className="bg-white px-2.5 text-slate-400 font-semibold">অথবা নিরাপদ Google লগইন</span>
                </div>
              </div>

              <button
                type="button"
                disabled={loginState === 'authenticating' || isGoogleAuthenticating}
                onClick={handleGooglePortalLogin}
                className="w-full py-2.5 px-4 text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-300 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {isGoogleAuthenticating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                    <span>Google যাচাই হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>Google দিয়ে লগইন করুন (অ্যাডমিন / শিক্ষক)</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );

  if (isStandalonePage) {
    return (
      <div
        className="min-h-[100dvh] w-full overflow-y-auto bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 flex flex-col items-center justify-center p-4 sm:p-6"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {modalContent}
        <div className="mt-4 text-center">
          <p className="text-emerald-400/80 text-xs font-semibold tracking-wide">
            আনন্দ পাঠশালা • স্মার্ট পোর্টাল
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="আনন্দ পাঠশালা স্মার্ট পোর্টাল লগইন"
      onClick={loginState !== 'idle' ? undefined : onClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
    >
      {modalContent}
    </div>
  );
};
