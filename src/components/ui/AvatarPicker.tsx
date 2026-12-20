'use client';
import { AVATARS } from '@/content/avatars';
import type { AvatarId } from '@/engine/types';

export function AvatarPicker({ value, onChange }: { value: AvatarId; onChange: (id: AvatarId) => void }) {
  return (
    <div role="radiogroup" aria-label="Pick an avatar" className="grid grid-cols-6 gap-2">
      {AVATARS.map((a) => {
        const selected = a.id === value;
        return (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={a.id}
            onClick={() => onChange(a.id)}
            style={{ background: a.bg }}
            className={`grid aspect-square min-h-11 place-items-center rounded-xl text-2xl transition-transform ${selected ? 'scale-110 ring-4 ring-cream' : 'opacity-80'}`}
          >
            <span aria-hidden>{a.emoji}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Avatar({ id, className = '' }: { id: AvatarId; className?: string }) {
  const a = AVATARS.find((x) => x.id === id) ?? AVATARS[0];
  return (
    <span aria-hidden style={{ background: a.bg }} className={`grid aspect-square place-items-center rounded-xl ${className}`}>
      {a.emoji}
    </span>
  );
}
