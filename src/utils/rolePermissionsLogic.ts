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
  { id: 'students', labelBn: 'শিক্ষার্থী তালিকা ও প্রমোশন', categoryBn: 'শিক্ষার্থী' },
  { id: 'admissions', labelBn: 'অনলাইন ভর্তি আবেদন', categoryBn: 'শিক্ষার্থী' },
  { id: 'idcards', labelBn: 'আইডি কার্ড, টিসি ও প্রশংসাপত্র', categoryBn: 'শিক্ষার্থী' },
  { id: 'health', labelBn: 'স্বাস্থ্য ও অ্যালার্জি', categoryBn: 'শিক্ষার্থী' },
  { id: 'staff', labelBn: 'শিক্ষক ও স্টাফ ব্যবস্থাপনা', categoryBn: 'স্টাফ' },
  { id: 'routine', labelBn: 'ক্লাস রুটিন', categoryBn: 'একাডেমিক' },
  { id: 'homework', labelBn: 'হোমওয়ার্ক ও চেকলিস্ট', categoryBn: 'একাডেমিক' },
  { id: 'calendar', labelBn: 'অ্যাকাডেমিক ক্যালেন্ডার', categoryBn: 'একাডেমিক' },
  { id: 'results', labelBn: 'ফলাফল ও মার্কশিট', categoryBn: 'একাডেমিক' },
  { id: 'skills', labelBn: 'স্কিল মূল্যায়ন', categoryBn: 'একাডেমিক' },
  { id: 'gallery', labelBn: 'কালচারাল গ্যালারি', categoryBn: 'একাডেমিক' },
  { id: 'attendance', labelBn: 'দৈনিক হাজিরা', categoryBn: 'পরিচালনা' },
  { id: 'biometric', labelBn: 'বায়োমেট্রিক হাজিরা', categoryBn: 'পরিচালনা' },
  { id: 'pickup', labelBn: 'গেট-পাস ও পিকআপ', categoryBn: 'পরিচালনা' },
  { id: 'diary', labelBn: 'ডিজিটাল ডায়েরি', categoryBn: 'পরিচালনা' },
  { id: 'messages', labelBn: 'চ্যাট হাব', categoryBn: 'যোগাযোগ' },
  { id: 'notices', labelBn: 'নোটিশ বোর্ড', categoryBn: 'যোগাযোগ' },
  { id: 'fees', labelBn: 'বেতন, ফি ও ভাউচার', categoryBn: 'হিসাব' },
  { id: 'inventory', labelBn: 'স্কুল অ্যাসেট ও উপকরণ', categoryBn: 'হিসাব' },
  { id: 'workspace', labelBn: 'গুগল ড্রাইভ ও ক্লাউড', categoryBn: 'হিসাব' },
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
