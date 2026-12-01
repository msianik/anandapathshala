import React, { useState } from 'react';
import { toBengaliNumber } from '../utils/schoolLogic';
import {
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  Users,
  Sparkles,
  FileText,
} from 'lucide-react';

export interface SmsLogItem {
  id: string;
  recipientLabel: string;
  recipientCount: number;
  messageText: string;
  sentAt: string;
  status: 'sent' | 'queued';
}

const SMS_LOGS_STORAGE_KEY = 'ananda_sms_logs_v1';

const SMS_TEMPLATES = [
  {
    id: 'tpl-absent',
    titleBn: 'অনুপস্থিতি সতর্কতা',
    text: 'আসসালামু আলাইকুম, আপনার সন্তান আজ আনন্দ পাঠশালায় অনুপস্থিত রয়েছে। কোনো জরুরি কারণ থাকলে শ্রেণি শিক্ষককে জানান।',
  },
  {
    id: 'tpl-fee',
    titleBn: 'মাসিক বেতন রিমাইন্ডার',
    text: 'সম্মানিত অভিভাবক, চলতি মাসের টিউশন ফি আগামী ১০ তারিখের মধ্যে পরিশোধ করার জন্য অনুরোধ করা হলো। - আনন্দ পাঠশালা',
  },
  {
    id: 'tpl-admission',
    titleBn: 'ভর্তি নিশ্চিতকরণ',
    text: 'অভিনন্দন! আনন্দ পাঠশালায় আপনার সন্তানের ভর্তি সফলভাবে সম্পন্ন হয়েছে। ক্লাস শুরু ও রুটিন জানতে পোর্টালে লগইন করুন।',
  },
  {
    id: 'tpl-birthday',
    titleBn: 'জন্মদিনের শুভেচ্ছা',
    text: 'শুভ জন্মদিন! আনন্দ পাঠশালা পরিবারের পক্ষ থেকে আপনার সোনামণির জন্য রইল অনেক দোয়া ও ভালোবাসা।',
  },
  {
    id: 'tpl-holiday',
    titleBn: 'ছুটির নোটিশ',
    text: 'আগামীকাল সরকারি ছুটির কারণে আনন্দ পাঠশালার সকল শ্রেণি কার্যক্রম বন্ধ থাকবে। পরবর্তী দিন যথানিয়মে ক্লাস চলবে।',
  },
];

export const SmsManagementPanel: React.FC = () => {
  const [recipientGroup, setRecipientGroup] = useState<'all_parents' | 'all_staff' | 'custom'>('all_parents');
  const [customNumbers, setCustomNumbers] = useState<string>('');
  const [messageText, setMessageText] = useState<string>(SMS_TEMPLATES[1].text);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [logs, setLogs] = useState<SmsLogItem[]>(() => {
    try {
      const raw = localStorage.getItem(SMS_LOGS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [
      {
        id: 'sms-demo-1',
        recipientLabel: 'সকল অভিভাবক (৫৪ জন)',
        recipientCount: 54,
        messageText: SMS_TEMPLATES[1].text,
        sentAt: '০১ ডিসেম্বর ২০২৬, ১০:৩০ AM',
        status: 'sent',
      },
    ];
  });

  const handleSendSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    const customList = customNumbers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (recipientGroup === 'custom' && customList.length === 0) return;

    const label =
      recipientGroup === 'all_parents'
        ? 'সকল অভিভাবক'
        : recipientGroup === 'all_staff'
        ? 'সকল শিক্ষক ও স্টাফ'
        : `কাস্টম নম্বর (${toBengaliNumber(customList.length)} টি)`;

    const count =
      recipientGroup === 'all_parents' ? 54 : recipientGroup === 'all_staff' ? 9 : customList.length;

    const newLog: SmsLogItem = {
      id: `sms-${Date.now()}`,
      recipientLabel: label,
      recipientCount: count,
      messageText: messageText.trim(),
      sentAt: new Date().toLocaleString('bn-BD'),
      status: 'sent',
    };

    const nextLogs = [newLog, ...logs];
    setLogs(nextLogs);
    localStorage.setItem(SMS_LOGS_STORAGE_KEY, JSON.stringify(nextLogs));
    setToastMsg(`✓ ${label}-এ SMS সফলভাবে লগ ও কিউ করা হয়েছে!`);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const charCount = messageText.length;
  const smsParts = Math.max(1, Math.ceil(charCount / 70)); // Bengali UCS-2 ~70 chars/SMS

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Send SMS Form */}
        <form
          onSubmit={handleSendSms}
          className="lg:col-span-2 bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-700" /> বাল্ক SMS পাঠান
            </h3>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              রেডি টেমপ্লেট ও লগ
            </span>
          </div>

          {/* Quick Templates */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> দ্রুত টেমপ্লেট নির্বাচন করুন:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SMS_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setMessageText(tpl.text)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 text-xs font-bold text-slate-700 cursor-pointer transition"
                >
                  {tpl.titleBn}
                </button>
              ))}
            </div>
          </div>

          {/* Recipient Group */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'all_parents' as const, label: 'সকল অভিভাবক' },
              { id: 'all_staff' as const, label: 'সকল শিক্ষক/স্টাফ' },
              { id: 'custom' as const, label: 'নির্দিষ্ট নম্বর' },
            ].map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setRecipientGroup(grp.id)}
                className={`py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                  recipientGroup === grp.id
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>

          {recipientGroup === 'custom' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                মোবাইল নম্বর (কমা দিয়ে আলাদা করুন)
              </label>
              <input
                type="text"
                placeholder="01711000001, 01914057511"
                value={customNumbers}
                onChange={(e) => setCustomNumbers(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-slate-600">SMS বার্তা *</label>
              <span className="text-[11px] font-mono text-slate-500">
                {toBengaliNumber(charCount)} অক্ষর ({toBengaliNumber(smsParts)} SMS)
              </span>
            </div>
            <textarea
              rows={4}
              required
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold leading-relaxed"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Send className="w-4 h-4" /> SMS পাঠান
          </button>
        </form>

        {/* SMS Sending Logs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-700" /> SMS সেন্ডিং লগ ({toBengaliNumber(logs.length)})
          </h3>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-200 p-3 bg-slate-50/70 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-700" />
                    {log.recipientLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    ✓ প্রেরিত
                  </span>
                </div>
                <p className="text-slate-600 line-clamp-2">{log.messageText}</p>
                <p className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {log.sentAt}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
