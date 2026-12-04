export type AppCategory = 'সব' | 'ব্যবসা' | 'শিক্ষা' | 'স্বাস্থ্য' | 'টুলস';

export type AppPlatform = 'PWA ওয়েব অ্যাপ' | 'Android APK + Web' | 'iOS ও Android PWA';

export type AppAccent = 'emerald' | 'blue' | 'amber' | 'rose' | 'slate' | 'indigo';

export interface AppItem {
  id: string;
  name: string;
  developer: string;
  category: Exclude<AppCategory, 'সব'>;
  tagline: string;
  description: string;
  version: string;
  size: string;
  rating: number;
  downloads: string;
  platform: AppPlatform;
  launchUrl: string;
  iconUrl?: string;
  accent: AppAccent;
  features: string[];
  updatedAt: string;
  isCustom?: boolean;
}
