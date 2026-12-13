import React, { useState, useEffect } from 'react';
import { Sparkles, X, ExternalLink, Maximize2, Minimize2, Bot } from 'lucide-react';
import { PortalAccount, UserRole } from '../types/school';

const ANANDA_AI_BONDHU_URL = 'https://sincere-driveway-reword.ngrok-free.dev/ananda-kids';

interface ParentAiBondhuProps {
  currentRole: UserRole;
  loggedInAccount: PortalAccount | null;
}

export const ParentAiBondhu: React.FC<ParentAiBondhuProps> = ({
  currentRole,
  loggedInAccount,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Strictly visible ONLY when Parent / Student is logged in
  if (currentRole !== 'parent' || !loggedInAccount) {
    return null;
  }

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-3 sm:right-5 z-40 flex flex-col items-end gap-2 pointer-events-none">
      {/* Floating Ananda AI Bondhu Window */}
      {isOpen && (
        <div
          className={`pointer-events-auto bg-white rounded-2xl shadow-2xl border border-fuchsia-200/80 overflow-hidden flex flex-col transition-all duration-200 ${
            isExpanded
              ? 'w-[calc(100vw-1.5rem)] sm:w-[680px] h-[76vh] max-h-[760px]'
              : 'w-[calc(100vw-1.5rem)] sm:w-[390px] h-[66vh] max-h-[580px]'
          }`}
        >
          {/* Compact Top Bar */}
          <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-amber-500 text-white px-3 py-2 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5 text-amber-100" />
              </span>
              <div className="leading-none truncate">
                <span className="text-xs font-black tracking-tight">আনন্দ AI বন্ধু</span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <a
                href={ANANDA_AI_BONDHU_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="নতুন ট্যাবে খুলুন"
                className="p-1.5 rounded-lg hover:bg-white/20 text-white transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'ছোট করুন' : 'বড় করুন'}
                className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/20 text-white transition cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="বন্ধ করুন"
                className="p-1.5 rounded-lg hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Embedded Ananda Kids AI Bondhu App */}
          <iframe
            src={ANANDA_AI_BONDHU_URL}
            title="আনন্দ AI বন্ধু"
            allow="microphone; camera; autoplay; clipboard-read; clipboard-write"
            className="w-full flex-1 border-0 bg-slate-50"
          />
        </div>
      )}

      {/* Minimal Floating Pill: "আনন্দ / AI বন্ধু" */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="আনন্দ AI বন্ধু খুলুন"
        className="pointer-events-auto flex items-center gap-1.5 p-1 pr-3 pl-1.5 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-600 to-amber-500 hover:from-violet-700 hover:via-fuchsia-700 hover:to-amber-600 text-white shadow-lg shadow-fuchsia-900/25 border border-white/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
      >
        <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/20 backdrop-blur-xs shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-100 animate-pulse" />
          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-lime-300 border border-fuchsia-700" />
        </span>
        <div className="text-left leading-none">
          <div className="text-[11px] font-black tracking-tight">আনন্দ</div>
          <div className="text-[9px] text-amber-100 font-semibold mt-0.5">AI বন্ধু</div>
        </div>
      </button>
    </div>
  );
};
