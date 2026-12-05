import React, { useState } from 'react';
import { Download, Share, PlusSquare, CheckCircle2, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { StoreThemeColor } from '../types/store';
import { THEME_STYLES } from '../utils/theme';

interface PWAInstallButtonProps {
  compact?: boolean;
  brandName?: string;
  themeColor?: StoreThemeColor;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  brandName = 'Easysolve',
  themeColor = 'indigo',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const tokens = THEME_STYLES[themeColor] ?? THEME_STYLES.indigo;

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
          tokens.primaryButton
        } ${compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2'}`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'ইনস্টল' : 'অ্যাপ ইনস্টল'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tokens.softIconBg}`}
                >
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    হোম স্ক্রিনে {brandName} যোগ করুন
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    সরাসরি মোবাইল অ্যাপের মতো খুলতে পারবেন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="বন্ধ করুন"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              {isIOS ? (
                <div className="space-y-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-start gap-2.5">
                    <Share className={`h-4 w-4 mt-0.5 shrink-0 ${tokens.kickerText}`} />
                    <span>১. নিচের Safari টুলবার থেকে <strong>Share</strong> বাটনে ট্যাপ করুন।</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <PlusSquare className={`h-4 w-4 mt-0.5 shrink-0 ${tokens.kickerText}`} />
                    <span>২. <strong>Add to Home Screen</strong> নির্বাচন করুন।</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className={`h-4 w-4 mt-0.5 shrink-0 ${tokens.kickerText}`} />
                    <span>
                      ব্রাউজারের সরাসরি ট্যাবে ওপেন করে মেনু (<strong>⋮</strong>) থেকে{' '}
                      <strong>Install app / Add to Home screen</strong> চাপুন।
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className={`mt-5 w-full min-h-[44px] rounded-xl py-2.5 text-sm font-semibold cursor-pointer ${tokens.primaryButton}`}
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
};
