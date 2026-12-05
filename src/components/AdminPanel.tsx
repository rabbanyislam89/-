import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  LayoutGrid,
  LogOut,
  MousePointerClick,
  Palette,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_STORE_SETTINGS,
  type AppAccent,
  type AppIconKey,
  type CardColumnsMode,
  type FaqItem,
  type HowStepItem,
  type StoreApp,
  type StoreSettings,
  type StoreThemeColor,
  type StoreThemeMode,
} from '../types/store';
import { isSafeHttpUrl, normalizeAppUrl } from '../utils/url';
import { AppVisualBadge } from './AppVisualBadge';

interface AdminPanelProps {
  onBackToStore: () => void;
  settings: StoreSettings;
}

type AdminSectionTab = 'apps' | 'design' | 'content';

const ADMIN_EMAIL = 'rabbanyislam89@gmail.com';
const PRESET_CATEGORIES = ['এআই টুলস', 'চাকরির প্রস্তুতি', 'পিডিএফ ও নোট', 'ব্যবসা'];
const ACCENTS: { value: AppAccent; label: string; dot: string }[] = [
  { value: 'indigo', label: 'ইন্ডিগো', dot: 'bg-indigo-600' },
  { value: 'teal', label: 'টিল', dot: 'bg-teal-600' },
  { value: 'emerald', label: 'সবুজ', dot: 'bg-emerald-600' },
  { value: 'amber', label: 'সোনালি', dot: 'bg-amber-600' },
  { value: 'rose', label: 'লালচে', dot: 'bg-rose-600' },
  { value: 'slate', label: 'স্লেট', dot: 'bg-slate-800' },
];
const THEME_COLORS: { value: StoreThemeColor; label: string; dot: string }[] = [
  { value: 'indigo', label: 'ইন্ডিগো', dot: 'bg-indigo-600' },
  { value: 'teal', label: 'টিল', dot: 'bg-teal-600' },
  { value: 'emerald', label: 'সবুজ', dot: 'bg-emerald-600' },
  { value: 'blue', label: 'নীল', dot: 'bg-blue-600' },
  { value: 'rose', label: 'লালচে', dot: 'bg-rose-600' },
  { value: 'slate', label: 'স্লেট', dot: 'bg-slate-900 dark:bg-slate-200' },
];
const ICONS: { value: AppIconKey; label: string }[] = [
  { value: 'sparkles', label: 'এআই / স্মার্ট' },
  { value: 'target', label: 'চাকরি / লক্ষ্য' },
  { value: 'book', label: 'বই / পিডিএফ' },
  { value: 'briefcase', label: 'ব্যবসা' },
  { value: 'zap', label: 'দ্রুত টুল' },
  { value: 'layers', label: 'প্লাটফর্ম' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBackToStore, settings }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [adminTab, setAdminTab] = useState<AdminSectionTab>('apps');
  const [apps, setApps] = useState<StoreApp[]>([]);
  const [clicksByApp, setClicksByApp] = useState<Record<string, number>>({});
  const [loadingApps, setLoadingApps] = useState(false);

  // অ্যাপ ফর্ম স্টেট
  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<StoreApp | null>(null);
  const [name, setName] = useState('');
  const [launchUrl, setLaunchUrl] = useState('https://www.');
  const [category, setCategory] = useState('এআই টুলস');
  const [badge, setBadge] = useState('লাইভ অ্যাপ');
  const [freeCreditNote, setFreeCreditNote] = useState('লগইন করলেই ফ্রি ক্রেডিট');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [accent, setAccent] = useState<AppAccent>('indigo');
  const [iconKey, setIconKey] = useState<AppIconKey>('sparkles');
  const [published, setPublished] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // স্টোরফ্রন্ট ডিজাইন ও কনটেন্ট ড্রাফট স্টেট
  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdminUser(false);
        setAuthReady(true);
        return;
      }

      if (currentUser.email === ADMIN_EMAIL && currentUser.emailVerified) {
        setIsAdminUser(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdminUser(adminDoc.exists());
      } catch {
        setIsAdminUser(false);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !isAdminUser) {
      setApps([]);
      setClicksByApp({});
      return;
    }

    setLoadingApps(true);
    const appsQuery = query(collection(db, 'apps'), orderBy('createdAt', 'desc'));
    const unsubApps = onSnapshot(
      appsQuery,
      (snapshot) => {
        const list: StoreApp[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            category: String(d.category ?? 'এআই টুলস'),
            badge: String(d.badge ?? 'লাইভ অ্যাপ'),
            tagline: String(d.tagline ?? ''),
            description: String(d.description ?? ''),
            freeCreditNote: String(d.freeCreditNote ?? 'লগইন করলেই ফ্রি ক্রেডিট'),
            features: Array.isArray(d.features) ? (d.features as string[]) : [],
            screenshotUrl: String(d.screenshotUrl ?? ''),
            launchUrl: String(d.launchUrl ?? ''),
            accent: (d.accent as AppAccent) ?? 'indigo',
            iconKey: (d.iconKey as AppIconKey) ?? 'sparkles',
            published: Boolean(d.published),
            ownerId: String(d.ownerId ?? ''),
          };
        });
        setApps(list);
        setLoadingApps(false);
      },
      (err) => {
        setLoadingApps(false);
        handleFirestoreError(err, OperationType.LIST, 'apps');
      }
    );

    const clicksQuery = collection(db, 'appClicks');
    const unsubClicks = onSnapshot(
      clicksQuery,
      (snapshot) => {
        const counts: Record<string, number> = {};
        snapshot.docs.forEach((docSnap) => {
          const appId = docSnap.data().appId;
          if (typeof appId === 'string') {
            counts[appId] = (counts[appId] ?? 0) + 1;
          }
        });
        setClicksByApp(counts);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'appClicks');
      }
    );

    return () => {
      unsubApps();
      unsubClicks();
    };
  }, [authReady, user, isAdminUser]);

  const totalClicks = useMemo(
    () => Object.values(clicksByApp).reduce((acc, n) => acc + n, 0),
    [clicksByApp]
  );

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error ? `লগইন ব্যর্থ হয়েছে: ${error.message}` : 'লগইন করা যায়নি।'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedDefaultApp = async () => {
    if (!user) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      await setDoc(doc(db, 'apps', 'easysolve-space'), {
        name: 'Easysolve',
        category: 'এআই টুলস',
        badge: 'লাইভ অ্যাপ',
        tagline: 'চাকরির প্রস্তুতি, পড়াশোনা ও দৈনন্দিন কাজের স্মার্ট এআই সমাধান।',
        description:
          'অ্যাপে ঢুকে লগইন করলেই শুরুতে ফ্রি ক্রেডিট পাবেন। ফ্রি ক্রেডিট দিয়ে পুরো অ্যাপ ব্যবহার করে দেখতে পারবেন এবং ক্রেডিট শেষ হলে অ্যাপের ভেতর থেকেই ক্রেডিট কিনতে পারবেন।',
        freeCreditNote: 'লগইন করলেই ফ্রি ক্রেডিট · শেষ হলে অ্যাপে টপ-আপ',
        features: [
          'লগইন করার সাথে সাথেই ফ্রি ক্রেডিট সুবিধা',
          'দ্রুত ও সহজ বাংলা এআই ফলাফল',
          'ক্রেডিট শেষ হলে সরাসরি অ্যাপ থেকেই কেনার সুযোগ',
        ],
        screenshotUrl: '',
        launchUrl: 'https://www.easysolve.space',
        accent: 'indigo',
        iconKey: 'sparkles',
        published: true,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusMessage('আপনার প্রথম অ্যাপ (www.easysolve.space) ডাটাবেজে যুক্ত হয়েছে!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'apps/easysolve-space');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditingApp(null);
    setName('');
    setLaunchUrl('https://www.');
    setCategory('এআই টুলস');
    setBadge('লাইভ অ্যাপ');
    setFreeCreditNote('লগইন করলেই ফ্রি ক্রেডিট');
    setTagline('');
    setDescription('');
    setFeaturesText('');
    setScreenshotUrl('');
    setAccent('indigo');
    setIconKey('sparkles');
    setPublished(true);
    setFormError(null);
  };

  const openNewForm = () => {
    resetForm();
    setAdminTab('apps');
    setFormOpen(true);
    setStatusMessage(null);
  };

  const openEditForm = (app: StoreApp) => {
    setEditingApp(app);
    setName(app.name);
    setLaunchUrl(app.launchUrl);
    setCategory(app.category);
    setBadge(app.badge);
    setFreeCreditNote(app.freeCreditNote);
    setTagline(app.tagline);
    setDescription(app.description);
    setFeaturesText(app.features.join('\n'));
    setScreenshotUrl(app.screenshotUrl);
    setAccent(app.accent);
    setIconKey(app.iconKey);
    setPublished(app.published);
    setFormError(null);
    setStatusMessage(null);
    setFormOpen(true);
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);
    setStatusMessage(null);

    const trimmedName = name.trim();
    const trimmedCategory = category.trim() || 'এআই টুলস';
    const trimmedTagline = tagline.trim();
    const trimmedDesc =
      description.trim() ||
      'অ্যাপে প্রবেশ করে লগইন করলেই শুরুতে ফ্রি ক্রেডিট পাবেন। ক্রেডিট শেষ হলে অ্যাপের ভেতর থেকেই ক্রেডিট কিনতে পারবেন।';
    const trimmedCredit = freeCreditNote.trim() || 'লগইন করলেই ফ্রি ক্রেডিট';
    const trimmedBadge = badge.trim() || 'লাইভ অ্যাপ';

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setFormError('অ্যাপের নাম ২ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।');
      return;
    }
    if (trimmedCategory.length < 2 || trimmedCategory.length > 50) {
      setFormError('ক্যাটাগরি ২ থেকে ৫০ অক্ষরের মধ্যে হতে হবে।');
      return;
    }
    if (trimmedTagline.length < 4 || trimmedTagline.length > 220) {
      setFormError('সংক্ষিপ্ত পরিচিতি ৪ থেকে ২২০ অক্ষরের মধ্যে হতে হবে।');
      return;
    }

    const normalizedLaunch = normalizeAppUrl(launchUrl);
    if (!isSafeHttpUrl(normalizedLaunch) || normalizedLaunch.length > 500) {
      setFormError('সঠিক অ্যাপ লিংক দিন (যেমন: www.easysolve.space)।');
      return;
    }

    let normalizedScreenshot = '';
    if (screenshotUrl.trim().length > 0) {
      const candidate = normalizeAppUrl(screenshotUrl);
      if (!isSafeHttpUrl(candidate) || candidate.length > 500) {
        setFormError('স্ক্রিনশট ছবির লিংক অবশ্যই সঠিক http/https URL হতে হবে।');
        return;
      }
      normalizedScreenshot = candidate;
    }

    const featuresList = featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 8)
      .map((line) => line.slice(0, 160));

    setSaving(true);
    try {
      if (editingApp) {
        await updateDoc(doc(db, 'apps', editingApp.id), {
          name: trimmedName,
          category: trimmedCategory,
          badge: trimmedBadge.slice(0, 40),
          tagline: trimmedTagline,
          description: trimmedDesc.slice(0, 2000),
          freeCreditNote: trimmedCredit.slice(0, 120),
          features: featuresList,
          screenshotUrl: normalizedScreenshot,
          launchUrl: normalizedLaunch,
          accent,
          iconKey,
          published,
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('অ্যাপের তথ্য সফলভাবে আপডেট হয়েছে।');
      } else {
        await addDoc(collection(db, 'apps'), {
          name: trimmedName,
          category: trimmedCategory,
          badge: trimmedBadge.slice(0, 40),
          tagline: trimmedTagline,
          description: trimmedDesc.slice(0, 2000),
          freeCreditNote: trimmedCredit.slice(0, 120),
          features: featuresList,
          screenshotUrl: normalizedScreenshot,
          launchUrl: normalizedLaunch,
          accent,
          iconKey,
          published,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('নতুন অ্যাপ সফলভাবে Firebase ডাটাবেজে যুক্ত হয়েছে।');
      }
      setFormOpen(false);
      resetForm();
    } catch (err) {
      handleFirestoreError(
        err,
        editingApp ? OperationType.UPDATE : OperationType.CREATE,
        editingApp ? `apps/${editingApp.id}` : 'apps'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (app: StoreApp) => {
    try {
      await updateDoc(doc(db, 'apps', app.id), {
        published: !app.published,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `apps/${app.id}`);
    }
  };

  const handleDeleteApp = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'apps', id));
      setStatusMessage('অ্যাপটি তালিকা থেকে মুছে ফেলা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `apps/${id}`);
    }
  };

  const handleSaveAllSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setStatusMessage(null);

    const brandName = draft.brandName.trim() || DEFAULT_STORE_SETTINGS.brandName;
    const heroTitle = draft.heroTitle.trim() || DEFAULT_STORE_SETTINGS.heroTitle;
    const appsSectionTitle =
      draft.appsSectionTitle.trim() || DEFAULT_STORE_SETTINGS.appsSectionTitle;
    const howTitle = draft.howTitle.trim() || DEFAULT_STORE_SETTINGS.howTitle;
    const faqTitle = draft.faqTitle.trim() || DEFAULT_STORE_SETTINGS.faqTitle;
    const supportTitle = draft.supportTitle.trim() || DEFAULT_STORE_SETTINGS.supportTitle;
    const footerText = draft.footerText.trim() || DEFAULT_STORE_SETTINGS.footerText;

    let normalizedLogo = '';
    if (draft.logoUrl.trim().length > 0) {
      const candidate = normalizeAppUrl(draft.logoUrl);
      if (!isSafeHttpUrl(candidate) || candidate.length > 500) {
        setSettingsError('লোগো ছবির লিংক অবশ্যই সঠিক http/https URL হতে হবে।');
        return;
      }
      normalizedLogo = candidate;
    }

    let normalizedHeroImage = '';
    if (draft.heroImageUrl.trim().length > 0) {
      const candidate = normalizeAppUrl(draft.heroImageUrl);
      if (!isSafeHttpUrl(candidate) || candidate.length > 500) {
        setSettingsError('হিরো ব্যানার ছবির লিংক অবশ্যই সঠিক http/https URL হতে হবে।');
        return;
      }
      normalizedHeroImage = candidate;
    }

    const cleanSteps: HowStepItem[] = draft.howSteps
      .map((item) => ({
        title: item.title.trim().slice(0, 120),
        description: item.description.trim().slice(0, 400),
      }))
      .filter((item) => item.title.length > 0 && item.description.length > 0)
      .slice(0, 6);

    const cleanFaqs: FaqItem[] = draft.faqs
      .map((item) => ({
        q: item.q.trim().slice(0, 200),
        a: item.a.trim().slice(0, 1000),
      }))
      .filter((item) => item.q.length > 0 && item.a.length > 0)
      .slice(0, 12);

    const payload: StoreSettings = {
      brandName: brandName.slice(0, 60),
      logoUrl: normalizedLogo,
      themeColor: draft.themeColor,
      defaultThemeMode: draft.defaultThemeMode,
      cardColumns: draft.cardColumns,
      announcementText: draft.announcementText.trim().slice(0, 180),
      showHeroSection: draft.showHeroSection,
      heroKicker: draft.heroKicker.trim().slice(0, 160),
      heroTitle: heroTitle.slice(0, 160),
      heroSubtitle: draft.heroSubtitle.trim().slice(0, 400),
      heroPrimaryCtaLabel: draft.heroPrimaryCtaLabel.trim().slice(0, 60),
      heroSecondaryCtaLabel: draft.heroSecondaryCtaLabel.trim().slice(0, 60),
      heroImageUrl: normalizedHeroImage,
      appsSectionTitle: appsSectionTitle.slice(0, 120),
      appsSectionSubtitle: draft.appsSectionSubtitle.trim().slice(0, 220),
      showHowItWorksTab: draft.showHowItWorksTab,
      howTitle: howTitle.slice(0, 120),
      howSubtitle: draft.howSubtitle.trim().slice(0, 300),
      howSteps: cleanSteps,
      showFaqTab: draft.showFaqTab,
      faqTitle: faqTitle.slice(0, 120),
      faqSubtitle: draft.faqSubtitle.trim().slice(0, 220),
      faqs: cleanFaqs,
      supportTitle: supportTitle.slice(0, 120),
      supportSubtitle: draft.supportSubtitle.trim().slice(0, 220),
      whatsappNumber: draft.whatsappNumber.trim().slice(0, 30),
      supportEmail: draft.supportEmail.trim().slice(0, 120),
      footerText: footerText.slice(0, 160),
    };

    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'storefront'), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      setStatusMessage('দোকানের ডিজাইন, লেখা ও সব সেটিংস লাইভে আপডেট হয়ে গেছে!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/storefront');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateStep = (index: number, field: keyof HowStepItem, value: string) => {
    setDraft((prev) => ({
      ...prev,
      howSteps: prev.howSteps.map((step, i) => (i === index ? { ...step, [field]: value } : step)),
    }));
  };

  const addStep = () => {
    if (draft.howSteps.length >= 6) return;
    setDraft((prev) => ({
      ...prev,
      howSteps: [
        ...prev.howSteps,
        {
          title: `${prev.howSteps.length + 1}. নতুন ধাপ`,
          description: 'এই ধাপে ব্যবহারকারী কী করবেন তা লিখুন।',
        },
      ],
    }));
  };

  const removeStep = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      howSteps: prev.howSteps.filter((_, i) => i !== index),
    }));
  };

  const updateFaq = (index: number, field: keyof FaqItem, value: string) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq)),
    }));
  };

  const addFaq = () => {
    if (draft.faqs.length >= 12) return;
    setDraft((prev) => ({
      ...prev,
      faqs: [...prev.faqs, { q: 'নতুন প্রশ্ন লিখুন', a: 'এখানে প্রশ্নের উত্তর লিখুন।' }],
    }));
  };

  const removeFaq = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, i) => i !== index),
    }));
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
        এডমিন সেশন যাচাই হচ্ছে...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>দোকানে ফিরে যান</span>
        </button>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                গোপন এডমিন প্যানেল
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                শুধুমাত্র অনুমোদিত এডমিন গুগল অ্যাকাউন্ট দিয়ে প্রবেশ করতে পারবেন
              </p>
            </div>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/50 p-3 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={signingIn}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <span>{signingIn ? 'লগইন হচ্ছে...' : 'Google দিয়ে এডমিন লগইন করুন'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdminUser) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 space-y-4">
        <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
          <ShieldAlert className="h-6 w-6 shrink-0" />
          <h1 className="text-lg font-bold">অনুমতি নেই</h1>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          আপনি <strong>{user.email}</strong> দিয়ে লগইন করেছেন, কিন্তু এডমিন অনুমতি শুধুমাত্র{' '}
          <strong>{ADMIN_EMAIL}</strong> অ্যাকাউন্টের জন্য সংরক্ষিত।
        </p>
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-semibold text-white dark:text-slate-900 cursor-pointer"
          >
            অন্য অ্যাকাউন্ট দিয়ে লগইন
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            দোকানে ফিরে যান
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* এডমিন হেডার বার */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>পাবলিক দোকান দেখুন</span>
          </button>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {draft.brandName || 'Easysolve'} এডমিন স্টুডিও
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            লগইন করা আছে: {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন অ্যাপ যোগ</span>
          </button>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* এডমিন অ্যানালিটিক্স সামারি */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {apps.length}টি
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">মোট যুক্ত অ্যাপ</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {apps.filter((a) => a.published).length}টি
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">দোকানে প্রকাশিত</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-2xl font-bold text-teal-600 dark:text-teal-400 tabular-nums">
            {totalClicks}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            &quot;অ্যাপ খুলুন&quot; মোট ক্লিক
          </p>
        </div>
      </div>

      {/* এডমিন সেকশন ট্যাব বার */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5">
        <button
          type="button"
          onClick={() => setAdminTab('apps')}
          className={`flex-1 min-w-[140px] min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            adminTab === 'apps'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <LayoutGrid className="h-4 w-4 shrink-0" />
          <span>অ্যাপ সমূহ ({apps.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('design')}
          className={`flex-1 min-w-[140px] min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            adminTab === 'design'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Palette className="h-4 w-4 shrink-0" />
          <span>ডিজাইন, ব্র্যান্ড ও হিরো</span>
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('content')}
          className={`flex-1 min-w-[140px] min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            adminTab === 'content'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span>নিয়ম, প্রশ্নোত্তর ও সাপোর্ট</span>
        </button>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/50 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* ট্যাব ১: অ্যাপ ম্যানেজার */}
      {adminTab === 'apps' && (
        <div className="space-y-6">
          {formOpen && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingApp ? 'অ্যাপের তথ্য সম্পাদনা' : 'নতুন অ্যাপ যোগ করুন'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    resetForm();
                  }}
                  aria-label="বন্ধ করুন"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveApp} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="admin-app-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      অ্যাপের নাম *
                    </label>
                    <input
                      id="admin-app-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="যেমন: Easysolve"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-app-url"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      অ্যাপের ওয়েব লিংক *
                    </label>
                    <input
                      id="admin-app-url"
                      type="text"
                      required
                      value={launchUrl}
                      onChange={(e) => setLaunchUrl(e.target.value)}
                      placeholder="https://www.easysolve.space"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="admin-app-cat"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ক্যাটাগরি (ইচ্ছামতো নতুনও লিখতে পারবেন)
                    </label>
                    <input
                      id="admin-app-cat"
                      list="preset-app-categories"
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="যেমন: এআই টুলস"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <datalist id="preset-app-categories">
                      {PRESET_CATEGORIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label
                      htmlFor="admin-app-badge"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ব্যাজ লেবেল
                    </label>
                    <input
                      id="admin-app-badge"
                      type="text"
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                      placeholder="লাইভ অ্যাপ / নতুন"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-app-icon"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      আইকনের ধরন
                    </label>
                    <select
                      id="admin-app-icon"
                      value={iconKey}
                      onChange={(e) => setIconKey(e.target.value as AppIconKey)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    >
                      {ICONS.map((ic) => (
                        <option key={ic.value} value={ic.value}>
                          {ic.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="admin-app-credit"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ফ্রি ক্রেডিট তথ্য
                    </label>
                    <input
                      id="admin-app-credit"
                      type="text"
                      value={freeCreditNote}
                      onChange={(e) => setFreeCreditNote(e.target.value)}
                      placeholder="যেমন: লগইন করলেই ৫০ ক্রেডিট ফ্রি"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-app-ss"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      স্ক্রিনশট / ছবির লিংক (ঐচ্ছিক)
                    </label>
                    <input
                      id="admin-app-ss"
                      type="text"
                      value={screenshotUrl}
                      onChange={(e) => setScreenshotUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-app-tagline"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    সংক্ষিপ্ত পরিচিতি (১ লাইন) *
                  </label>
                  <input
                    id="admin-app-tagline"
                    type="text"
                    required
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="অ্যাপটি কী কাজ করে তা এক লাইনে লিখুন"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-app-desc"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    বিস্তারিত বর্ণনা (লগইনে ফ্রি ক্রেডিট ও ব্যবহারের নিয়ম এখানে লিখুন)
                  </label>
                  <textarea
                    id="admin-app-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="অ্যাপে লগইন করলে কত ক্রেডিট ফ্রি পাবেন এবং কীভাবে ব্যবহার করবেন..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-app-features"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    মূল সুবিধাসমূহ (প্রতি লাইনে ১টি সুবিধা লিখুন, সর্বোচ্চ ৮টি)
                  </label>
                  <textarea
                    id="admin-app-features"
                    rows={3}
                    value={featuresText}
                    onChange={(e) => setFeaturesText(e.target.value)}
                    placeholder={'লগইন করলেই ফ্রি ক্রেডিট\nবাংলায় দ্রুত এআই সমাধান'}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex flex-wrap gap-2">
                    {ACCENTS.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setAccent(item.value)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold cursor-pointer ${
                          accent === item.value
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className={`h-3 w-3 rounded-full ${item.dot}`} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={published}
                      onChange={(e) => setPublished(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    <span>দোকানে প্রকাশ রাখুন</span>
                  </label>
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[46px] rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'সেভ হচ্ছে...' : editingApp ? 'পরিবর্তন সেভ করুন' : 'ডাটাবেজে যোগ করুন'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      resetForm();
                    }}
                    className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* অ্যাপ তালিকা */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Firebase-এ সংরক্ষিত অ্যাপসমূহ
              </h2>
              {apps.length === 0 && !loadingApps && (
                <button
                  type="button"
                  onClick={handleSeedDefaultApp}
                  disabled={saving}
                  className="min-h-[38px] rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
                >
                  www.easysolve.space যুক্ত করুন
                </button>
              )}
            </div>

            {loadingApps ? (
              <div className="p-8 text-center text-sm text-slate-500">তালিকা লোড হচ্ছে...</div>
            ) : apps.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  ডাটাবেজে এখনো কোনো অ্যাপ সেভ করা হয়নি। উপরের বাটনে ক্লিক করে আপনার প্রথম অ্যাপটি যুক্ত করুন।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {apps.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-5"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <AppVisualBadge iconKey={app.iconKey} accent={app.accent} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="text-base font-bold text-slate-900 dark:text-white">
                            {app.name}
                          </span>
                          <span>· {app.category}</span>
                          <span>· {app.published ? 'লাইভ' : 'লুকানো'}</span>
                          <span className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 font-semibold tabular-nums">
                            <MousePointerClick className="h-3.5 w-3.5" />
                            {clicksByApp[app.id] ?? 0} ক্লিক
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 truncate">
                          {app.tagline}
                        </p>
                        <a
                          href={app.launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline break-all"
                        >
                          <span>{app.launchUrl}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(app)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>সম্পাদনা</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublished(app)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {app.published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>লুকান</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>প্রকাশ করুন</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteApp(app.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>মুছুন</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ট্যাব ২: ডিজাইন, ব্র্যান্ড ও হিরো কাস্টমাইজেশন */}
      {adminTab === 'design' && (
        <form onSubmit={handleSaveAllSettings} className="space-y-6">
          {/* ব্র্যান্ডিং ও থিম রঙ */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                ব্র্যান্ড, লোগো ও রঙের থিম
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                এখান থেকে দোকানের নাম, লোগো, মূল রঙ এবং কার্ডের লেআউট যেকোনো সময় বদলাতে পারবেন।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ds-brand"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  দোকানের নাম *
                </label>
                <input
                  id="ds-brand"
                  type="text"
                  required
                  value={draft.brandName}
                  onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ds-logo"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  লোগো ছবির লিংক (ঐচ্ছিক, https://...)
                </label>
                <input
                  id="ds-logo"
                  type="text"
                  value={draft.logoUrl}
                  onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                  placeholder="খালি রাখলে শুধু নাম দেখাবে"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                দোকানের মূল রঙ (থিম কালার)
              </span>
              <div className="flex flex-wrap gap-2">
                {THEME_COLORS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDraft({ ...draft, themeColor: item.value })}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      draft.themeColor === item.value
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className={`h-3.5 w-3.5 rounded-full ${item.dot}`} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="ds-mode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  ডিফল্ট লাইট/ডার্ক মোড
                </label>
                <select
                  id="ds-mode"
                  value={draft.defaultThemeMode}
                  onChange={(e) =>
                    setDraft({ ...draft, defaultThemeMode: e.target.value as StoreThemeMode })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="system">ভিজিটরের ডিভাইস অনুযায়ী</option>
                  <option value="light">সবসময় লাইট মোড</option>
                  <option value="dark">সবসময় ডার্ক মোড</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ds-cols"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  ডেস্কটপে অ্যাপ কার্ড গ্রিড
                </label>
                <select
                  id="ds-cols"
                  value={draft.cardColumns}
                  onChange={(e) =>
                    setDraft({ ...draft, cardColumns: e.target.value as CardColumnsMode })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="auto">অটো (১টি হলে বড় কার্ড)</option>
                  <option value="2">২ কলাম গ্রিড</option>
                  <option value="3">৩ কলাম গ্রিড</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ds-announce"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  উপরের স্লিম নোটিশ বার (ঐচ্ছিক)
                </label>
                <input
                  id="ds-announce"
                  type="text"
                  value={draft.announcementText}
                  onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
                  placeholder="খালি রাখলে দেখাবে না"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showHeroSection}
                  onChange={(e) => setDraft({ ...draft, showHeroSection: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>হিরো ব্যানার দেখাও</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showHowItWorksTab}
                  onChange={(e) => setDraft({ ...draft, showHowItWorksTab: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>&quot;কীভাবে চলে&quot; ট্যাব দেখাও</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showFaqTab}
                  onChange={(e) => setDraft({ ...draft, showFaqTab: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>&quot;প্রশ্নোত্তর&quot; ট্যাব দেখাও</span>
              </label>
            </div>
          </div>

          {/* হিরো ও তালিকা শিরোনাম */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              হিরো সেকশন ও অ্যাপ তালিকার লেখা
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ds-kicker"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  হিরোর উপরের ছোট লাইন
                </label>
                <input
                  id="ds-kicker"
                  type="text"
                  value={draft.heroKicker}
                  onChange={(e) => setDraft({ ...draft, heroKicker: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ds-hero-img"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  হিরো ব্যানার ছবির লিংক (ঐচ্ছিক, https://...)
                </label>
                <input
                  id="ds-hero-img"
                  type="text"
                  value={draft.heroImageUrl}
                  onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
                  placeholder="দিলে হিরোর ডানে ছবি দেখাবে"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ds-hero-title"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                হিরো বড় শিরোনাম *
              </label>
              <input
                id="ds-hero-title"
                type="text"
                required
                value={draft.heroTitle}
                onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="ds-hero-sub"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                হিরো বিবরণ
              </label>
              <textarea
                id="ds-hero-sub"
                rows={2}
                value={draft.heroSubtitle}
                onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ds-cta1"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  প্রথম বাটনের লেখা (খালি রাখলে অটো অ্যাপের নাম দেখাবে)
                </label>
                <input
                  id="ds-cta1"
                  type="text"
                  value={draft.heroPrimaryCtaLabel}
                  onChange={(e) => setDraft({ ...draft, heroPrimaryCtaLabel: e.target.value })}
                  placeholder="যেমন: এখনই শুরু করুন"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ds-cta2"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  দ্বিতীয় বাটনের লেখা
                </label>
                <input
                  id="ds-cta2"
                  type="text"
                  value={draft.heroSecondaryCtaLabel}
                  onChange={(e) => setDraft({ ...draft, heroSecondaryCtaLabel: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label
                  htmlFor="ds-list-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  অ্যাপ তালিকার শিরোনাম *
                </label>
                <input
                  id="ds-list-title"
                  type="text"
                  required
                  value={draft.appsSectionTitle}
                  onChange={(e) => setDraft({ ...draft, appsSectionTitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ds-list-sub"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  অ্যাপ তালিকার উপ-শিরোনাম
                </label>
                <input
                  id="ds-list-sub"
                  type="text"
                  value={draft.appsSectionSubtitle}
                  onChange={(e) => setDraft({ ...draft, appsSectionSubtitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {settingsError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              {settingsError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingSettings}
              className="min-h-[46px] rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? 'সেভ হচ্ছে...' : 'ডিজাইন ও লেখা লাইভে সেভ করুন'}
            </button>
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_STORE_SETTINGS)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>ডিফল্টে ফেরত আনুন</span>
            </button>
          </div>
        </form>
      )}

      {/* ট্যাব ৩: নিয়ম, প্রশ্নোত্তর, সাপোর্ট ও ফুটার */}
      {adminTab === 'content' && (
        <form onSubmit={handleSaveAllSettings} className="space-y-6">
          {/* কীভাবে চলে এডিটর */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                &quot;কীভাবে চলে&quot; সেকশন
              </h2>
              {draft.howSteps.length < 6 && (
                <button
                  type="button"
                  onClick={addStep}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>ধাপ যোগ</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ct-how-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  সেকশনের শিরোনাম *
                </label>
                <input
                  id="ct-how-title"
                  type="text"
                  required
                  value={draft.howTitle}
                  onChange={(e) => setDraft({ ...draft, howTitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ct-how-sub"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  সেকশনের বিবরণ
                </label>
                <input
                  id="ct-how-sub"
                  type="text"
                  value={draft.howSubtitle}
                  onChange={(e) => setDraft({ ...draft, howSubtitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-3">
              {draft.howSteps.map((step, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500">ধাপ #{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeStep(index)}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </div>
                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) => updateStep(index, 'title', e.target.value)}
                    placeholder="ধাপের শিরোনাম"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <textarea
                    rows={2}
                    value={step.description}
                    onChange={(e) => updateStep(index, 'description', e.target.value)}
                    placeholder="ধাপের বিবরণ"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* প্রশ্নোত্তর (FAQ) এডিটর */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                প্রশ্নোত্তর (FAQ)
              </h2>
              {draft.faqs.length < 12 && (
                <button
                  type="button"
                  onClick={addFaq}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>প্রশ্ন যোগ</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ct-faq-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  FAQ শিরোনাম *
                </label>
                <input
                  id="ct-faq-title"
                  type="text"
                  required
                  value={draft.faqTitle}
                  onChange={(e) => setDraft({ ...draft, faqTitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ct-faq-sub"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  FAQ বিবরণ
                </label>
                <input
                  id="ct-faq-sub"
                  type="text"
                  value={draft.faqSubtitle}
                  onChange={(e) => setDraft({ ...draft, faqSubtitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-3">
              {draft.faqs.map((faq, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500">প্রশ্ন #{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeFaq(index)}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.q}
                    onChange={(e) => updateFaq(index, 'q', e.target.value)}
                    placeholder="প্রশ্ন"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) => updateFaq(index, 'a', e.target.value)}
                    placeholder="উত্তর"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* সাপোর্ট ও ফুটার */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              সাপোর্ট যোগাযোগ ও ফুটার
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ct-sup-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  সাপোর্ট বক্স শিরোনাম *
                </label>
                <input
                  id="ct-sup-title"
                  type="text"
                  required
                  value={draft.supportTitle}
                  onChange={(e) => setDraft({ ...draft, supportTitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ct-sup-sub"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  সাপোর্ট বক্স বিবরণ
                </label>
                <input
                  id="ct-sup-sub"
                  type="text"
                  value={draft.supportSubtitle}
                  onChange={(e) => setDraft({ ...draft, supportSubtitle: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ct-wa"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  হোয়াটসঅ্যাপ নম্বর (দেশের কোড সহ, যেমন: 8801700000000)
                </label>
                <input
                  id="ct-wa"
                  type="text"
                  value={draft.whatsappNumber}
                  onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                  placeholder="8801700000000"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="ct-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  সাপোর্ট ইমেইল
                </label>
                <input
                  id="ct-email"
                  type="email"
                  value={draft.supportEmail}
                  onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
                  placeholder="support@easysolve.space"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ct-footer"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                ফুটার কপিরাইট লেখা *
              </label>
              <input
                id="ct-footer"
                type="text"
                required
                value={draft.footerText}
                onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {settingsError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              {settingsError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingSettings}
              className="min-h-[46px] rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? 'সেভ হচ্ছে...' : 'সব কনটেন্ট ও সাপোর্ট সেভ করুন'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
