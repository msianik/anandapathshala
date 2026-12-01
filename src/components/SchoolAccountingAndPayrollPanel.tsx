import React, { useState, useMemo } from 'react';
import { toBengaliNumber } from '../utils/schoolLogic';
import { getStoredStaffMembers } from '../utils/staffManagementLogic';
import { SCHOOL_PROFILE } from '../data/mockData';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Users,
  Banknote,
  FileText,
  X,
} from 'lucide-react';

export interface LedgerEntry {
  id: string;
  type: 'income' | 'expense';
  titleBn: string;
  categoryBn: string;
  amount: number;
  date: string;
  method: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
  noteBn?: string;
}

export interface StaffPayrollRecord {
  id: string;
  staffId: string;
  staffNameBn: string;
  designationBn: string;
  monthBn: string;
  baseSalary: number;
  bonus: number;
  deduction: number;
  netSalary: number;
  paidAt: string;
  method: 'Cash' | 'bKash' | 'Bank';
}

const LEDGER_STORAGE_KEY = 'ananda_school_ledger_v1';
const PAYROLL_STORAGE_KEY = 'ananda_staff_payroll_v1';

const INCOME_CATEGORIES = [
  'ভর্তি ফর্ম ও বই বিক্রয়',
  'অনুদান ও অনুদান ফান্ড',
  'ইভেন্ট ও স্পন্সরশিপ',
  'অন্যান্য আয়',
];

const EXPENSE_CATEGORIES = [
  'ক্যাম্পাস ঘর ভাড়া',
  'বিদ্যুৎ, গ্যাস ও ইন্টারনেট',
  'টিফিন ও খাবার খরচ',
  'স্টেশনারি ও শিক্ষা উপকরণ',
  'মেরামত ও রক্ষণাবেক্ষণ',
  'অন্যান্য ব্যয়',
];

const MONTHS_BN = [
  'নভেম্বর ২০২৬',
  'ডিসেম্বর ২০২৬',
  'জানুয়ারি ২০২৭',
  'ফেব্রুয়ারি ২০২৭',
];

interface SchoolAccountingAndPayrollPanelProps {
  totalFeeCollected: number;
  canEdit: boolean;
}

