import React, { useState, useMemo } from 'react';
import { Student, SchoolClass } from '../types/school';
import { getSchoolClassNameBn, toBengaliNumber } from '../utils/schoolLogic';
import {
  X,
  ArrowUpRight,
  Users,
  CheckCircle2,
  Upload,
  Download,
  Plus,
  Trash2,
  FileSpreadsheet,
  Sparkles,
  Check,
} from 'lucide-react';

const CLASS_ORDER: SchoolClass[] = [
  'HateKhori',
  'Play',
  'Nursery',
  'KG',
  'Class-1',
  'Class-2',
];

const getNextClass = (cls: SchoolClass): SchoolClass => {
  const idx = CLASS_ORDER.indexOf(cls);
  if (idx >= 0 && idx < CLASS_ORDER.length - 1) {
    return CLASS_ORDER[idx + 1];
  }
  return cls;
};

interface StudentPromotionModalProps {
  students: Student[];
  academicYear?: string;
  onUpdateStudent: (updated: Student) => void;
  onClose: () => void;
  onSuccessMessage: (msg: string) => void;
}

export const StudentPromotionModal: React.FC<StudentPromotionModalProps> = ({
  students,
  academicYear = '2026',
  onUpdateStudent,
  onClose,
  onSuccessMessage,
}) => {
  const [fromClass, setFromClass] = useState<SchoolClass>('Play');
  const [toClass, setToClass] = useState<SchoolClass>('Nursery');
  const [targetYear, setTargetYear] = useState<string>(
    String((parseInt(academicYear, 10) || 2026) + 1)
  );
  const [reassignRolls, setReassignRolls] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    students.filter((s) => s.className === 'Play').map((s) => s.id)
  );

  const sourceStudents = useMemo(
    () => students.filter((s) => s.className === fromClass),
    [students, fromClass]
  );

  const handleFromClassChange = (cls: SchoolClass) => {
    setFromClass(cls);
    setToClass(getNextClass(cls));
    setSelectedIds(students.filter((s) => s.className === cls).map((s) => s.id));
  };

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === sourceStudents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sourceStudents.map((s) => s.id));
    }
  };

  const handlePromote = () => {
    if (selectedIds.length === 0) return;

    const existingTargetCount = students.filter((s) => s.className === toClass).length;
    let nextRoll = existingTargetCount + 1;

    sourceStudents.forEach((std) => {
      if (!selectedIds.includes(std.id)) return;
      const updated: Student = {
        ...std,
        className: toClass,
        academicYear: targetYear,
        rollNo: reassignRolls ? String(nextRoll++) : std.rollNo,
      };
      onUpdateStudent(updated);
    });

    onSuccessMessage(
      `🎓 ${toBengaliNumber(selectedIds.length)} জন শিক্ষার্থীকে ${getSchoolClassNameBn(
        fromClass
      )} থেকে ${getSchoolClassNameBn(toClass)} (${targetYear}) শ্রেণিতে সফলভাবে প্রমোশন দেওয়া হয়েছে!`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-800 to-emerald-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg">শিক্ষার্থী ক্লাস প্রমোশন</h3>
              <p className="text-xs text-indigo-100">
                এক ক্লিকে বর্তমান শ্রেণি থেকে পরবর্তী শ্রেণিতে উত্তীর্ণ করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/15 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Config */}
        <div className="p-5 border-b border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              বর্তমান শ্রেণি (From)
            </label>
            <select
              value={fromClass}
              onChange={(e) => handleFromClassChange(e.target.value as SchoolClass)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
            >
              {CLASS_ORDER.map((c) => (
                <option key={c} value={c}>
                  {getSchoolClassNameBn(c)} ({students.filter((s) => s.className === c).length})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              নতুন শ্রেণি (To)
            </label>
            <select
              value={toClass}
              onChange={(e) => setToClass(e.target.value as SchoolClass)}
              className="w-full px-3 py-2 rounded-xl border border-emerald-400 bg-emerald-50 text-xs font-black text-emerald-900"
            >
              {CLASS_ORDER.map((c) => (
                <option key={c} value={c}>
                  {getSchoolClassNameBn(c)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              নতুন শিক্ষাবর্ষ
            </label>
            <input
              type="text"
              value={targetYear}
              onChange={(e) => setTargetYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
            />
          </div>
        </div>

        {/* Student List */}
        <div className="p-5 overflow-y-auto flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleAll}
              className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
            >
              {selectedIds.length === sourceStudents.length && sourceStudents.length > 0
                ? 'সব আনসিলেক্ট করুন'
                : `সবাইকে সিলেক্ট করুন (${sourceStudents.length} জন)`}
            </button>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={reassignRolls}
                onChange={(e) => setReassignRolls(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              <span>নতুন শ্রেণিতে ধারাবাহিক রোল নম্বর দিন</span>
            </label>
          </div>

          {sourceStudents.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-xs font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              {getSchoolClassNameBn(fromClass)} শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি।
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {sourceStudents.map((std) => {
                const checked = selectedIds.includes(std.id);
                return (
                  <label
                    key={std.id}
                    className={`flex items-center justify-between px-4 py-2.5 cursor-pointer transition ${
                      checked ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(std.id)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      <div>
                        <p className="text-xs font-black text-slate-900">{std.nameBn}</p>
                        <p className="text-[11px] text-slate-500">
                          রোল: {toBengaliNumber(std.rollNo)} · পিতা: {std.fatherNameBn}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {std.section || 'গোলাপ'}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600">
            নির্বাচিত: <strong className="text-emerald-700">{toBengaliNumber(selectedIds.length)} জন</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handlePromote}
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> প্রমোশন নিশ্চিত করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BulkRow {
  nameBn: string;
  nameEn: string;
  className: SchoolClass;
  section: string;
  rollNo: string;
  gender: 'male' | 'female';
  fatherNameBn: string;
  motherNameBn: string;
  emergencyPhone: string;
}

const createEmptyRow = (defaultClass: SchoolClass = 'Play', roll = '1'): BulkRow => ({
  nameBn: '',
  nameEn: '',
  className: defaultClass,
  section: 'গোলাপ',
  rollNo: roll,
  gender: 'male',
  fatherNameBn: '',
  motherNameBn: '',
  emergencyPhone: '',
});

interface BulkAdmissionModalProps {
  studentsCount: number;
  academicYear?: string;
  onAddStudent: (newStudent: Student) => void;
  onClose: () => void;
  onSuccessMessage: (msg: string) => void;
}

export const BulkAdmissionModal: React.FC<BulkAdmissionModalProps> = ({
  studentsCount,
  academicYear = '2026',
  onAddStudent,
  onClose,
  onSuccessMessage,
}) => {
  const [mode, setMode] = useState<'grid' | 'csv'>('grid');
  const [rows, setRows] = useState<BulkRow[]>([
    createEmptyRow('Play', String(studentsCount + 1)),
    createEmptyRow('Play', String(studentsCount + 2)),
    createEmptyRow('Play', String(studentsCount + 3)),
  ]);
  const [csvError, setCsvError] = useState<string>('');

  const updateRow = (idx: number, field: keyof BulkRow, value: string) => {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      createEmptyRow(prev[0]?.className || 'Play', String(studentsCount + prev.length + 1)),
    ]);
  };

  const removeRow = (idx: number) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDownloadSampleCsv = () => {
    const header = 'nameBn,nameEn,className,section,rollNo,gender,fatherNameBn,motherNameBn,emergencyPhone';
    const sample1 = 'আয়ান আহমেদ,Ayan Ahmed,Play,গোলাপ,15,male,রফিকুল ইসলাম,সালমা বেগম,01711000001';
    const sample2 = 'তাসনিম জাহান,Tasnim Jahan,Nursery,শাপলা,16,female,কামাল হোসেন,নাসরিন আক্তার,01711000002';
    const blob = new Blob(['\uFEFF' + [header, sample1, sample2].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ananda_pathshala_bulk_admission_sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError('');

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '');
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        if (lines.length < 2) {
          setCsvError('CSV ফাইলে হেডার ছাড়াও কমপক্ষে ১টি শিক্ষার্থীর তথ্য থাকতে হবে।');
          return;
        }

        const parsed: BulkRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (!cols[0]) continue;
          const rawClass = cols[2] as SchoolClass;
          const validClass: SchoolClass = CLASS_ORDER.includes(rawClass) ? rawClass : 'Play';
          const gender = cols[5]?.toLowerCase() === 'female' ? 'female' : 'male';
          parsed.push({
            nameBn: cols[0] || '',
            nameEn: cols[1] || cols[0] || '',
            className: validClass,
            section: cols[3] || 'গোলাপ',
            rollNo: cols[4] || String(studentsCount + parsed.length + 1),
            gender,
            fatherNameBn: cols[6] || 'অভিভাবক',
            motherNameBn: cols[7] || 'অভিভাবক',
            emergencyPhone: cols[8] || '01700000000',
          });
        }

        if (parsed.length === 0) {
          setCsvError('কোনো বৈধ সারি পাওয়া যায়নি। স্যাম্পল ফরম্যাট দেখে আপলোড করুন।');
          return;
        }
        setRows(parsed);
        setMode('grid');
      } catch {
        setCsvError('CSV ফাইলটি পড়তে সমস্যা হয়েছে।');
      }
    };
    reader.readAsText(file);
  };

  const validRows = rows.filter((r) => r.nameBn.trim().length > 0);

  const handleSaveAll = () => {
    if (validRows.length === 0) return;

    const colors = [
      'bg-emerald-500',
      'bg-indigo-500',
      'bg-amber-500',
      'bg-rose-500',
      'bg-teal-500',
    ];

    validRows.forEach((row, index) => {
      const id = `std-bulk-${Date.now()}-${index + 1}`;
      const newStudent: Student = {
        id,
        rollNo: row.rollNo || String(studentsCount + index + 1),
        nameBn: row.nameBn.trim(),
        nameEn: (row.nameEn || row.nameBn).trim(),
        className: row.className,
        section: row.section || 'গোলাপ',
        shift: 'morning',
        birthDate: '2021-01-01',
        bloodGroup: 'O+',
        gender: row.gender,
        allergies: 'নেই',
        emergencyPhone: row.emergencyPhone || '01700000000',
        fatherNameBn: row.fatherNameBn || 'অভিভাবক',
        motherNameBn: row.motherNameBn || 'অভিভাবক',
        homeAddressBn: 'কুষ্টিয়া',
        currentStatus: 'in_class',
        authorizedPickups: [
          {
            id: `p-${id}`,
            nameBn: row.fatherNameBn || 'অভিভাবক',
            relationBn: 'পিতা',
            phone: row.emergencyPhone || '01700000000',
            isPrimary: true,
          },
        ],
        avatarColor: colors[index % colors.length],
        academicYear,
        admissionDate: new Date().toISOString().slice(0, 10),
      };
      onAddStudent(newStudent);
    });

    onSuccessMessage(
      `🎉 ${toBengaliNumber(validRows.length)} জন নতুন শিক্ষার্থী সফলভাবে বাল্ক ভর্তি করা হয়েছে!`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg">বাল্ক শিক্ষার্থী ভর্তি (Bulk Admission)</h3>
              <p className="text-xs text-emerald-100">
                একসাথে একাধিক শিক্ষার্থী টাইপ করে অথবা CSV/Excel ফাইল থেকে ভর্তি করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/15 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('grid')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'grid' ? 'bg-emerald-700 text-white' : 'text-slate-600'
              }`}
            >
              স্প্রেডশিট গ্রিড এন্ট্রি ({validRows.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('csv')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'csv' ? 'bg-emerald-700 text-white' : 'text-slate-600'
              }`}
            >
              CSV / Excel ইমপোর্ট
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> স্যাম্পল CSV ডাউনলোড
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-auto flex-1">
          {mode === 'csv' ? (
            <div className="max-w-lg mx-auto py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-black text-slate-900">CSV ফাইল আপলোড করুন</h4>
                <p className="text-xs text-slate-500 mt-1">
                  স্যাম্পল CSV ডাউনলোড করে Excel-এ পূরণ করুন এবং এখানে আপলোড করুন।
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs font-black cursor-pointer shadow-sm">
                <Upload className="w-4 h-4" />
                <span>CSV ফাইল নির্বাচন করুন</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>
              {csvError && (
                <p className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
                  {csvError}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold">
                    <tr>
                      <th className="px-2.5 py-2 text-left">#</th>
                      <th className="px-2.5 py-2 text-left">নাম (বাংলা) *</th>
                      <th className="px-2.5 py-2 text-left">নাম (ইংরেজি)</th>
                      <th className="px-2.5 py-2 text-left">শ্রেণি</th>
                      <th className="px-2.5 py-2 text-left">শাখা</th>
                      <th className="px-2.5 py-2 text-left w-16">রোল</th>
                      <th className="px-2.5 py-2 text-left">লিঙ্গ</th>
                      <th className="px-2.5 py-2 text-left">পিতার নাম</th>
                      <th className="px-2.5 py-2 text-left">মোবাইল</th>
                      <th className="px-2.5 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-2.5 py-2 font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            placeholder="যেমন: রাফি আহমেদ"
                            value={row.nameBn}
                            onChange={(e) => updateRow(idx, 'nameBn', e.target.value)}
                            className="w-full min-w-[130px] px-2 py-1.5 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            placeholder="Rafi Ahmed"
                            value={row.nameEn}
                            onChange={(e) => updateRow(idx, 'nameEn', e.target.value)}
                            className="w-full min-w-[110px] px-2 py-1.5 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <select
                            value={row.className}
                            onChange={(e) => updateRow(idx, 'className', e.target.value)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                          >
                            {CLASS_ORDER.map((c) => (
                              <option key={c} value={c}>
                                {getSchoolClassNameBn(c)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.section}
                            onChange={(e) => updateRow(idx, 'section', e.target.value)}
                            className="w-20 px-2 py-1.5 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.rollNo}
                            onChange={(e) => updateRow(idx, 'rollNo', e.target.value)}
                            className="w-14 px-2 py-1.5 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <select
                            value={row.gender}
                            onChange={(e) => updateRow(idx, 'gender', e.target.value)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="male">ছেলে</option>
                            <option value="female">মেয়ে</option>
                          </select>
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            placeholder="পিতার নাম"
                            value={row.fatherNameBn}
                            onChange={(e) => updateRow(idx, 'fatherNameBn', e.target.value)}
                            className="w-full min-w-[110px] px-2 py-1.5 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            placeholder="017..."
                            value={row.emergencyPhone}
                            onChange={(e) => updateRow(idx, 'emergencyPhone', e.target.value)}
                            className="w-full min-w-[100px] px-2 py-1.5 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          {rows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeRow(idx)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={addRow}
                className="px-3.5 py-2 rounded-xl border border-dashed border-emerald-400 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> নতুন সারি যোগ করুন
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600">
            ভর্তির জন্য প্রস্তুত: <strong className="text-emerald-700">{toBengaliNumber(validRows.length)} জন</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={handleSaveAll}
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" /> সবাইকে ভর্তি করুন ({toBengaliNumber(validRows.length)})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
