'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DEFAULT_AVATAR } from '@/content/avatars';
import { ROUND_OPTIONS } from '@/engine/constants';
import { sanitiseNickname } from '@/engine/nickname';
import type { AvatarId, Difficulty, Mode, RoundCount } from '@/engine/types';
import { Button } from '@/components/ui/Button';
import { ensureSession } from '@/lib/auth/ensureSession';
import { track } from '@/lib/analytics';
import { PlayerFields } from './JoinForm';

type RoomMode = Exclude<Mode, 'solo'>;
const MODES: { id: RoomMode; label: string }[] = [
  { id: 'friends', label: 'Friends' }, { id: 'couples', label: 'Couples' }, { id: 'family', label: 'Family' },
];
const DIFFS: { id: Difficulty; label: string }[] = [
  { id: 'chill', label: 'Chill' }, { id: 'spicy', label: 'Spicy' }, { id: 'chaos', label: 'Chaos' },
];

function Segmented<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-display text-lg font-black">{label}</legend>
      <div role="radiogroup" aria-label={label} className="grid grid-flow-col gap-2">
        {options.map((o) => (
          <button
            key={String(o.id)}
            type="button"
            role="radio"
            aria-checked={o.id === value}
            onClick={() => onChange(o.id)}
            className={`min-h-11 rounded-full px-3 font-display font-black ${o.id === value ? 'bg-yellow text-ink' : 'bg-cream/10'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function CreateRoomForm({ initialMode }: { initialMode: RoomMode }) {
  const router = useRouter();
  const [name, setName] = useState('Detty Crew');
  const [mode, setMode] = useState<RoomMode>(initialMode);
  const [rounds, setRounds] = useState<RoundCount>(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('spicy');
  const [timer, setTimer] = useState(false);
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<AvatarId>(DEFAULT_AVATAR);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sanitiseNickname(nickname)) return setError('Pick a nickname first.');
    setBusy(true);
    setError(undefined);
    try {
      await ensureSession();
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, config: { mode, difficulty, rounds, timer }, nickname, avatar }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { code } = (await res.json()) as { code: string };
      track('room_created', { mode, rounds, difficulty, timer });
      router.push(`/room/${code}`);
    } catch {
      setBusy(false);
      setError("Couldn't create the room. Check your connection and try again.");
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-6 py-6">
      <header>
        <p className="font-sans text-xs font-bold uppercase opacity-70">New room</p>
        <h1 className="font-display text-5xl font-black leading-[0.9] tracking-tight">Gather the crew.</h1>
      </header>
      <label className="flex flex-col gap-2">
        <span className="font-display text-lg font-black">Room name</span>
        <input
          value={name}
          maxLength={30}
          onChange={(e) => setName(e.target.value)}
          className="min-h-12 rounded-2xl border-4 border-ink bg-cream px-4 font-display text-xl font-bold text-ink outline-none focus:border-yellow"
        />
      </label>
      <Segmented label="Who's playing" options={MODES} value={mode} onChange={setMode} />
      <Segmented label="Rounds" options={ROUND_OPTIONS.map((r) => ({ id: r, label: String(r) }))} value={rounds} onChange={setRounds} />
      <Segmented label="Difficulty" options={DIFFS} value={difficulty} onChange={setDifficulty} />
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span className="font-display text-lg font-black">Dare timer</span>
        <input type="checkbox" checked={timer} onChange={(e) => setTimer(e.target.checked)} className="size-7 accent-yellow" />
      </label>
      <PlayerFields nickname={nickname} setNickname={setNickname} avatar={avatar} setAvatar={setAvatar} error={error} />
      <Button type="submit" size="lg" disabled={busy}>{busy ? 'Creating…' : 'Create room'}</Button>
    </form>
  );
}
