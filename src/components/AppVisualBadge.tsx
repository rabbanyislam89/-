import React from 'react';
import { BookOpen, Briefcase, Layers, Sparkles, Target, Zap } from 'lucide-react';
import type { AppAccent, AppIconKey } from '../types/store';

interface AppVisualBadgeProps {
  iconKey: AppIconKey;
  accent: AppAccent;
  size?: 'md' | 'lg';
}

const ACCENT_CLASSES: Record<AppAccent, string> = {
  indigo: 'bg-indigo-600 text-white',
  teal: 'bg-teal-600 text-white',
  emerald: 'bg-emerald-600 text-white',
  amber: 'bg-amber-600 text-white',
  rose: 'bg-rose-600 text-white',
  slate: 'bg-slate-800 text-white dark:bg-slate-700',
};

export const AppVisualBadge: React.FC<AppVisualBadgeProps> = ({
  iconKey,
  accent,
  size = 'md',
}) => {
  const boxClass = size === 'lg' ? 'h-16 w-16 rounded-2xl' : 'h-14 w-14 rounded-2xl';
  const iconClass = size === 'lg' ? 'h-7 w-7' : 'h-6 w-6';

  const renderIcon = () => {
    switch (iconKey) {
      case 'target':
        return <Target className={iconClass} aria-hidden="true" />;
      case 'book':
        return <BookOpen className={iconClass} aria-hidden="true" />;
      case 'briefcase':
        return <Briefcase className={iconClass} aria-hidden="true" />;
      case 'zap':
        return <Zap className={iconClass} aria-hidden="true" />;
      case 'layers':
        return <Layers className={iconClass} aria-hidden="true" />;
      case 'sparkles':
      default:
        return <Sparkles className={iconClass} aria-hidden="true" />;
    }
  };

  return (
    <div
      className={`${boxClass} ${ACCENT_CLASSES[accent] ?? ACCENT_CLASSES.indigo} shrink-0 flex items-center justify-center shadow-xs`}
    >
      {renderIcon()}
    </div>
  );
};
