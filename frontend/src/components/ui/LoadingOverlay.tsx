import { Spinner } from './Spinner';

export function LoadingOverlay({ title, description }: { title: string; description?: string }) {
  return (
    <div className="fixed inset-0 bg-neutral-900/65 dark:bg-neutral-950/80 backdrop-blur-md flex flex-col items-center justify-center z-[20000] animate-fade-in text-center p-6">
      <Spinner size="lg" className="border-neutral-200/20 border-t-[#00a37b] mb-4" />
      <h3 className="text-sm font-bold text-white tracking-wide">{title}</h3>
      {description && <p className="text-xs text-neutral-300 mt-1.5">{description}</p>}
    </div>
  );
}
