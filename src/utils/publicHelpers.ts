import { CommitteeDirector, SchoolClass } from '../types/school';
import { MANAGEMENT_COMMITTEE } from '../data/mockData';

export interface SchoolClassDefinition {
  id: SchoolClass;
  nameBn: string;
  fullNameBn: string;
  nameEn: string;
  ageRangeBn: string;
  descriptionBn?: string;
  color: string;
  badgeBg: string;
}

export const ALL_SCHOOL_CLASSES: SchoolClassDefinition[] = [
  {
    id: 'HateKhori',
    nameBn: 'হাতেখড়ি',
    fullNameBn: 'হাতেখড়ি (Pre-Play)',
    nameEn: 'Pre-Play',
    ageRangeBn: '২.৫+ বছর',
    descriptionBn: 'রঙের সাথে পরিচয়, সেন্সরি অ্যাক্টিভিটি, হাততালি ছড়া ও জড়িয়ে থাকার মায়াময় পরিবেশ',
    color: 'border-pink-400 bg-pink-50/50',
    badgeBg: 'bg-pink-600',
  },
  {
    id: 'Play',
    nameBn: 'প্লে',
    fullNameBn: 'প্লে (Play)',
    nameEn: 'Play',
    ageRangeBn: '৩+ বছর',
    descriptionBn: 'বর্ণমালা ও সুরের পরিচয়, রঙিন কাগজের ক্রাফট, ক্লে প্লে ও সামাজিক মেলামেশা',
    color: 'border-emerald-400 bg-emerald-50/50',
    badgeBg: 'bg-emerald-600',
  },
  {
    id: 'Nursery',
    nameBn: 'নার্সারি',
    fullNameBn: 'নার্সারি (Nursery)',
    nameEn: 'Nursery',
    ageRangeBn: '৪+ বছর',
    descriptionBn: 'বাংলা ও ইংরেজি বর্ণ স্পষ্ট চেনা, ড্রয়িং ও সংখ্যা মেলানো ওয়ার্কশিট',
    color: 'border-teal-400 bg-teal-50/50',
    badgeBg: 'bg-teal-600',
  },
  {
    id: 'KG',
    nameBn: 'কেজি',
    fullNameBn: 'কেজি (KG)',
    nameEn: 'KG',
    ageRangeBn: '৫+ বছর',
    descriptionBn: 'ধ্বনি উচ্চারণ Phonics, গণনা, পরিবেশ ও স্বতঃস্ফূর্ত গল্প বলা',
    color: 'border-amber-400 bg-amber-50/50',
    badgeBg: 'bg-amber-600',
  },
  {
    id: 'Class-1',
    nameBn: 'ওয়ান',
    fullNameBn: 'ওয়ান (Class 1)',
    nameEn: 'Class 1',
    ageRangeBn: '৬+ বছর',
    descriptionBn: 'সহজ বাক্য গঠন, অনর্গল রিডিং, প্রাথমিক গণিত ও বিজ্ঞান কৌতূহল',
    color: 'border-indigo-400 bg-indigo-50/50',
    badgeBg: 'bg-indigo-600',
  },
  {
    id: 'Class-2',
    nameBn: 'টু',
    fullNameBn: 'টু (Class 2)',
    nameEn: 'Class 2',
    ageRangeBn: '৭+ বছর',
    descriptionBn: 'পরিশীলিত হস্তলিপি, কৌতূহলী গণিত সমাধান, দ্বিভাষিক ভাষা চর্চা ও নেতৃত্ব বিকাশ',
    color: 'border-purple-400 bg-purple-50/50',
    badgeBg: 'bg-purple-600',
  },
];

export function sanitizeDirectorsList(rawList?: any[]): CommitteeDirector[] {
  const officialMap = new Map<string, CommitteeDirector>();
  for (const dir of MANAGEMENT_COMMITTEE) {
    officialMap.set(dir.id, { ...dir });
  }

  if (Array.isArray(rawList) && rawList.length > 0) {
    for (const item of rawList) {
      if (!item) continue;
      let targetId: string | null = null;
      if (item.id === 'dir-4' || item.username === 'noman') targetId = 'dir-4';
      else if (item.id === 'dir-1' || item.username === 'adnan') targetId = 'dir-1';
      else if (item.id === 'dir-2' || item.username === 'summy') targetId = 'dir-2';
      else if (
        item.id === 'dir-3' ||
        item.username === 'mamun' ||
        item.username === 'superadmin' ||
        (item.nameBn && (item.nameBn.includes('মামুন') || item.nameBn.includes('মোস্তফা')))
      ) {
        targetId = 'dir-3';
      } else if (
        item.id === 'dir-5' ||
        item.username === 'anik' ||
        item.portalRole === 'super_admin' ||
        (item.nameBn && item.nameBn.includes('অনিক'))
      ) {
        targetId = 'dir-5';
      }

      if (targetId && officialMap.has(targetId)) {
        const defaultDir = officialMap.get(targetId)!;
        officialMap.set(targetId, {
          ...defaultDir,
          ...item,
          id: targetId,
          roleBn: defaultDir.roleBn,
          portalRole: defaultDir.portalRole,
          nameBn: defaultDir.nameBn,
          nameEn: defaultDir.nameEn,
          username: defaultDir.username,
        });
      }
    }
  }

  const sanitized = [
    officialMap.get('dir-4')!,
    officialMap.get('dir-1')!,
    officialMap.get('dir-2')!,
    officialMap.get('dir-3')!,
    officialMap.get('dir-5')!,
  ];

  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('ananda_management_directors_v10');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (
          !Array.isArray(parsed) ||
          parsed.length !== 5 ||
          parsed.some((p) => !['dir-4', 'dir-1', 'dir-2', 'dir-3', 'dir-5'].includes(p?.id))
        ) {
          localStorage.setItem('ananda_management_directors_v10', JSON.stringify(sanitized));
        }
      }
    } catch {}
  }

  return sanitized;
}
