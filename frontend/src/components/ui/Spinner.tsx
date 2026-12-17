import { cn } from '../../lib/utils';

const sizes = {
  xs: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-4',
  lg: 'h-12 w-12 border-4',
};

export function Spinner({ size = 'lg', className }: { size?: keyof typeof sizes; className?: string }) {
  return (
    <div
      className={cn(
        'animate-spin rounded-full border-indigo-600 border-t-transparent',
        sizes[size],
        className
      )}
    />
  );
}
