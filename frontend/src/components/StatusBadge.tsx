import { STATUS } from '../lib/format';
import { cn } from '../lib/utils';

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: '' };
  return <span className={cn('px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap', s.cls)}>{s.label}</span>;
}
