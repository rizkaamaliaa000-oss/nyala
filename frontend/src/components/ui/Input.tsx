import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

const fieldBase =
  'flex w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm font-medium transition-all placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-200 dark:focus:ring-indigo-400';

const fieldAuth =
  'w-full pl-12 pr-4 py-3.5 sm:py-4 bg-slate-50/50 dark:bg-white/[0.02] border border-neutral-200/50 dark:border-white/5 rounded-2xl focus:border-indigo-500 dark:focus:border-indigo-400 focus:outline-none transition-all text-neutral-900 dark:text-white font-medium placeholder:text-neutral-400 dark:placeholder:text-neutral-600 text-sm';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  icon?: LucideIcon;
  variant?: 'default' | 'small' | 'auth';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, icon: Icon, variant = 'default', className, ...props }, ref) => {
    const auth = variant === 'auth';

    const field = (
      <input
        ref={ref}
        className={cn(
          auth ? fieldAuth : fieldBase,
          variant === 'default' && 'h-11',
          variant === 'small' && 'h-8 px-3 text-[11px] rounded-lg',
          Icon && !auth && 'pl-12',
          className
        )}
        {...props}
      />
    );

    // Tanpa label/ikon: kembalikan <input> polos supaya tidak mengubah layout di toolbar/filter
    if (!label && !Icon) return field;

    return (
      <div className={auth ? 'space-y-1.5 sm:space-y-2' : 'space-y-1.5'}>
        {label && (
          <label
            className={
              auth
                ? 'text-[10px] font-black text-neutral-400 dark:text-neutral-500 uppercase tracking-[0.2em] ml-1'
                : 'text-xs font-bold text-neutral-600 dark:text-neutral-300'
            }
          >
            {label}
          </label>
        )}
        {Icon ? (
          <div className="relative group">
            <Icon
              size={auth ? 18 : 16}
              className={cn(
                'absolute top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-600 group-focus-within:text-indigo-500 dark:group-focus-within:text-indigo-400 transition-colors',
                'left-4'
              )}
            />
            {field}
          </div>
        ) : (
          field
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
