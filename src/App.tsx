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
  Target,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_STORE_SETTINGS,
  mergeStoreSettings,
  type AppAccent,
  type AppIconKey,
  type StoreApp,
  type StoreSettings,
} from './types/store';
import { THEME_STYLES } from './utils/theme';
import { isSafeHttpUrl } from './utils/url';
import { AppVisualBadge } from './components/AppVisualBadge';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const AdminPanel = React.lazy(() =>
  import('./components/AdminPanel').then((mod) => ({ default: mod.AdminPanel }))
);

type PublicTab = 'store' | 'how' | 'faq';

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

const STEP_ICONS = [LayoutGrid, LogIn, Coins, Sparkles, Target, ShieldCheck];

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#/admin'
  );
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(checkIsAdminRoute);
  const [activeTab, setActiveTab] = useState<PublicTab>('store');
  const [firestoreApps, setFirestoreApps] = useState<StoreApp[] | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [selectedCategory, setSelectedCategory] = useState<string>('সব');
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);
  const [screenshotError, setScreenshotError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [userToggledTheme, setUserToggledTheme] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(getSystemDark);

  useEffect(() => {
    if (!userToggledTheme) {
      if (settings.defaultThemeMode === 'dark') {
        setIsDark(true);
      } else if (settings.defaultThemeMode === 'light') {
        setIsDark(false);
      } else {
        setIsDark(getSystemDark());
      }
    }
  }, [settings.defaultThemeMode, userToggledTheme]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (settings.brandName) {
      document.title = `${settings.brandName} — ডিজিটাল অ্যাপ স্টোর`;
    }
  }, [settings.brandName]);

  useEffect(() => {
    setLogoError(false);
    setHeroImgError(false);
  }, [settings.logoUrl, settings.heroImageUrl]);

  useEffect(() => {
    if (activeTab === 'how' && !settings.showHowItWorksTab) {
      setActiveTab('store');
    } else if (activeTab === 'faq' && !settings.showFaqTab) {
      setActiveTab('store');
    }
  }, [activeTab, settings.showHowItWorksTab, settings.showFaqTab]);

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
          setSettings(mergeStoreSettings(docSnap.data() as Record<string, unknown>));
        } else {
          setSettings(DEFAULT_STORE_SETTINGS);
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

  const dynamicCategories = useMemo(() => {
    const unique = Array.from(
      new Set(visibleApps.map((app) => app.category.trim()).filter(Boolean))
    );
    return ['সব', ...unique];
  }, [visibleApps]);

  useEffect(() => {
    if (!dynamicCategories.includes(selectedCategory)) {
      setSelectedCategory('সব');
    }
  }, [dynamicCategories, selectedCategory]);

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
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    setActiveTab('store');
  };

  const handleToggleDark = () => {
    setUserToggledTheme(true);
    setIsDark((prev) => !prev);
  };

  const theme = THEME_STYLES[settings.themeColor] ?? THEME_STYLES.indigo;
  const whatsappDigits = settings.whatsappNumber.replace(/[^\d]/g, '');
  const hasWhatsapp = whatsappDigits.length >= 6;
  const hasEmail = settings.supportEmail.includes('@');
  const hasValidLogo = Boolean(settings.logoUrl && isSafeHttpUrl(settings.logoUrl) && !logoError);
  const hasValidHeroImg = Boolean(
    settings.heroImageUrl && isSafeHttpUrl(settings.heroImageUrl) && !heroImgError
  );

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
          <React.Suspense
            fallback={
              <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                এডমিন প্যানেল লোড হচ্ছে...
              </div>
            }
          >
            <AdminPanel onBackToStore={handleBackToStore} settings={settings} />
          </React.Suspense>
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
    ...(settings.showHowItWorksTab
      ? [{ id: 'how' as PublicTab, label: 'কীভাবে চলে', icon: Coins }]
      : []),
    ...(settings.showFaqTab
      ? [{ id: 'faq' as PublicTab, label: 'প্রশ্নোত্তর', icon: HelpCircle }]
      : []),
  ];

  const gridClass =
    settings.cardColumns === '2'
      ? 'grid-cols-1 md:grid-cols-2'
      : settings.cardColumns === '3'
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : filteredApps.length === 1
      ? 'grid-cols-1 max-w-xl'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  const mobileNavGridClass =
    publicNavItems.length === 1
      ? 'grid-cols-1'
      : publicNavItems.length === 2
      ? 'grid-cols-2'
      : 'grid-cols-3';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* ডেস্কটপ টপ বার */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hasValidLogo && (
              <img
                src={settings.logoUrl}
                alt={`${settings.brandName} লোগো`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-8 w-8 rounded-lg object-cover shrink-0"
              />
            )}
            <span>{settings.brandName}</span>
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
                      ? theme.activeNavText
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full ${theme.activeNavBar}`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <PWAInstallButton
              brandName={settings.brandName}
              themeColor={settings.themeColor}
            />
          </div>
        </div>
      </header>

      {/* মোবাইল টপ বার */}
      <header className="md:hidden sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4">
        <button
          type="button"
          onClick={() => setActiveTab('store')}
          className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          {hasValidLogo && (
            <img
              src={settings.logoUrl}
              alt={`${settings.brandName} লোগো`}
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-7 w-7 rounded-lg object-cover shrink-0"
            />
          )}
          <span>{settings.brandName}</span>
        </button>

        <div className="flex items-center gap-2">
          <PWAInstallButton
            compact
            brandName={settings.brandName}
            themeColor={settings.themeColor}
          />
          <button
            type="button"
            onClick={handleToggleDark}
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
          <div className="space-y-10 sm:space-y-12">
            {/* স্লিম ঘোষণা বার (যদি এডমিন দেন) */}
            {settings.announcementText.trim().length > 0 && (
              <div
                className={`rounded-xl border px-4 py-2.5 text-center text-xs sm:text-sm font-semibold ${theme.announcementBg}`}
              >
                {settings.announcementText}
              </div>
            )}

            {/* হিরো সেকশন */}
            {settings.showHeroSection && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
                <div
                  className={
                    hasValidHeroImg
                      ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch'
                      : 'max-w-2xl'
                  }
                >
                  <div className={hasValidHeroImg ? 'lg:col-span-7 flex flex-col justify-center' : ''}>
                    {settings.heroKicker.trim().length > 0 && (
                      <p className={`text-xs font-bold ${theme.kickerText}`}>
                        {settings.heroKicker}
                      </p>
                    )}
                    <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold leading-tight text-slate-900 dark:text-white text-balance">
                      {settings.heroTitle}
                    </h1>
                    {settings.heroSubtitle.trim().length > 0 && (
                      <p className="mt-3.5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                        {settings.heroSubtitle}
                      </p>
                    )}

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      {visibleApps[0] && isSafeHttpUrl(visibleApps[0].launchUrl) ? (
                        <a
                          href={visibleApps[0].launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordAppClick(visibleApps[0])}
                          className={`min-h-[46px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${theme.primaryButton}`}
                        >
                          <span>
                            {settings.heroPrimaryCtaLabel.trim() || `${visibleApps[0].name} খুলুন`}
                          </span>
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ) : (
                        <a
                          href="#app-list"
                          className={`min-h-[46px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${theme.primaryButton}`}
                        >
                          <span>{settings.heroPrimaryCtaLabel.trim() || 'অ্যাপ দেখুন'}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}

                      {settings.showHowItWorksTab &&
                        settings.heroSecondaryCtaLabel.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('how')}
                            className="min-h-[46px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>{settings.heroSecondaryCtaLabel}</span>
                          </button>
                        )}
                    </div>
                  </div>

                  {hasValidHeroImg && (
                    <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                      <img
                        src={settings.heroImageUrl}
                        alt={settings.heroTitle}
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgError(true)}
                        className="w-full h-56 lg:h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* অ্যাপ তালিকা */}
            <section id="app-list" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {settings.appsSectionTitle}
                  </h2>
                  {settings.appsSectionSubtitle.trim().length > 0 && (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {settings.appsSectionSubtitle}
                    </p>
                  )}
                </div>

                {dynamicCategories.length > 2 && (
                  <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 p-1">
                    {dynamicCategories.map((cat) => (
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
                    className={`min-h-[42px] rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer ${theme.primaryButton}`}
                  >
                    সব অ্যাপ দেখুন
                  </button>
                </div>
              ) : (
                <div className={`grid gap-6 ${gridClass}`}>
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
                            className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${theme.primaryButton}`}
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
                          className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          বিস্তারিত
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* সরাসরি সহায়তা / হোয়াটসঅ্যাপ সেকশন */}
            {(hasWhatsapp || hasEmail) && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {settings.supportTitle}
                  </h3>
                  {settings.supportSubtitle.trim().length > 0 && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                      {settings.supportSubtitle}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {hasWhatsapp && (
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 whitespace-nowrap"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp সহায়তা</span>
                    </a>
                  )}
                  {hasEmail && (
                    <a
                      href={`mailto:${settings.supportEmail}`}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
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

        {activeTab === 'how' && settings.showHowItWorksTab && (
          <div className="space-y-8">
            <div className="max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {settings.howTitle}
              </h1>
              {settings.howSubtitle.trim().length > 0 && (
                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                  {settings.howSubtitle}
                </p>
              )}
            </div>

            {settings.howSteps.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {settings.howSteps.map((step, index) => {
                  const Icon = STEP_ICONS[index % STEP_ICONS.length];
                  return (
                    <div
                      key={index}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
                    >
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${theme.softIconBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {step.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {step.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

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
                className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryButton}`}
              >
                দোকানে ফিরে যান
              </button>
            </div>
          </div>
        )}

        {activeTab === 'faq' && settings.showFaqTab && (
          <div className="mx-auto max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {settings.faqTitle}
              </h1>
              {settings.faqSubtitle.trim().length > 0 && (
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {settings.faqSubtitle}
                </p>
              )}
            </div>

            <div className="space-y-3">
              {settings.faqs.map((item, idx) => {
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
          <span>{settings.footerText}</span>
          <button
            type="button"
            onClick={handleToggleDark}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300 cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{isDark ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
          </button>
        </div>
      </footer>

      {/* মোবাইল ফিক্সড বটম নেভিগেশন */}
      {publicNavItems.length > 1 && (
        <nav
          aria-label="মোবাইল নেভিগেশন"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
        >
          <div className={`grid h-[60px] ${mobileNavGridClass} items-center`}>
            {publicNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 ${
                    active ? `${theme.activeNavText} font-semibold` : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[11px] leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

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
                  className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${theme.primaryButton}`}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>অ্যাপ খুলুন</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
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
