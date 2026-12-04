export type AppCategory = 'এআই টুলস' | 'চাকরির প্রস্তুতি' | 'পিডিএফ ও নোট' | 'ব্যবসা';

export type AppAccent = 'indigo' | 'teal' | 'emerald' | 'amber' | 'rose' | 'slate';

export type AppIconKey = 'sparkles' | 'target' | 'book' | 'briefcase' | 'zap' | 'layers';

export interface StoreApp {
  id: string;
  name: string;
  category: AppCategory;
  badge: string;
  tagline: string;
  description: string;
  freeCreditNote: string;
  features: string[];
  screenshotUrl: string;
  launchUrl: string;
  accent: AppAccent;
  iconKey: AppIconKey;
  published: boolean;
  ownerId: string;
  isSeedPlaceholder?: boolean;
}

export interface StoreSettings {
  whatsappNumber: string;
  supportEmail: string;
}
