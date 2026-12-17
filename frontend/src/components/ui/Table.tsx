import * as React from 'react';
import { cn } from '../../lib/utils';

/**
 * Table
 * - default : dibungkus kotak (border, rounded, shadow) dengan scroll horizontal.
 * - bare    : hanya <table>, tanpa pembungkus. Dipakai kalau halaman sudah punya pembungkus sendiri.
 */
export function Table({
  bare,
  className,
  children,
}: {
  bare?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const table = <table className={cn('w-full text-left border-collapse text-xs', className)}>{children}</table>;
  if (bare) return table;
  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm scrollbar-hover">
      {table}
    </div>
  );
}

// Baris judul kolom. Isi dengan <Th> saja.
export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="sticky top-0 z-10">
      <tr className="bg-neutral-50/80 dark:bg-neutral-900/90 text-neutral-500 dark:text-neutral-400 border-b border-neutral-200/60 dark:border-neutral-800">
        {children}
      </tr>
    </thead>
  );
}

export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('px-5 py-3.5 font-bold tracking-wider uppercase text-[10px]', className)} {...props} />;
}

export function TBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-neutral-100 dark:divide-neutral-800/40', className)} {...props} />;
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-5 py-3', className)} {...props} />;
}
