import { Loader2, Inbox } from 'lucide-react';

export function Spinner({ size = 20, className = '' }) {
  return <Loader2 size={size} className={`animate-spin text-forest-500 ${className}`} aria-label="Loading" />;
}

export function PageLoader() {
  return (
    <div className="flex h-64 w-full items-center justify-center">
      <Spinner size={28} />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-forest-200 bg-paper-50 px-6 py-12 text-center">
      <Icon size={32} className="mb-3 text-forest-300" />
      <h3 className="font-display text-base font-semibold text-forest-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-forest-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
