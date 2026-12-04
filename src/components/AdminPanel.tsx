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
  LogOut,
  MousePointerClick,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  AppAccent,
  AppCategory,
  AppIconKey,
  StoreApp,
  StoreSettings,
} from '../types/store';
import { isSafeHttpUrl, normalizeAppUrl } from '../utils/url';
import { AppVisualBadge } from './AppVisualBadge';

interface AdminPanelProps {
  onBackToStore: () => void;
  settings: StoreSettings;
}

const ADMIN_EMAIL = 'rabbanyislam89@gmail.com';
const CATEGORIES: AppCategory[] = ['এআই টুলস', 'চাকরির প্রস্তুতি', 'পিডিএফ ও নোট', 'ব্যবসা'];
const ACCENTS: { value: AppAccent; label: string; dot: string }[] = [
  { value: 'indigo', label: 'ইন্ডিগো', dot: 'bg-indigo-600' },
  { value: 'teal', label: 'টিল', dot: 'bg-teal-600' },
  { value: 'emerald', label: 'সবুজ', dot: 'bg-emerald-600' },
  { value: 'amber', label: 'সোনালি', dot: 'bg-amber-600' },
  { value: 'rose', label: 'লালচে', dot: 'bg-rose-600' },
  { value: 'slate', label: 'স্লেট', dot: 'bg-slate-800' },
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

  const [apps, setApps] = useState<StoreApp[]>([]);
  const [clicksByApp, setClicksByApp] = useState<Record<string, number>>({});
  const [loadingApps, setLoadingApps] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<StoreApp | null>(null);
  const [name, setName] = useState('');
  const [launchUrl, setLaunchUrl] = useState('https://www.');
  const [category, setCategory] = useState<AppCategory>('এআই টুলস');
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

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [whatsappInput, setWhatsappInput] = useState(settings.whatsappNumber);
  const [emailInput, setEmailInput] = useState(settings.supportEmail);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setWhatsappInput(settings.whatsappNumber);
    setEmailInput(settings.supportEmail);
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
            category: (d.category as AppCategory) ?? 'এআই টুলস',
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
          category,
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
          category,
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMessage(null);
    try {
      await setDoc(doc(db, 'settings', 'storefront'), {
        whatsappNumber: whatsappInput.trim().slice(0, 30),
        supportEmail: emailInput.trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      setSettingsOpen(false);
      setStatusMessage('সাপোর্ট ও হোয়াটসঅ্যাপ তথ্য সংরক্ষণ করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/storefront');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
        এডমিন সেশন যাচাই হচ্ছে...
      </div>
    );
  }

  /* লগইন না করা থাকলে গুগল সাইন-ইন কার্ড */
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

  /* অন্য কোনো গুগল অ্যাকাউন্ট দিয়ে ঢুকলে এক্সেস ব্লক মেসেজ */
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
            Easysolve এডমিন ড্যাশবোর্ড
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            লগইন করা আছে: {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন অ্যাপ যোগ</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>সাপোর্ট সেটিংস</span>
          </button>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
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

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/50 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* সাপোর্ট সেটিংস প্যানেল */}
      {settingsOpen && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            হোয়াটসঅ্যাপ ও সাপোর্ট যোগাযোগের তথ্য
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-wa"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                হোয়াটসঅ্যাপ নম্বর (দেশের কোড সহ, যেমন: 8801700000000)
              </label>
              <input
                id="settings-wa"
                type="text"
                value={whatsappInput}
                onChange={(e) => setWhatsappInput(e.target.value)}
                placeholder="8801700000000"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="settings-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                সাপোর্ট ইমেইল
              </label>
              <input
                id="settings-email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="support@easysolve.space"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingSettings}
              className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              {savingSettings ? 'সেভ হচ্ছে...' : 'সেটিংস সেভ করুন'}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              বন্ধ
            </button>
          </div>
        </form>
      )}

      {/* অ্যাপ যোগ বা সম্পাদনার ফর্ম */}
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
                  ক্যাটাগরি
                </label>
                <select
                  id="admin-app-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AppCategory)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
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

      {/* অ্যাপ তালিকা ও ক্লিক পরিসংখ্যান */}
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
  );
};
