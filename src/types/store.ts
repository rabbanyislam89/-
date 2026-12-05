export type AppCategory = string;

export type AppAccent = 'indigo' | 'teal' | 'emerald' | 'amber' | 'rose' | 'slate';

export type AppIconKey = 'sparkles' | 'target' | 'book' | 'briefcase' | 'zap' | 'layers';

export type StoreThemeColor = 'indigo' | 'teal' | 'emerald' | 'blue' | 'rose' | 'slate';

export type StoreThemeMode = 'system' | 'light' | 'dark';

export type CardColumnsMode = 'auto' | '2' | '3';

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

export interface HowStepItem {
  title: string;
  description: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface StoreSettings {
  brandName: string;
  logoUrl: string;
  themeColor: StoreThemeColor;
  defaultThemeMode: StoreThemeMode;
  cardColumns: CardColumnsMode;
  announcementText: string;
  showHeroSection: boolean;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  heroImageUrl: string;
  appsSectionTitle: string;
  appsSectionSubtitle: string;
  showHowItWorksTab: boolean;
  howTitle: string;
  howSubtitle: string;
  howSteps: HowStepItem[];
  showFaqTab: boolean;
  faqTitle: string;
  faqSubtitle: string;
  faqs: FaqItem[];
  supportTitle: string;
  supportSubtitle: string;
  whatsappNumber: string;
  supportEmail: string;
  footerText: string;
}

export const DEFAULT_HOW_STEPS: HowStepItem[] = [
  {
    title: '১. দোকান থেকে অ্যাপ খুলুন',
    description:
      'দোকানে থাকা পছন্দের অ্যাপের "অ্যাপ খুলুন" বাটনে ক্লিক করে সরাসরি অ্যাপের ওয়েব ঠিকানায় প্রবেশ করুন।',
  },
  {
    title: '২. লগইন করে ফ্রি ক্রেডিট পান',
    description:
      'অ্যাপের ভেতরে লগইন বা অ্যাকাউন্ট খুললেই শুরুতে ফ্রি ক্রেডিট পাবেন, যাতে ব্যবহার করে যাচাই করতে পারেন।',
  },
  {
    title: '৩. ক্রেডিট শেষ হলে অ্যাপেই কিনুন',
    description:
      'ফ্রি ক্রেডিট শেষ হয়ে গেলে ওই অ্যাপের ভেতর থেকেই নিজের প্রয়োজনমতো ক্রেডিট কিনে ব্যবহার চালিয়ে যান।',
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    q: 'এই ওয়েবসাইটে কি কোনো টাকা বা পেমেন্ট দিতে হবে?',
    a: 'না, এই ওয়েবসাইটে কোনো পেমেন্ট নেওয়া হয় না। এটি শুধু অ্যাপগুলোর দোকান বা ঠিকানা। আপনি পছন্দের অ্যাপে ঢুকে লগইন করলেই শুরুতে ফ্রি ক্রেডিট পাবেন।',
  },
  {
    q: 'ফ্রি ক্রেডিট শেষ হলে কীভাবে ব্যবহার করব?',
    a: 'আপনি যে অ্যাপটি ব্যবহার করছেন, সেই অ্যাপের ভেতর থেকেই ক্রেডিট কিনতে বা টপ-আপ করতে পারবেন। কোনো মাসিক সাবস্ক্রিপশনের ঝামেলা নেই।',
  },
  {
    q: 'অ্যাপ ব্যবহারের জন্য কি আলাদাভাবে লগইন করতে হবে?',
    a: 'হ্যাঁ, প্রতিটি অ্যাপের ভেতর আপনার নিজস্ব অ্যাকাউন্ট থাকবে, যাতে আপনার ফ্রি ক্রেডিট ও কাজের ইতিহাস নিরাপদ থাকে।',
  },
  {
    q: 'মোবাইল ও কম্পিউটার দুটোতেই কি অ্যাপ চালানো যাবে?',
    a: 'অবশ্যই। যেকোনো আধুনিক মোবাইল ব্রাউজার বা কম্পিউটার থেকে সরাসরি ওয়েব অ্যাপের মতোই সহজে ব্যবহার করতে পারবেন এবং এই দোকানটিও হোম স্ক্রিনে ইনস্টল করতে পারবেন।',
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: 'Easysolve',
  logoUrl: '',
  themeColor: 'indigo',
  defaultThemeMode: 'system',
  cardColumns: 'auto',
  announcementText: '',
  showHeroSection: true,
  heroKicker: 'ওয়েবসাইটে কোনো পেমেন্ট নেই · প্রতিটি অ্যাপে লগইনেই ফ্রি ক্রেডিট',
  heroTitle: 'সময় বাঁচান, প্রস্তুতি হোক গোছানো',
  heroSubtitle:
    'চাকরির প্রার্থী, শিক্ষার্থী ও ছোট ব্যবসায়ীদের জন্য আমাদের ডিজিটাল অ্যাপ। পছন্দের অ্যাপ খুলে লগইন করলেই ফ্রি ক্রেডিট পাবেন—ক্রেডিট শেষ হলে অ্যাপের ভেতর থেকেই কিনতে পারবেন।',
  heroPrimaryCtaLabel: '',
  heroSecondaryCtaLabel: 'কীভাবে কাজ করে?',
  heroImageUrl: '',
  appsSectionTitle: 'আমাদের অ্যাপসমূহ',
  appsSectionSubtitle: 'যেকোনো অ্যাপ ওপেন করে ফ্রি ক্রেডিটে ব্যবহার শুরু করুন',
  showHowItWorksTab: true,
  howTitle: 'কীভাবে কাজ করে (ক্রেডিট সিস্টেম)',
  howSubtitle:
    'ওয়েবসাইটে কোনো পেমেন্ট বা মাসিক সাবস্ক্রিপশন নেই। প্রতিটি অ্যাপের ভেতর ক্রেডিট সিস্টেমে কাজ হয়।',
  howSteps: DEFAULT_HOW_STEPS,
  showFaqTab: true,
  faqTitle: 'সচরাচর জিজ্ঞাসিত প্রশ্ন',
  faqSubtitle: 'অ্যাপ ও ক্রেডিট ব্যবহার নিয়ে সাধারণ প্রশ্নগুলোর উত্তর।',
  faqs: DEFAULT_FAQS,
  supportTitle: 'সহায়তা বা জিজ্ঞাসা আছে?',
  supportSubtitle: 'আমাদের সাথে সরাসরি যোগাযোগ করতে পারেন।',
  whatsappNumber: '',
  supportEmail: '',
  footerText: '© ২০২৬ Easysolve — ডিজিটাল অ্যাপ স্টোর',
};

const VALID_THEME_COLORS: StoreThemeColor[] = ['indigo', 'teal', 'emerald', 'blue', 'rose', 'slate'];
const VALID_THEME_MODES: StoreThemeMode[] = ['system', 'light', 'dark'];
const VALID_CARD_COLUMNS: CardColumnsMode[] = ['auto', '2', '3'];

export function mergeStoreSettings(raw: Record<string, unknown> | undefined): StoreSettings {
  if (!raw) return DEFAULT_STORE_SETTINGS;

  const themeColor = VALID_THEME_COLORS.includes(raw.themeColor as StoreThemeColor)
    ? (raw.themeColor as StoreThemeColor)
    : DEFAULT_STORE_SETTINGS.themeColor;

  const defaultThemeMode = VALID_THEME_MODES.includes(raw.defaultThemeMode as StoreThemeMode)
    ? (raw.defaultThemeMode as StoreThemeMode)
    : DEFAULT_STORE_SETTINGS.defaultThemeMode;

  const cardColumns = VALID_CARD_COLUMNS.includes(raw.cardColumns as CardColumnsMode)
    ? (raw.cardColumns as CardColumnsMode)
    : DEFAULT_STORE_SETTINGS.cardColumns;

  const parsedSteps: HowStepItem[] = Array.isArray(raw.howSteps)
    ? raw.howSteps
        .filter(
          (item): item is { title: string; description: string } =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as { title?: unknown }).title === 'string' &&
            typeof (item as { description?: unknown }).description === 'string'
        )
        .slice(0, 6)
    : DEFAULT_STORE_SETTINGS.howSteps;

  const parsedFaqs: FaqItem[] = Array.isArray(raw.faqs)
    ? raw.faqs
        .filter(
          (item): item is { q: string; a: string } =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as { q?: unknown }).q === 'string' &&
            typeof (item as { a?: unknown }).a === 'string'
        )
        .slice(0, 12)
    : DEFAULT_STORE_SETTINGS.faqs;

