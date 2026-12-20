'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CODE_LENGTH } from '@/engine/constants';
import { Button } from '@/components/ui/Button';
import { normaliseCode } from '@/lib/rooms/code';

export function JoinCodeForm() {
  const router = useRouter();
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string>();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normaliseCode(raw);
    if (!code) return setError(`Room codes are ${CODE_LENGTH} letters and numbers.`);
    router.push(`/room/${code}`);
  };
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-6">
      <h1 className="font-display text-5xl font-black leading-[0.9] tracking-tight">Got a code?</h1>
      <label className="flex flex-col gap-2">
        <span className="font-display text-lg font-black">Room code</span>
        <input
          value={raw}
          onChange={(e) => setRaw(e.target.value.toUpperCase().replace(/\s+/g, '').slice(0, CODE_LENGTH))}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
          aria-invalid={Boolean(error)}
          className="min-h-14 rounded-2xl border-4 border-ink bg-cream px-4 text-center font-display text-3xl font-black tracking-[0.3em] text-ink outline-none focus:border-yellow"
          placeholder="ABC234"
        />
        {error && <span role="alert" className="text-sm font-semibold text-yellow">{error}</span>}
      </label>
      <Button type="submit" size="lg">Join</Button>
    </form>
  );
}
