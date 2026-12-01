import React, { useState, useMemo } from 'react';
import { FeeInvoice, Student, SchoolClass } from '../types/school';
import {
  getSchoolClassNameBn,
  toBengaliNumber,
  ALL_SCHOOL_CLASSES,
} from '../utils/schoolLogic';
import {
  getStudentFeeConfig,
  saveStudentFeeConfig,
  ALL_2026_MONTHS,
} from '../utils/feeManagementLogic';
import {
  FilePlus2,
  Percent,
  AlertTriangle,
  Download,
  CheckCircle2,
  Search,
  Users,
  Sparkles,
} from 'lucide-react';

interface FeeWaiverFineDuePanelProps {
  students: Student[];
  invoices: FeeInvoice[];
  canEdit: boolean;
  onUpdateInvoices?: (updatedInvoices: FeeInvoice[]) => void;
}

export const FeeWaiverFineDuePanel: React.FC<FeeWaiverFineDuePanelProps> = ({
  students,
  invoices,
  canEdit,
  onUpdateInvoices,
}) => {
  const [targetMonthBn, setTargetMonthBn] = useState<string>(
    ALL_2026_MONTHS[10]?.monthBn || 'নভেম্বর ২০২৬'
  );
  const [dueDateBn, setDueDateBn] = useState<string>('১০ নভেম্বর ২০২৬');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Waiver / Fine form
  const [wfStudentId, setWfStudentId] = useState<string>(students[0]?.id || '');
  const [wfType, setWfType] = useState<'waiver' | 'fine'>('waiver');
  const [wfAmount, setWfAmount] = useState<string>('200');
  const [wfNote, setWfNote] = useState<string>('বিশেষ ছাড় / মেধা বৃত্তি');

  // Due report filter
  const [dueClassFilter, setDueClassFilter] = useState<SchoolClass | 'all'>('all');
  const [dueSearch, setDueSearch] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  // Students missing invoice for targetMonthBn
  const studentsMissingMonthInvoice = useMemo(() => {
    return students.filter(
      (std) =>
        !invoices.some(
          (inv) => inv.studentId === std.id && inv.monthBn === targetMonthBn
        )
    );
  }, [students, invoices, targetMonthBn]);

  const handleBulkGenerateInvoices = () => {
    if (!onUpdateInvoices || studentsMissingMonthInvoice.length === 0) return;

    const generated: FeeInvoice[] = studentsMissingMonthInvoice.map((std, idx) => {
      const cfg = getStudentFeeConfig(std);
      const baseFee = cfg.monthlyFee || std.monthlyFee || 1600;
      const discount = cfg.monthlyDiscount || 0;
      const netAmount = Math.max(0, baseFee - discount);
      return {
        id: `inv-bulk-${Date.now()}-${idx}`,
        invoiceNo: `INV-${new Date().getFullYear()}-${String(invoices.length + idx + 1).padStart(4, '0')}`,
        studentId: std.id,
        studentNameBn: std.nameBn,
        className: std.className,
        monthBn: targetMonthBn,
        invoiceType: 'monthly',
        totalAmount: baseFee,
        discountAmount: discount,
        netAmount,
        dueDate: dueDateBn,
        status: 'unpaid',
        items: [
          {
            nameBn: `মাসিক বেতন (${targetMonthBn})`,
            amount: baseFee,
          },
        ],
      };
    });

    onUpdateInvoices([...generated, ...invoices]);
    showToast(
      `✓ ${toBengaliNumber(generated.length)} জন শিক্ষার্থীর "${targetMonthBn}" মাসের বিল সফলভাবে জেনারেট হয়েছে!`
    );
  };

  const handleApplyWaiverOrFine = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(wfAmount);
    if (!wfStudentId || !amt || amt <= 0) return;
    const std = students.find((s) => s.id === wfStudentId);
    if (!std) return;

    if (wfType === 'waiver') {
      const cfg = getStudentFeeConfig(std);
      saveStudentFeeConfig({
        ...cfg,
        monthlyDiscount: amt,
      });
      if (onUpdateInvoices) {
        const updated = invoices.map((inv) => {
          if (inv.studentId === std.id && inv.status === 'unpaid') {
            const nextAmt = Math.max(0, inv.netAmount - amt);
            return {
              ...inv,
              netAmount: nextAmt,
              discountAmount: (inv.discountAmount || 0) + amt,
            };
          }
          return inv;
        });
        onUpdateInvoices(updated);
      }
      showToast(
        `✓ ${std.nameBn}-এর জন্য ৳${toBengaliNumber(amt)} বিশেষ ছাড় (Waiver) কার্যকর করা হয়েছে!`
      );
    } else {
      if (onUpdateInvoices) {
        const targetUnpaid = invoices.find(
          (inv) => inv.studentId === std.id && inv.status === 'unpaid'
        );
        if (targetUnpaid) {
          const updated = invoices.map((inv) =>
            inv.id === targetUnpaid.id
              ? {
                  ...inv,
                  totalAmount: inv.totalAmount + amt,
                  netAmount: inv.netAmount + amt,
                  items: [
                    ...(inv.items || []),
                    { nameBn: wfNote || 'বিলম্ব জরিমানা (Fine)', amount: amt },
                  ],
                }
              : inv
          );
          onUpdateInvoices(updated);
        } else {
          const fineInv: FeeInvoice = {
            id: `inv-fine-${Date.now()}`,
            invoiceNo: `INV-FINE-${Date.now().toString().slice(-4)}`,
            studentId: std.id,
            studentNameBn: std.nameBn,
            className: std.className,
            monthBn: targetMonthBn,
            invoiceType: 'custom',
            totalAmount: amt,
            discountAmount: 0,
            netAmount: amt,
            dueDate: dueDateBn,
            status: 'unpaid',
            items: [{ nameBn: wfNote || 'বিলম্ব জরিমানা (Fine)', amount: amt }],
          };
          onUpdateInvoices([fineInv, ...invoices]);
        }
      }
      showToast(
        `⚠️ ${std.nameBn}-এর হিসাবে ৳${toBengaliNumber(amt)} জরিমানা (Fine) যুক্ত করা হয়েছে!`
      );
    }
  };

  // Class-wise Due Summary
  const classDueRows = useMemo(() => {
    return ALL_SCHOOL_CLASSES.map((cls) => {
      const clsStudents = students.filter((s) => s.className === cls);
      const clsIds = new Set(clsStudents.map((s) => s.id));
      const clsInvoices = invoices.filter((inv) => clsIds.has(inv.studentId));
      const totalBilled = clsInvoices.reduce((s, i) => s + i.netAmount, 0);
      const totalPaid = clsInvoices
        .filter((i) => i.status === 'paid')
        .reduce((s, i) => s + i.netAmount, 0);
      const totalDue = clsInvoices
        .filter((i) => i.status !== 'paid')
        .reduce((s, i) => s + i.netAmount, 0);
      return {
        cls,
        nameBn: getSchoolClassNameBn(cls),
        studentCount: clsStudents.length,
        totalBilled,
        totalPaid,
        totalDue,
      };
    });
  }, [students, invoices]);

  // Student-wise Due Summary
  const studentDueRows = useMemo(() => {
    return students
      .filter((s) => dueClassFilter === 'all' || s.className === dueClassFilter)
      .filter((s) => {
        const q = dueSearch.trim().toLowerCase();
        if (!q) return true;
        return (
          s.nameBn.toLowerCase().includes(q) ||
          s.nameEn.toLowerCase().includes(q) ||
          s.rollNo.includes(q)
        );
      })
      .map((std) => {
        const stdInvs = invoices.filter((inv) => inv.studentId === std.id);
        const dueInvs = stdInvs.filter((inv) => inv.status !== 'paid');
        const totalDue = dueInvs.reduce((sum, inv) => sum + inv.netAmount, 0);
        const totalPaid = stdInvs
          .filter((inv) => inv.status === 'paid')
          .reduce((sum, inv) => sum + inv.netAmount, 0);
        return {
          std,
          dueCount: dueInvs.length,
          totalDue,
          totalPaid,
        };
      })
      .sort((a, b) => b.totalDue - a.totalDue);
  }, [students, invoices, dueClassFilter, dueSearch]);

  const handleExportDueCsv = () => {
    const header = 'StudentID,NameBn,Class,Roll,Paid,Due,DueInvoicesCount';
    const lines = studentDueRows.map(
      (r) =>
        `${r.std.id},"${r.std.nameBn}",${r.std.className},${r.std.rollNo},${r.totalPaid},${r.totalDue},${r.dueCount}`
    );
    const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ananda_pathshala_due_summary_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Grid: Bulk Monthly Generation + Waiver/Fine */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bulk Monthly Fee Generation */}
        <div className="bg-white rounded-3xl border border-emerald-200 p-5 space-y-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <FilePlus2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm">
                অটো মাসিক ফি জেনারেশন (Manage Fees Generation)
              </h3>
              <p className="text-xs text-slate-500">
                নির্বাচিত মাসের জন্য যেসব শিক্ষার্থীর বিল তৈরি হয়নি, এক ক্লিকে সবার বিল তৈরি করুন
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">মাস</label>
              <select
                value={targetMonthBn}
                onChange={(e) => setTargetMonthBn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50"
              >
                {ALL_2026_MONTHS.map((m) => (
                  <option key={m.key} value={m.monthBn}>
                    {m.monthBn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">শেষ তারিখ</label>
              <input
                type="text"
                value={dueDateBn}
                onChange={(e) => setDueDateBn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">বিল বাকি আছে:</span>
            <strong className="text-emerald-800">
              {toBengaliNumber(studentsMissingMonthInvoice.length)} জন শিক্ষার্থী
            </strong>
          </div>

          {canEdit && (
            <button
              type="button"
              disabled={studentsMissingMonthInvoice.length === 0}
              onClick={handleBulkGenerateInvoices}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>সকল বাকি শিক্ষার্থীর বিল জেনারেট করুন</span>
            </button>
          )}
        </div>

        {/* Waiver & Fine Setup */}
        <form
          onSubmit={handleApplyWaiverOrFine}
          className="bg-white rounded-3xl border border-amber-200 p-5 space-y-4 shadow-2xs"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              {wfType === 'waiver' ? <Percent className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm">
                বিশেষ ছাড় (Waiver) ও জরিমানা (Fine Setup)
              </h3>
              <p className="text-xs text-slate-500">
                শিক্ষার্থীর বকেয়া বিলে ছাড় অথবা বিলম্ব জরিমানা যুক্ত করুন
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setWfType('waiver');
                setWfNote('বিশেষ ছাড় / ভাইবোন কোটা');
              }}
              className={`py-2 rounded-xl text-xs font-black border cursor-pointer ${
                wfType === 'waiver'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              ছাড় (Waiver)
            </button>
            <button
              type="button"
              onClick={() => {
                setWfType('fine');
                setWfNote('বিলম্ব ফি জরিমানা (Late Fine)');
              }}
              className={`py-2 rounded-xl text-xs font-black border cursor-pointer ${
                wfType === 'fine'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              জরিমানা (Fine)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">শিক্ষার্থী</label>
              <select
                value={wfStudentId}
                onChange={(e) => setWfStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameBn} ({getSchoolClassNameBn(s.className)} - রোল {toBengaliNumber(s.rollNo)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">পরিমাণ (৳)</label>
              <input
                type="number"
                min={1}
                value={wfAmount}
                onChange={(e) => setWfAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
          </div>

          {canEdit && (
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
            >
              {wfType === 'waiver' ? 'ছাড় কার্যকর করুন' : 'জরিমানা যুক্ত করুন'}
            </button>
          )}
        </form>
      </div>

      {/* Class-wise Due Summary */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <h3 className="font-black text-slate-900 text-sm">শ্রেণিভিত্তিক বকেয়া সামারি (Class-wise Due)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-slate-700 font-bold">
              <tr>
                <th className="px-4 py-2.5 text-left">শ্রেণি</th>
                <th className="px-4 py-2.5 text-center">শিক্ষার্থী</th>
                <th className="px-4 py-2.5 text-right">মোট বিল</th>
                <th className="px-4 py-2.5 text-right">আদায়কৃত</th>
                <th className="px-4 py-2.5 text-right">মোট বকেয়া</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classDueRows.map((row) => (
                <tr key={row.cls} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-black text-slate-900">{row.nameBn}</td>
                  <td className="px-4 py-2.5 text-center font-bold">{toBengaliNumber(row.studentCount)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">৳{toBengaliNumber(row.totalBilled.toLocaleString())}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-emerald-700 font-bold">
                    ৳{toBengaliNumber(row.totalPaid.toLocaleString())}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-rose-700 font-black">
                    ৳{toBengaliNumber(row.totalDue.toLocaleString())}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student-wise Due Summary */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-rose-700" /> শিক্ষার্থী-ভিত্তিক বকেয়া তালিকা (Student-wise Due)
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="নাম বা রোল খুঁজুন..."
                value={dueSearch}
                onChange={(e) => setDueSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <select
              value={dueClassFilter}
              onChange={(e) => setDueClassFilter(e.target.value as SchoolClass | 'all')}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50"
            >
              <option value="all">সকল শ্রেণি</option>
              {ALL_SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {getSchoolClassNameBn(c)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportDueCsv}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl max-h-96">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0">
              <tr>
                <th className="px-4 py-2.5 text-left">শিক্ষার্থী</th>
                <th className="px-4 py-2.5 text-left">শ্রেণি ও রোল</th>
                <th className="px-4 py-2.5 text-center">বকেয়া বিল</th>
                <th className="px-4 py-2.5 text-right">পরিশোধিত</th>
                <th className="px-4 py-2.5 text-right">মোট বকেয়া</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentDueRows.map((row) => (
                <tr key={row.std.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-black text-slate-900">{row.std.nameBn}</td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {getSchoolClassNameBn(row.std.className)} · রোল {toBengaliNumber(row.std.rollNo)}
                  </td>
                  <td className="px-4 py-2.5 text-center font-bold">
                    {toBengaliNumber(row.dueCount)} টি
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                    ৳{toBengaliNumber(row.totalPaid.toLocaleString())}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono font-black ${
                      row.totalDue > 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    ৳{toBengaliNumber(row.totalDue.toLocaleString())}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