  return {
    brandName:
      typeof raw.brandName === 'string' && raw.brandName.trim()
        ? raw.brandName
        : DEFAULT_STORE_SETTINGS.brandName,
    logoUrl: typeof raw.logoUrl === 'string' ? raw.logoUrl : DEFAULT_STORE_SETTINGS.logoUrl,
    themeColor,
    defaultThemeMode,
    cardColumns,
    announcementText:
      typeof raw.announcementText === 'string'
        ? raw.announcementText
        : DEFAULT_STORE_SETTINGS.announcementText,
    showHeroSection:
      typeof raw.showHeroSection === 'boolean'
        ? raw.showHeroSection
        : DEFAULT_STORE_SETTINGS.showHeroSection,
    heroKicker:
      typeof raw.heroKicker === 'string' ? raw.heroKicker : DEFAULT_STORE_SETTINGS.heroKicker,
    heroTitle:
      typeof raw.heroTitle === 'string' && raw.heroTitle.trim()
        ? raw.heroTitle
        : DEFAULT_STORE_SETTINGS.heroTitle,
    heroSubtitle:
      typeof raw.heroSubtitle === 'string'
        ? raw.heroSubtitle
        : DEFAULT_STORE_SETTINGS.heroSubtitle,
    heroPrimaryCtaLabel:
      typeof raw.heroPrimaryCtaLabel === 'string'
        ? raw.heroPrimaryCtaLabel
        : DEFAULT_STORE_SETTINGS.heroPrimaryCtaLabel,
    heroSecondaryCtaLabel:
      typeof raw.heroSecondaryCtaLabel === 'string'
        ? raw.heroSecondaryCtaLabel
        : DEFAULT_STORE_SETTINGS.heroSecondaryCtaLabel,
    heroImageUrl:
      typeof raw.heroImageUrl === 'string'
        ? raw.heroImageUrl
        : DEFAULT_STORE_SETTINGS.heroImageUrl,
    appsSectionTitle:
      typeof raw.appsSectionTitle === 'string' && raw.appsSectionTitle.trim()
        ? raw.appsSectionTitle
        : DEFAULT_STORE_SETTINGS.appsSectionTitle,
    appsSectionSubtitle:
      typeof raw.appsSectionSubtitle === 'string'
        ? raw.appsSectionSubtitle
        : DEFAULT_STORE_SETTINGS.appsSectionSubtitle,
    showHowItWorksTab:
      typeof raw.showHowItWorksTab === 'boolean'
        ? raw.showHowItWorksTab
        : DEFAULT_STORE_SETTINGS.showHowItWorksTab,
    howTitle:
      typeof raw.howTitle === 'string' && raw.howTitle.trim()
        ? raw.howTitle
        : DEFAULT_STORE_SETTINGS.howTitle,
    howSubtitle:
      typeof raw.howSubtitle === 'string' ? raw.howSubtitle : DEFAULT_STORE_SETTINGS.howSubtitle,
    howSteps: parsedSteps,
    showFaqTab:
      typeof raw.showFaqTab === 'boolean' ? raw.showFaqTab : DEFAULT_STORE_SETTINGS.showFaqTab,
    faqTitle:
      typeof raw.faqTitle === 'string' && raw.faqTitle.trim()
        ? raw.faqTitle
        : DEFAULT_STORE_SETTINGS.faqTitle,
    faqSubtitle:
      typeof raw.faqSubtitle === 'string' ? raw.faqSubtitle : DEFAULT_STORE_SETTINGS.faqSubtitle,
    faqs: parsedFaqs,
    supportTitle:
      typeof raw.supportTitle === 'string' && raw.supportTitle.trim()
        ? raw.supportTitle
        : DEFAULT_STORE_SETTINGS.supportTitle,
    supportSubtitle:
      typeof raw.supportSubtitle === 'string'
        ? raw.supportSubtitle
        : DEFAULT_STORE_SETTINGS.supportSubtitle,
    whatsappNumber:
      typeof raw.whatsappNumber === 'string'
        ? raw.whatsappNumber
        : DEFAULT_STORE_SETTINGS.whatsappNumber,
    supportEmail:
      typeof raw.supportEmail === 'string' ? raw.supportEmail : DEFAULT_STORE_SETTINGS.supportEmail,
    footerText:
      typeof raw.footerText === 'string' && raw.footerText.trim()
        ? raw.footerText
        : DEFAULT_STORE_SETTINGS.footerText,
  };
}
