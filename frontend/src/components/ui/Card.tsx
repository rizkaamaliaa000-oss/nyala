import * as React from 'react';
import { cn } from '../../lib/utils';

const variants = {
  default:
    'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-sm',
  kpi:
    'bg-white dark:bg-neutral-900/30 p-6 rounded-[32px] border border-neutral-100 dark:border-neutral-800 shadow-sm flex flex-col justify-between hover:shadow-lg hover:border-neutral-200/40 dark:hover:border-neutral-750 transition-all duration-300',
  panel:
    'bg-white dark:bg-neutral-900/30 p-8 rounded-[40px] border border-neutral-100 dark:border-neutral-800 shadow-md hover:shadow-xl hover:border-neutral-200/40 dark:hover:border-neutral-850 transition-all duration-300 flex flex-col justify-between space-y-6',
};

export function Card({
  variant = 'default',
  padding = true,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: keyof typeof variants;
  padding?: boolean;
}) {
  return (
    <div
      className={cn(variants[variant], variant === 'default' && padding && 'p-6', className)}
      {...props}
    />
  );
}
