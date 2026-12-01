import React, { useState, useEffect } from 'react';
import { UserRole } from '../../types/school';
import {
  CONFIGURABLE_ROLES,
  PORTAL_MODULES_CATALOG,
  DEFAULT_ROLE_MODULES,
  getAllRolePermissionsMap,
  saveRoleAllowedModules,
  resetRoleAllowedModules,
} from '../../utils/rolePermissionsLogic';
import { toBengaliNumber } from '../../utils/schoolLogic';
import {
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  Lock,
  Sparkles,
  Check,
} from 'lucide-react';

export const RoleModulePermissionsCard: React.FC<{ isSuperAdmin: boolean }> = ({
  isSuperAdmin,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('teacher');
  const [permissionsMap, setPermissionsMap] = useState<Record<string, string[]>>(() =>
    getAllRolePermissionsMap()
  );
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    setPermissionsMap(getAllRolePermissionsMap());
  }, []);

  if (!isSuperAdmin) return null;

  const activeModules = permissionsMap[selectedRole] || DEFAULT_ROLE_MODULES[selectedRole] || ['overview'];

  const toggleModule = (modId: string) => {
    if (modId === 'overview') return; // Overview always enabled
    setPermissionsMap((prev) => {
      const current = prev[selectedRole] || DEFAULT_ROLE_MODULES[selectedRole] || ['overview'];
      const next = current.includes(modId)
        ? current.filter((m) => m !== modId)
        : [...current, modId];
      return { ...prev, [selectedRole]: next };
    });
  };

  const applyPreset = (preset: 'all' | 'academic' | 'finance' | 'default') => {
    let next: string[] = [];
    if (preset === 'all') {
      next = PORTAL_MODULES_CATALOG.map((m) => m.id);
    } else if (preset === 'academic') {
      next = ['overview', 'students', 'routine', 'homework', 'calendar', 'results', 'skills', 'attendance', 'diary', 'notices'];
    } else if (preset === 'finance') {
      next = ['overview', 'students', 'admissions', 'fees', 'inventory', 'staff', 'notices'];
    } else {
      next = DEFAULT_ROLE_MODULES[selectedRole] || ['overview'];
    }
    setPermissionsMap((prev) => ({ ...prev, [selectedRole]: next }));
  };

  const handleSave = () => {
    saveRoleAllowedModules(selectedRole, activeModules);
    const roleLabel =
      CONFIGURABLE_ROLES.find((r) => r.role === selectedRole)?.labelBn || selectedRole;
    setSavedToast(`✓ "${roleLabel}" রোলের মডিউল পারমিশন সফলভাবে সংরক্ষিত হয়েছে!`);
    setTimeout(() => setSavedToast(null), 4000);
  };

  const handleReset = () => {
    resetRoleAllowedModules(selectedRole);
    setPermissionsMap(getAllRolePermissionsMap());
    setSavedToast('↺ এই রোলের পারমিশন ডিফল্ট অবস্থায় ফিরিয়ে আনা হয়েছে।');
    setTimeout(() => setSavedToast(null), 4000);
  };

  const categories = Array.from(new Set(PORTAL_MODULES_CATALOG.map((m) => m.categoryBn)));

  return (
    <div className="bg-white rounded-3xl border border-indigo-200 shadow-xs p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-700 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black text-indigo-700 uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>গ্রানুলার অ্যাক্সেস কন্ট্রোল</span>
            </div>
            <h3 className="text-lg font-black text-slate-900">
              রোল ও মডিউল পারমিশন ম্যাট্রিক্স
            </h3>
            <p className="text-xs text-slate-500">
              শিক্ষক, হিসাবরক্ষক, প্রিন্সিপাল বা অভিভাবক পোর্টালে কোন কোন মডিউল দেখা যাবে তা নিয়ন্ত্রণ করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> ডিফল্ট রিসেট
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Check className="w-4 h-4" /> পারমিশন সেভ করুন
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Role Selector + Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-1">রোল নির্বাচন:</span>
          {CONFIGURABLE_ROLES.map((r) => (
            <button
              key={r.role}
              type="button"
              onClick={() => setSelectedRole(r.role)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedRole === r.role
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {r.labelBn}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 mr-1">দ্রুত প্রিসেট:</span>
          <button
            type="button"
            onClick={() => applyPreset('all')}
            className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold hover:bg-emerald-200 cursor-pointer"
          >
            সব চালু
          </button>
          <button
            type="button"
            onClick={() => applyPreset('academic')}
            className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 text-[11px] font-bold hover:bg-sky-200 cursor-pointer"
          >
            শুধু একাডেমিক
          </button>
          <button
            type="button"
            onClick={() => applyPreset('finance')}
            className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-bold hover:bg-amber-200 cursor-pointer"
          >
            হিসাব ও অফিস
          </button>
        </div>
      </div>

      {/* Module Checkboxes Grouped by Category */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const items = PORTAL_MODULES_CATALOG.filter((m) => m.categoryBn === cat);
          return (
            <div
              key={cat}
              className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/40"
            >
              <h4 className="text-xs font-black text-slate-800 border-b border-slate-200 pb-1.5">
                {cat}
              </h4>
              <div className="space-y-1.5">
                {items.map((mod) => {
                  const checked = activeModules.includes(mod.id);
                  const isLocked = mod.id === 'overview';
                  return (
                    <label
                      key={mod.id}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition ${
                        isLocked
                          ? 'opacity-70 cursor-not-allowed bg-slate-100'
                          : checked
                          ? 'bg-indigo-50 text-indigo-950 font-bold cursor-pointer'
                          : 'hover:bg-slate-100 text-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isLocked}
                          onChange={() => toggleModule(mod.id)}
                          className="rounded border-slate-300 text-indigo-700"
                        />
                        <span>{mod.labelBn}</span>
                      </div>
                      {isLocked && <Lock className="w-3 h-3 text-slate-400" />}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-[11px] text-slate-500 font-semibold flex items-center justify-between pt-2 border-t border-slate-100">
        <span>
          সক্রিয় মডিউল: <strong className="text-indigo-700">{toBengaliNumber(activeModules.length)}</strong> /{' '}
          {toBengaliNumber(PORTAL_MODULES_CATALOG.length)} টি
        </span>
        <span>* Super Admin সর্বদা সকল মডিউলে পূর্ণ অ্যাক্সেস পাবেন</span>
      </div>
    </div>
  );
};