export const SchoolAccountingAndPayrollPanel: React.FC<SchoolAccountingAndPayrollPanelProps> = ({
  totalFeeCollected,
  canEdit,
}) => {
  const [subTab, setSubTab] = useState<'ledger' | 'payroll'>('ledger');

  // Ledger state
  const [entries, setEntries] = useState<LedgerEntry[]>(() => {
    try {
      const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [
      {
        id: 'led-1',
        type: 'income',
        titleBn: 'বই ও ওয়ার্কবুক বিক্রয়',
        categoryBn: 'ভর্তি ফর্ম ও বই বিক্রয়',
        amount: 4500,
        date: new Date().toISOString().slice(0, 10),
        method: 'Cash',
      },
      {
        id: 'led-2',
        type: 'expense',
        titleBn: 'ক্যাম্পাস মাসিক ভাড়া',
        categoryBn: 'ক্যাম্পাস ঘর ভাড়া',
        amount: 18000,
        date: new Date().toISOString().slice(0, 10),
        method: 'Bank',
      },
      {
        id: 'led-3',
        type: 'expense',
        titleBn: 'বিদ্যুৎ ও ইন্টারনেট বিল',
        categoryBn: 'বিদ্যুৎ, গ্যাস ও ইন্টারনেট',
        amount: 3200,
        date: new Date().toISOString().slice(0, 10),
        method: 'bKash',
      },
    ];
  });

  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [newType, setNewType] = useState<'income' | 'expense'>('expense');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [newAmount, setNewAmount] = useState('');
  const [newMethod, setNewMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Bank'>('Cash');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));

  // Payroll state
  const staffList = useMemo(() => getStoredStaffMembers(), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(MONTHS_BN[0]);
  const [payrollRecords, setPayrollRecords] = useState<StaffPayrollRecord[]>(() => {
    try {
      const raw = localStorage.getItem(PAYROLL_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [salaryInputs, setSalaryInputs] = useState<Record<string, { base: number; bonus: number; deduction: number }>>(() => {
    const map: Record<string, { base: number; bonus: number; deduction: number }> = {};
    getStoredStaffMembers().forEach((st) => {
      map[st.id] = {
        base: st.designationBn.includes('প্রধান') ? 22000 : 14000,
        bonus: 0,
        deduction: 0,
      };
    });
    return map;
  });
  const [activePaySlip, setActivePaySlip] = useState<StaffPayrollRecord | null>(null);

  const saveEntries = (next: LedgerEntry[]) => {
    setEntries(next);
    localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(next));
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newAmount);
    if (!newTitle.trim() || !amt || amt <= 0) return;

    const item: LedgerEntry = {
      id: `led-${Date.now()}`,
      type: newType,
      titleBn: newTitle.trim(),
      categoryBn: newCategory,
      amount: amt,
      date: newDate,
      method: newMethod,
    };
    saveEntries([item, ...entries]);
    setNewTitle('');
    setNewAmount('');
  };

  const handleDeleteEntry = (id: string) => {
    saveEntries(entries.filter((e) => e.id !== id));
  };

  const handlePaySalary = (staffId: string, staffNameBn: string, designationBn: string) => {
    const cfg = salaryInputs[staffId] || { base: 14000, bonus: 0, deduction: 0 };
    const net = Math.max(0, cfg.base + cfg.bonus - cfg.deduction);
    const rec: StaffPayrollRecord = {
      id: `pay-${Date.now()}-${staffId}`,
      staffId,
      staffNameBn,
      designationBn,
      monthBn: selectedMonth,
      baseSalary: cfg.base,
      bonus: cfg.bonus,
      deduction: cfg.deduction,
      netSalary: net,
      paidAt: new Date().toISOString().slice(0, 10),
      method: 'Cash',
    };
    const next = [rec, ...payrollRecords];
    setPayrollRecords(next);
    localStorage.setItem(PAYROLL_STORAGE_KEY, JSON.stringify(next));
    setActivePaySlip(rec);
  };

  // Cashbook Totals
  const totals = useMemo(() => {
    const otherIncome = entries
      .filter((e) => e.type === 'income')
      .reduce((s, e) => s + e.amount, 0);
    const otherExpense = entries
      .filter((e) => e.type === 'expense')
      .reduce((s, e) => s + e.amount, 0);
    const totalSalaryPaid = payrollRecords.reduce((s, r) => s + r.netSalary, 0);

    const totalIncome = totalFeeCollected + otherIncome;
    const totalExpense = otherExpense + totalSalaryPaid;
    const netBalance = totalIncome - totalExpense;

    return {
      otherIncome,
      otherExpense,
      totalSalaryPaid,
      totalIncome,
      totalExpense,
      netBalance,
    };
  }, [entries, payrollRecords, totalFeeCollected]);

  const filteredEntries = entries.filter(
    (e) => ledgerFilter === 'all' || e.type === ledgerFilter
  );

  return (
    <div className="space-y-6">
      {/* Cash Book Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>মোট আয় (ফি + অন্যান্য)</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-900 mt-1 font-mono">
            ৳ {toBengaliNumber(totals.totalIncome.toLocaleString())}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            ফি: ৳{toBengaliNumber(totalFeeCollected.toLocaleString())} · অন্যান্য: ৳{toBengaliNumber(totals.otherIncome.toLocaleString())}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700">
            <span>মোট ব্যয় (খরচ + বেতন)</span>
            <TrendingDown className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-rose-900 mt-1 font-mono">
            ৳ {toBengaliNumber(totals.totalExpense.toLocaleString())}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            খরচ: ৳{toBengaliNumber(totals.otherExpense.toLocaleString())} · বেতন: ৳{toBengaliNumber(totals.totalSalaryPaid.toLocaleString())}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-700">
            <span>প্রদত্ত স্টাফ বেতন</span>
            <Banknote className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-indigo-900 mt-1 font-mono">
            ৳ {toBengaliNumber(totals.totalSalaryPaid.toLocaleString())}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            মোট পে-স্লিপ: {toBengaliNumber(payrollRecords.length)} টি
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-2xs ${
            totals.netBalance >= 0
              ? 'bg-emerald-900 text-white border-emerald-800'
              : 'bg-rose-900 text-white border-rose-800'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-300">
            <span>বর্তমান ফান্ড ব্যালেন্স (Cash Book)</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black mt-1 font-mono">
            ৳ {toBengaliNumber(totals.netBalance.toLocaleString())}
          </p>
          <p className="text-[11px] text-white/80 mt-1">
            {totals.netBalance >= 0 ? 'উদ্বৃত্ত (Profit / Surplus)' : 'ঘাটতি (Deficit)'}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 inline-flex gap-2">
        <button
          type="button"
          onClick={() => setSubTab('ledger')}
          className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
            subTab === 'ledger' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" /> দৈনিক আয়-ব্যয় ও ক্যাশবুক
        </button>
        <button
          type="button"
          onClick={() => setSubTab('payroll')}
          className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
            subTab === 'payroll' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" /> স্টাফ পে-রোল ও বেতন স্লিপ
        </button>
      </div>

      {subTab === 'ledger' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add Income/Expense Form */}
          {canEdit && (
            <form
              onSubmit={handleAddEntry}
              className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 h-fit shadow-2xs"
            >
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-700" /> নতুন আয় / ব্যয় এন্ট্রি
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNewType('income');
                    setNewCategory(INCOME_CATEGORIES[0]);
                  }}
                  className={`py-2 rounded-xl text-xs font-black border cursor-pointer ${
                    newType === 'income'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  + আয় (Income)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewType('expense');
                    setNewCategory(EXPENSE_CATEGORIES[0]);
                  }}
                  className={`py-2 rounded-xl text-xs font-black border cursor-pointer ${
                    newType === 'expense'
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  - ব্যয় (Expense)
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">বিবরণ *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: স্টেশনারি ক্রয় / বই বিক্রয়"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">খাত (Category)</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                >
                  {(newType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">পরিমাণ (৳) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="500"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">মাধ্যম</label>
                  <select
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value as 'Cash' | 'bKash' | 'Nagad' | 'Bank')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                  >
                    <option value="Cash">Cash</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank">Bank</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">তারিখ</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
              >
                হিসাবে যুক্ত করুন
              </button>
            </form>
          )}

          {/* Ledger Table */}
          <div className={`${canEdit ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-black text-slate-900 text-sm">আয় ও ব্যয়ের খাতা (Ledger)</h3>
              <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                {(['all', 'income', 'expense'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setLedgerFilter(f)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      ledgerFilter === f ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {f === 'all' ? 'সব' : f === 'income' ? 'আয়' : 'ব্যয়'}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold">
                  <tr>
                    <th className="px-3 py-2.5 text-left">তারিখ</th>
                    <th className="px-3 py-2.5 text-left">বিবরণ ও খাত</th>
                    <th className="px-3 py-2.5 text-left">মাধ্যম</th>
                    <th className="px-3 py-2.5 text-right">পরিমাণ</th>
                    {canEdit && <th className="px-3 py-2.5 text-center">অ্যাকশন</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono text-slate-500">{entry.date}</td>
                      <td className="px-3 py-2.5">
                        <p className="font-black text-slate-900">{entry.titleBn}</p>
                        <p className="text-[11px] text-slate-500">{entry.categoryBn}</p>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-slate-700">{entry.method}</td>
                      <td
                        className={`px-3 py-2.5 text-right font-black font-mono ${
                          entry.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {entry.type === 'income' ? '+' : '-'} ৳{toBengaliNumber(entry.amount.toLocaleString())}
                      </td>
                      {canEdit && (
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Staff Payroll Manager */
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-slate-900 text-base">
                শিক্ষক ও স্টাফ বেতন ব্যবস্থাপনা (Payroll)
              </h3>
              <p className="text-xs text-slate-500">
                মাস নির্বাচন করে মূল বেতন, বোনাস ও কর্তন হিসাব করে বেতন পরিশোধ ও পে-স্লিপ প্রিন্ট করুন
              </p>
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold"
            >
              {MONTHS_BN.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="px-3 py-2.5 text-left">শিক্ষক / স্টাফ</th>
                  <th className="px-3 py-2.5 text-left">মূল বেতন (৳)</th>
                  <th className="px-3 py-2.5 text-left">বোনাস (৳)</th>
                  <th className="px-3 py-2.5 text-left">কর্তন (৳)</th>
                  <th className="px-3 py-2.5 text-right">নিট বেতন</th>
                  <th className="px-3 py-2.5 text-center">অবস্থা ও অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffList.map((st) => {
                  const cfg = salaryInputs[st.id] || { base: 14000, bonus: 0, deduction: 0 };
                  const net = Math.max(0, cfg.base + cfg.bonus - cfg.deduction);
                  const paidRecord = payrollRecords.find(
                    (r) => r.staffId === st.id && r.monthBn === selectedMonth
                  );
                  return (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5">
                        <p className="font-black text-slate-900">{st.nameBn}</p>
                        <p className="text-[11px] text-slate-500">{st.designationBn}</p>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          disabled={Boolean(paidRecord) || !canEdit}
                          value={cfg.base}
                          onChange={(e) =>
                            setSalaryInputs((prev) => ({
                              ...prev,
                              [st.id]: { ...cfg, base: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-24 px-2 py-1 rounded-lg border border-slate-200 font-mono"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          disabled={Boolean(paidRecord) || !canEdit}
                          value={cfg.bonus}
                          onChange={(e) =>
                            setSalaryInputs((prev) => ({
                              ...prev,
                              [st.id]: { ...cfg, bonus: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-mono"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          disabled={Boolean(paidRecord) || !canEdit}
                          value={cfg.deduction}
                          onChange={(e) =>
                            setSalaryInputs((prev) => ({
                              ...prev,
                              [st.id]: { ...cfg, deduction: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-mono"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-black font-mono text-indigo-800">
                        ৳ {toBengaliNumber(net.toLocaleString())}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {paidRecord ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> পরিশোধিত
                            </span>
                            <button
                              type="button"
                              onClick={() => setActivePaySlip(paidRecord)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
                            >
                              পে-স্লিপ
                            </button>
                          </div>
                        ) : canEdit ? (
                          <button
                            type="button"
                            onClick={() => handlePaySalary(st.id, st.nameBn, st.designationBn)}
                            className="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[11px] cursor-pointer"
                          >
                            বেতন দিন
                          </button>
                        ) : (
                          <span className="text-slate-400">অপেক্ষমাণ</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Pay Slip Modal */}
      {activePaySlip && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
              <h4 className="font-black text-slate-900">স্টাফ বেতন রসিদ (Pay Slip)</h4>
              <button
                type="button"
                onClick={() => setActivePaySlip(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border-2 border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
              <div className="text-center border-b border-slate-200 pb-2">
                <h3 className="font-black text-base text-slate-900">{SCHOOL_PROFILE.nameBn}</h3>
                <p className="text-[11px] text-slate-500">{SCHOOL_PROFILE.addressBn}</p>
                <span className="inline-block mt-1 px-3 py-0.5 bg-indigo-50 text-indigo-800 font-black rounded-full">
                  বেতন স্লিপ · {activePaySlip.monthBn}
                </span>
              </div>
              <div className="space-y-1">
                <p><strong>নাম:</strong> {activePaySlip.staffNameBn}</p>
                <p><strong>পদবি:</strong> {activePaySlip.designationBn}</p>
                <p><strong>প্রদানের তারিখ:</strong> {activePaySlip.paidAt}</p>
              </div>
              <div className="border-t border-b border-slate-200 py-2 space-y-1">
                <div className="flex justify-between">
                  <span>মূল বেতন:</span>
                  <span className="font-mono">৳ {toBengaliNumber(activePaySlip.baseSalary)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>বোনাস (+):</span>
                  <span className="font-mono">৳ {toBengaliNumber(activePaySlip.bonus)}</span>
                </div>
                <div className="flex justify-between text-rose-700">
                  <span>কর্তন (-):</span>
                  <span className="font-mono">৳ {toBengaliNumber(activePaySlip.deduction)}</span>
                </div>
              </div>
              <div className="flex justify-between font-black text-sm text-slate-900">
                <span>সর্বমোট নিট বেতন:</span>
                <span className="font-mono">৳ {toBengaliNumber(activePaySlip.netSalary)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer print:hidden"
            >
              <Printer className="w-4 h-4" /> পে-স্লিপ প্রিন্ট করুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
