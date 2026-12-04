import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Coins,
  ExternalLink,
  HelpCircle,
  LayoutGrid,
  LogIn,
  Mail,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { AppAccent, AppCategory, AppIconKey, StoreApp, StoreSettings } from './types/store';
import { isSafeHttpUrl } from './utils/url';
import { AppVisualBadge } from './components/AppVisualBadge';
import { AdminPanel } from './components/AdminPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type PublicTab = 'store' | 'how' | 'faq';

const FILTER_CATEGORIES: ('সব' | AppCategory)[] = [
  'সব',
  'এআই টুলস',
  'চাকরির প্রস্তুতি',
  'পিডিএফ ও নোট',
  'ব্যবসা',
];

const FALLBACK_STARTER_APP: StoreApp = {
  id: 'easysolve-space',
  name: 'Easysolve',
  category: 'এআই টুলস',
  badge: 'লাইভ অ্যাপ',
  tagline: 'চাকরির প্রস্তুতি, পড়াশোনা ও দৈনন্দিন কাজের স্মার্ট এআই প্ল্যাটফর্ম।',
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
  ownerId: 'system',
  isSeedPlaceholder: true,
};

const FAQS = [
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

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#/admin'
  );
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(checkIsAdminRoute);
  const [activeTab, setActiveTab] = useState<PublicTab>('store');
  const [firestoreApps, setFirestoreApps] = useState<StoreApp[] | null>(null);
  const [settings, setSettings] = useState<StoreSettings>({
    whatsappNumber: '',
    supportEmail: '',
  });
  const [selectedCategory, setSelectedCategory] = useState<'সব' | AppCategory>('সব');
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);
  const [screenshotError, setScreenshotError] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(checkIsAdminRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    const appsQuery = query(collection(db, 'apps'), where('published', '==', true));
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
        setFirestoreApps(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'apps');
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'storefront'),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          setSettings({
            whatsappNumber: String(d.whatsappNumber ?? ''),
            supportEmail: String(d.supportEmail ?? ''),
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'settings/storefront');
      }
    );

    return () => {
      unsubApps();
      unsubSettings();
    };
  }, []);

  const visibleApps = useMemo(() => {
    if (firestoreApps === null) return [];
    if (firestoreApps.length === 0) return [FALLBACK_STARTER_APP];
    return firestoreApps;
  }, [firestoreApps]);

  const filteredApps = useMemo(() => {
    if (selectedCategory === 'সব') return visibleApps;
    return visibleApps.filter((item) => item.category === selectedCategory);
  }, [visibleApps, selectedCategory]);

  const recordAppClick = (app: StoreApp) => {
    if (app.isSeedPlaceholder) return;
    addDoc(collection(db, 'appClicks'), {
      appId: app.id,
      createdAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking analytics log
    });
  };

  const handleBackToStore = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    } else if (window.location.hash) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    setActiveTab('store');
  };

  const whatsappDigits = settings.whatsappNumber.replace(/[^\d]/g, '');
  const hasWhatsapp = whatsappDigits.length >= 6;
  const hasEmail = settings.supportEmail.includes('@');

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
          <AdminPanel onBackToStore={handleBackToStore} settings={settings} />
        </main>
      </div>
    );
  }

  const publicNavItems: {
    id: PublicTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'store', label: 'দোকান', icon: LayoutGrid },
    { id: 'how', label: 'কীভাবে চলে', icon: Coins },
    { id: 'faq', label: 'প্রশ্নোত্তর', icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* ডেস্কটপ টপ বার — সাধারণ ভিজিটরদের জন্য কোনো এডমিন বাটন নেই */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Easysolve
          </button>

          <nav aria-label="প্রধান মেনু" className="flex items-center gap-7">
            {publicNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* মোবাইল টপ বার */}
      <header className="md:hidden sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4">
        <button
          type="button"
          onClick={() => setActiveTab('store')}
          className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          Easysolve
        </button>

        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label="থিম বদলান"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-600 dark:text-slate-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* মূল কনটেন্ট */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-7 sm:py-10 pb-24 md:pb-14">
        {activeTab === 'store' && (
          <div className="space-y-12">
            {/* হিরো */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
              <div className="max-w-2xl">
                <p className="text-xs font-bold text-teal-600 dark:text-teal-400">
                  ওয়েবসাইটে কোনো পেমেন্ট নেই · প্রতিটি অ্যাপে লগইনেই ফ্রি ক্রেডিট
                </p>
                <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold leading-tight text-slate-900 dark:text-white text-balance">
                  সময় বাঁচান, প্রস্তুতি হোক গোছানো
                </h1>
                <p className="mt-3.5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  চাকরির প্রার্থী, শিক্ষার্থী ও ছোট ব্যবসায়ীদের জন্য আমাদের ডিজিটাল অ্যাপ। পছন্দের অ্যাপ খুলে লগইন করলেই ফ্রি ক্রেডিট পাবেন—ক্রেডিট শেষ হলে অ্যাপের ভেতর থেকেই কিনতে পারবেন।
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {visibleApps[0] && isSafeHttpUrl(visibleApps[0].launchUrl) ? (
                    <a
                      href={visibleApps[0].launchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => recordAppClick(visibleApps[0])}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                    >
                      <span>{visibleApps[0].name} খুলুন</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <a
                      href="#app-list"
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                    >
                      <span>অ্যাপ দেখুন</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('how')}
                    className="min-h-[46px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <span>কীভাবে কাজ করে?</span>
                  </button>
                </div>
              </div>
            </section>

            {/* অ্যাপ তালিকা */}
            <section id="app-list" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    আমাদের অ্যাপসমূহ
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    যেকোনো অ্যাপ ওপেন করে ফ্রি ক্রেডিটে ব্যবহার শুরু করুন
                  </p>
                </div>

                {visibleApps.length > 1 && (
                  <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 p-1">
                    {FILTER_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`min-h-[36px] rounded-lg px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {firestoreApps === null ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
                  অ্যাপ তালিকা লোড হচ্ছে...
                </div>
              ) : filteredApps.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                  <p className="text-base font-semibold text-slate-900 dark:text-white">
                    এই ক্যাটাগরিতে এখনো কোনো অ্যাপ নেই
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('সব')}
                    className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    সব অ্যাপ দেখুন
                  </button>
                </div>
              ) : (
                <div
                  className={`grid gap-6 ${
                    filteredApps.length === 1
                      ? 'grid-cols-1 max-w-xl'
                      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {filteredApps.map((app) => (
                    <article
                      key={app.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <div>
                        <div className="flex items-start gap-4 min-w-0">
                          <AppVisualBadge iconKey={app.iconKey} accent={app.accent} size="lg" />
                          <div className="min-w-0">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                              {app.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {app.category} · {app.badge}
                            </p>
                          </div>
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {app.tagline}
                        </p>

                        <p className="mt-3 text-xs font-semibold text-teal-600 dark:text-teal-400">
                          {app.freeCreditNote}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                        {isSafeHttpUrl(app.launchUrl) && (
                          <a
                            href={app.launchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordAppClick(app)}
                            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                          >
                            <span>অ্যাপ খুলুন</span>
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setScreenshotError(false);
                            setSelectedApp(app);
                          }}
                          className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          বিস্তারিত
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* সরাসরি সহায়তা / হোয়াটসঅ্যাপ সেকশন (যদি এডমিন সেট করে থাকেন) */}
            {(hasWhatsapp || hasEmail) && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    সহায়তা বা জিজ্ঞাসা আছে?
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                    আমাদের সাথে সরাসরি যোগাযোগ করতে পারেন।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {hasWhatsapp && (
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp সহায়তা</span>
                    </a>
                  )}
                  {hasEmail && (
                    <a
                      href={`mailto:${settings.supportEmail}`}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Mail className="h-4 w-4" />
                      <span>ইমেইল করুন</span>
                    </a>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'how' && (
          <div className="space-y-8">
            <div className="max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                কীভাবে কাজ করে (ক্রেডিট সিস্টেম)
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Easysolve ওয়েবসাইটে কোনো পেমেন্ট বা মাসিক সাবস্ক্রিপশন নেই। প্রতিটি অ্যাপের ভেতর ক্রেডিট সিস্টেমে কাজ হয়।
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  ১. দোকান থেকে অ্যাপ খুলুন
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  দোকানে থাকা পছন্দের অ্যাপের &quot;অ্যাপ খুলুন&quot; বাটনে ক্লিক করে সরাসরি অ্যাপের ওয়েব ঠিকানায় প্রবেশ করুন।
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                  <LogIn className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  ২. লগইন করে ফ্রি ক্রেডিট পান
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  অ্যাপের ভেতরে লগইন বা অ্যাকাউন্ট খুললেই শুরুতে ফ্রি ক্রেডিট পাবেন, যাতে ব্যবহার করে যাচাই করতে পারেন।
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Coins className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  ৩. ক্রেডিট শেষ হলে অ্যাপেই কিনুন
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  ফ্রি ক্রেডিট শেষ হয়ে গেলে ওই অ্যাপের ভেতর থেকেই নিজের প্রয়োজনমতো ক্রেডিট কিনে ব্যবহার চালিয়ে যান।
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    অগ্রিম কোনো সাবস্ক্রিপশন ফি নেই
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    যতটুকু ব্যবহার করবেন, ঠিক ততটুকুর জন্যই অ্যাপের ভেতর থেকে ক্রেডিট নেবেন।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('store')}
                className="min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                দোকানে ফিরে যান
              </button>
            </div>
          </div>
        )}

        {activeTab === 'faq' && (
          <div className="mx-auto max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                সচরাচর জিজ্ঞাসিত প্রশ্ন
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                অ্যাপ ও ক্রেডিট ব্যবহার নিয়ে সাধারণ প্রশ্নগুলোর উত্তর।
              </p>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-semibold text-slate-900 dark:text-white cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* ডেস্কটপ ফুটার */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 text-xs text-slate-500 dark:text-slate-400">
          <span>© ২০২৬ Easysolve — ডিজিটাল অ্যাপ স্টোর</span>
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{isDark ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
          </button>
        </div>
      </footer>

      {/* মোবাইল ফিক্সড বটম নেভিগেশন (৩টি পাবলিক ট্যাব) */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
      >
        <div className="grid h-[60px] grid-cols-3 items-center">
          {publicNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* অ্যাপ বিস্তারিত পপ-আপ / শীট */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 md:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="max-h-[90vh] flex flex-col w-full max-w-xl rounded-t-3xl md:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-3 pb-1 md:hidden">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-4 min-w-0">
                <AppVisualBadge
                  iconKey={selectedApp.iconKey}
                  accent={selectedApp.accent}
                  size="lg"
                />
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                    {selectedApp.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedApp.category} · {selectedApp.badge}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                aria-label="বন্ধ করুন"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <p className="text-sm font-semibold text-teal-600 dark:text-teal-400">
                {selectedApp.freeCreditNote}
              </p>

              {selectedApp.screenshotUrl &&
                isSafeHttpUrl(selectedApp.screenshotUrl) &&
                !screenshotError && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                    <img
                      src={selectedApp.screenshotUrl}
                      alt={`${selectedApp.name} স্ক্রিনশট`}
                      referrerPolicy="no-referrer"
                      onError={() => setScreenshotError(true)}
                      className="w-full max-h-60 object-cover"
                    />
                  </div>
                )}

              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedApp.description}
              </p>

              {selectedApp.features.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    মূল সুবিধাসমূহ
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {selectedApp.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 mt-0.5 text-teal-600 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex items-center gap-3 pb-safe">
              {isSafeHttpUrl(selectedApp.launchUrl) && (
                <a
                  href={selectedApp.launchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordAppClick(selectedApp)}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>অ্যাপ খুলুন</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
