'use client';
import { useId } from 'react';
import { NICKNAME_MAX } from '@/engine/constants';

/** Nickname input capped at 20 visible characters. Final cleaning happens with sanitiseNickname on submit. */
export function NicknameField({ value, onChange, error, label = 'Your nickname' }: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  label?: string;
}) {
  const id = useId();
  const count = Array.from(value).length;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="font-display text-lg font-black">{label}</label>
        <span className="text-sm opacity-70" aria-live="polite">{count}/{NICKNAME_MAX}</span>
      </div>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(Array.from(e.target.value).slice(0, NICKNAME_MAX).join(''))}
        autoComplete="nickname"
        enterKeyHint="done"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className="min-h-12 rounded-2xl border-4 border-ink bg-cream px-4 font-display text-xl font-bold text-ink outline-none focus:border-yellow"
        placeholder="e.g. Tomi"
      />
      {error && <p id={`${id}-err`} className="text-sm font-semibold text-cherry">{error}</p>}
    </div>
  );
}
