import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, AlertTriangle, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  attemptAutoHeal,
  forceCleanReload,
  isCacheOrChunkError,
  reportErrorToAgent,
} from '../utils/selfHealingAgent';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isAutoHealing: boolean;
  isCacheIssue: boolean;
  reportSent: boolean;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isAutoHealing: false,
    isCacheIssue: false,
    reportSent: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    const cacheIssue = isCacheOrChunkError(error);
    return {
      hasError: true,
      errorMessage: error?.message || 'অপ্রত্যাশিত কারিগরি ত্রুটি ঘটেছে।',
      isCacheIssue: cacheIssue,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const cacheIssue = isCacheOrChunkError(error);

    if (cacheIssue) {
      this.setState({ isAutoHealing: true });
      void attemptAutoHeal('react-error-boundary:chunk').then((reloaded) => {
        if (!reloaded) {
          this.setState({ isAutoHealing: false, reportSent: true });
          void reportErrorToAgent({
            type: 'react_boundary',
            message: `${error.name}: ${error.message}`,
            stack: error.stack,
            componentStack: errorInfo.componentStack || undefined,
            isCacheOrChunkError: true,
            autoHealAttempted: true,
            autoHealSucceeded: false,
          });
        }
      });
      return;
    }

    this.setState({ reportSent: true });
    void reportErrorToAgent({
      type: 'react_boundary',
      message: `${error.name}: ${error.message}`,
      stack: error.stack,
      componentStack: errorInfo.componentStack || undefined,
      isCacheOrChunkError: false,
      autoHealAttempted: false,
    });
  }

  private handleHardReset = (): void => {
    this.setState({ isAutoHealing: true });
    void forceCleanReload();
  };

  private handleSoftRetry = (): void => {
    this.setState({
      hasError: false,
      errorMessage: '',
      isAutoHealing: false,
      isCacheIssue: false,
    });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.state.isAutoHealing) {
      return (
        <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-emerald-100 p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <RefreshCw className="w-7 h-7 text-emerald-700 animate-spin" />
            </div>
            <h1 className="text-xl font-black text-slate-900">
              সিস্টেম স্বয়ংক্রিয়ভাবে ঠিক করা হচ্ছে...
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              পুরোনো ক্যাশ ক্লিয়ার করে আনন্দ পাঠশালার সর্বশেষ ভার্সন লোড করা হচ্ছে। অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন।
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFFDF9] to-emerald-50/40 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl shadow-xl border border-amber-200/80 p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-amber-700" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                পেজটি লোড করতে সাময়িক সমস্যা হয়েছে
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {this.state.isCacheIssue
                  ? 'নতুন আপডেটের কারণে পুরোনো ব্রাউজার ক্যাশ আটকে থাকতে পারে। নিচের বাটনে ক্লিক করলে ক্যাশ ক্লিয়ার হয়ে পেজটি আবার চালু হবে।'
                  : 'একটি অপ্রত্যাশিত কারিগরি ত্রুটি পাওয়া গেছে। নিচের বাটন দিয়ে ক্যাশ ক্লিয়ার করে রিলোড করুন।'}
              </p>
            </div>
          </div>

          {this.state.reportSent && (
            <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold px-3.5 py-2.5 rounded-2xl">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                অটো-মনিটরিং এজেন্ট সমস্যাটি শনাক্ত করে অ্যাডমিনকে নোটিফাই করেছে।
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleHardReset}
              className="flex-1 px-4 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold rounded-2xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>ক্যাশ ক্লিয়ার করে রিলোড করুন</span>
            </button>
            <button
              type="button"
              onClick={this.handleSoftRetry}
              className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>আবার চেষ্টা</span>
            </button>
          </div>

          <details className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <summary className="cursor-pointer font-semibold text-slate-600">
              কারিগরি বিবরণ (অ্যাডমিনের জন্য)
            </summary>
            <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[11px] text-rose-700">
              {this.state.errorMessage}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
