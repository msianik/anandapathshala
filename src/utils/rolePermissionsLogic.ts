import { UserRole } from '../types/school';

export const ROLE_MODULE_PERMISSIONS_KEY = 'ananda_role_module_permissions_v1';
export const ROLE_PERMISSIONS_CHANGE_EVENT = 'ananda_role_permissions_changed';

export interface ModulePermissionMeta {
  id: string;
  labelBn: string;
  categoryBn: string;
}

export const PORTAL_MODULES_CATALOG: ModulePermissionMeta[] = [
  { id: 'overview', labelBn: 'হোম ড্যাশবোর্ড', categoryBn: 'সাধারণ' },
  { id: 'students', labelBn: 'শিক্ষার্থী, প্রমোশন ও বাল্ক ভর্তি', categoryBn: 'শিক্ষার্থী' },
  { id: 'idcards', labelBn: 'কার্ড ও সার্টিফিকেট (ID/Admit/TC)', categoryBn: 'শিক্ষার্থী' },
  { id: 'staff', labelBn: 'শিক্ষক ও স্টাফ ডিরেক্টরি', categoryBn: 'স্টাফ' },
  { id: 'routine', labelBn: 'ক্লাস রুটিন', categoryBn: 'একাডেমিক' },
  { id: 'results', labelBn: 'ফলাফল ও মার্কশিট', categoryBn: 'একাডেমিক' },
  { id: 'diary', labelBn: 'ডায়েরি ও হোমওয়ার্ক', categoryBn: 'একাডেমিক' },
  { id: 'attendance', labelBn: 'হাজিরা, বায়োমেট্রিক ও ছুটি', categoryBn: 'পরিচালনা' },
  { id: 'notices', labelBn: 'নোটিশ, ব্রডকাস্ট ও SMS হাব', categoryBn: 'যোগাযোগ' },
  { id: 'fees', labelBn: 'হিসাব, ফি, ক্যাশবুক ও পে-রোল', categoryBn: 'হিসাব' },
];

export const CONFIGURABLE_ROLES: { role: UserRole; labelBn: string }[] = [
  { role: 'teacher', labelBn: 'শিক্ষক (Teacher)' },
  { role: 'accountant', labelBn: 'হিসাবরক্ষক (Accountant)' },
  { role: 'principal', labelBn: 'প্রিন্সিপাল (Principal)' },
  { role: 'director', labelBn: 'পরিচালক (Director)' },
  { role: 'gate_security', labelBn: 'গেট নিরাপত্তা (Gate Security)' },
  { role: 'parent', labelBn: 'অভিভাবক (Parent)' },
  { role: 'admin', labelBn: 'অ্যাডমিন (Admin)' },
];

export const DEFAULT_ROLE_MODULES: Record<string, string[]> = {
  super_admin: PORTAL_MODULES_CATALOG.map((m) => m.id),
  admin: PORTAL_MODULES_CATALOG.map((m) => m.id),
  principal: PORTAL_MODULES_CATALOG.map((m) => m.id),
  director: PORTAL_MODULES_CATALOG.map((m) => m.id),
  teacher: [
    'overview',
    'students',
    'idcards',
    'health',
    'routine',
    'homework',
    'calendar',
    'results',
    'skills',
    'gallery',
    'attendance',
    'staff',
    'pickup',
    'diary',
    'messages',
    'notices',
  ],
  accountant: [
    'overview',
    'students',
    'admissions',
    'fees',
    'inventory',
    'staff',
    'notices',
    'messages',
  ],
  gate_security: ['overview', 'pickup', 'attendance', 'idcards', 'notices'],
  parent: [
    'overview',
    'routine',
    'homework',
    'calendar',
    'results',
    'diary',
    'fees',
    'pickup',
    'messages',
    'notices',
    'gallery',
  ],
};

export function getAllRolePermissionsMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(ROLE_MODULE_PERMISSIONS_KEY);
    if (!raw) return { ...DEFAULT_ROLE_MODULES };
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    return { ...DEFAULT_ROLE_MODULES, ...parsed };
  } catch {
    return { ...DEFAULT_ROLE_MODULES };
  }
}

export function getCustomRoleAllowedModules(role: string): string[] | null {
  if (role === 'super_admin') return null; // Super Admin always has unrestricted access
  try {
    const raw = localStorage.getItem(ROLE_MODULE_PERMISSIONS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    if (Array.isArray(parsed[role])) {
      return parsed[role];
    }
    return null;
  } catch {
    return null;
  }
}

export function saveRoleAllowedModules(role: UserRole, modules: string[]): void {
  const current = getAllRolePermissionsMap();
  current[role] = Array.from(new Set(['overview', ...modules]));
  localStorage.setItem(ROLE_MODULE_PERMISSIONS_KEY, JSON.stringify(current));
  window.dispatchEvent(new CustomEvent(ROLE_PERMISSIONS_CHANGE_EVENT, { detail: { role } }));
}

export function resetRoleAllowedModules(role?: UserRole): void {
  if (!role) {
    localStorage.removeItem(ROLE_MODULE_PERMISSIONS_KEY);
  } else {
    const current = getAllRolePermissionsMap();
    current[role] = DEFAULT_ROLE_MODULES[role] || ['overview'];
    localStorage.setItem(ROLE_MODULE_PERMISSIONS_KEY, JSON.stringify(current));
  }
  window.dispatchEvent(new CustomEvent(ROLE_PERMISSIONS_CHANGE_EVENT));
}
