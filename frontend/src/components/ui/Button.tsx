import * as React from 'react';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';

// Varian dengan kelas `btn-solid` tampil sebagai tombol solid (lihat bagian akhir index.css),
// tidak ikut gaya kaca/pucat global. Kondisi disabled diatur di CSS yang sama.
const variants = {
  primary:
    'btn-solid btn-primary bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95 shadow-lg shadow-indigo-600/20 dark:shadow-none',
  secondary:
    'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 shadow-sm',
  danger:
    'btn-solid btn-danger bg-rose-600 hover:bg-rose-700 text-white active:scale-95 shadow-lg shadow-rose-600/20 dark:shadow-none',
  success:
    'btn-solid btn-success bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95 shadow-lg shadow-emerald-600/20 dark:shadow-none',
  brand: 'bg-[#00a37b] hover:bg-[#008c69] text-white shadow-md active:scale-95',
  warning: 'bg-amber-500 hover:bg-amber-600 text-white shadow-md active:scale-95',
  neutral:
    'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700',
  gradient:
    'login-submit-btn bg-gradient-to-r from-indigo-400 to-purple-400 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-300/50 dark:shadow-indigo-950/50',
  ghost: '',
};

const sizes = {
  none: '',
  icon: 'p-2',
  xs: 'px-4 py-2 text-xs',
  sm: 'px-4 h-[38px] text-sm',
  md: 'px-6 h-11 text-sm',
  auth: 'flex-1 py-3.5 sm:py-4 text-xs',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, disabled, className, children, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'flex items-center justify-center gap-2 rounded-xl font-bold transition-all cursor-pointer select-none whitespace-nowrap disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Spinner size="xs" className="border-current border-t-transparent" />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';
