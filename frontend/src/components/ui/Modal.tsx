import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

const sizes = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-3xl', xl: 'max-w-4xl' };

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerIcon?: React.ReactNode;
  headerClassName?: string;
  footer?: React.ReactNode;
  footerClassName?: string;
  bodyClassName?: string;
  size?: keyof typeof sizes;
  /** false: tidak bisa ditutup lewat klik area gelap atau tombol Escape */
  dismissible?: boolean;
  /** false: sembunyikan tombol X di header */
  showClose?: boolean;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  headerIcon,
  headerClassName,
  footer,
  footerClassName,
  bodyClassName,
  size = 'md',
  dismissible = true,
  showClose = true,
  children,
}: ModalProps) {
  React.useEffect(() => {
    if (!open || !dismissible) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  const hasHeader = title || subtitle || headerIcon;

  return (
    <div
      className="fixed inset-0 bg-neutral-900/60 dark:bg-neutral-950/80 backdrop-blur-md z-[10000] flex items-center justify-center p-4"
      onMouseDown={(e) => dismissible && e.target === e.currentTarget && onClose()}
    >
      <div
        className={cn(
          'solid-modal border border-neutral-100 dark:border-neutral-800 rounded-3xl shadow-2xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-200',
          sizes[size]
        )}
      >
        {hasHeader && (
          <div
            className={cn(
              'px-8 py-6 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-4 solid-modal',
              headerClassName
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              {headerIcon}
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">{title}</h2>
                {subtitle && <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">{subtitle}</p>}
              </div>
            </div>
            {showClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition-colors dark:text-neutral-400 cursor-pointer shrink-0"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}
        <div className={cn('px-8 py-6 overflow-y-auto', bodyClassName)}>{children}</div>
        {footer && (
          <div
            className={cn(
              'px-8 py-4 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/35 flex justify-end gap-3',
              footerClassName
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
