import { Crown } from 'lucide-react';

export function HostBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-yellow px-2 py-0.5 font-display text-xs font-black uppercase text-ink ${className}`}>
      <Crown className="size-3.5" aria-hidden /> Host
    </span>
  );
}
