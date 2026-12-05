import type { StoreThemeColor } from '../types/store';

export interface ThemeTokens {
  primaryButton: string;
  activeNavText: string;
  activeNavBar: string;
  softIconBg: string;
  kickerText: string;
  announcementBg: string;
  linkText: string;
  focusRing: string;
}

export const THEME_STYLES: Record<StoreThemeColor, ThemeTokens> = {
  indigo: {
    primaryButton: 'bg-indigo-600 text-white hover:bg-indigo-700',
    activeNavText: 'text-indigo-600 dark:text-indigo-400',
    activeNavBar: 'bg-indigo-600 dark:bg-indigo-400',
    softIconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    kickerText: 'text-indigo-600 dark:text-indigo-400',
    announcementBg:
      'bg-indigo-50 text-indigo-900 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-900',
    linkText: 'text-indigo-600 dark:text-indigo-400',
    focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
  },
  teal: {
    primaryButton: 'bg-teal-600 text-white hover:bg-teal-700',
    activeNavText: 'text-teal-600 dark:text-teal-400',
    activeNavBar: 'bg-teal-600 dark:bg-teal-400',
    softIconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    kickerText: 'text-teal-600 dark:text-teal-400',
    announcementBg:
      'bg-teal-50 text-teal-900 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-900',
    linkText: 'text-teal-600 dark:text-teal-400',
    focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600',
  },
  emerald: {
    primaryButton: 'bg-emerald-600 text-white hover:bg-emerald-700',
    activeNavText: 'text-emerald-600 dark:text-emerald-400',
    activeNavBar: 'bg-emerald-600 dark:bg-emerald-400',
    softIconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    kickerText: 'text-emerald-600 dark:text-emerald-400',
    announcementBg:
      'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-900',
    linkText: 'text-emerald-600 dark:text-emerald-400',
    focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600',
  },
  blue: {
    primaryButton: 'bg-blue-600 text-white hover:bg-blue-700',
    activeNavText: 'text-blue-600 dark:text-blue-400',
    activeNavBar: 'bg-blue-600 dark:bg-blue-400',
    softIconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    kickerText: 'text-blue-600 dark:text-blue-400',
    announcementBg:
      'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-900',
    linkText: 'text-blue-600 dark:text-blue-400',
    focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
  },
  rose: {
    primaryButton: 'bg-rose-600 text-white hover:bg-rose-700',
    activeNavText: 'text-rose-600 dark:text-rose-400',
    activeNavBar: 'bg-rose-600 dark:bg-rose-400',
    softIconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    kickerText: 'text-rose-600 dark:text-rose-400',
    announcementBg:
      'bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-900',
    linkText: 'text-rose-600 dark:text-rose-400',
    focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600',
  },
  slate: {
    primaryButton: 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white',
    activeNavText: 'text-slate-900 dark:text-white',
    activeNavBar: 'bg-slate-900 dark:bg-white',
    softIconBg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    kickerText: 'text-teal-600 dark:text-teal-400',
    announcementBg:
      'bg-slate-100 text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700',
    linkText: 'text-slate-900 dark:text-white',
    focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900',
  },
};
