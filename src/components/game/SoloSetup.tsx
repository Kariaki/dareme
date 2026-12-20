'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { browser } from 'react-dom';
import { ArrowLeft, Swords } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { NicknameField } from '@/components/ui/NicknameField';
import { AvatarPicker } from '@/components/ui/AvatarPicker';
import { DEFAULT_AVATAR } from '@/content/avatars';
import { ROUND_OPTIONS, sanitiseNickname } from '@/engine';
import type { Difficulty, Mode, RoundCount } from '@/engine/types';
import { startSoloGame } from '@/lib/solo/store';
import { track } from '@/lib/analytics';

const DIFFICULTY: { id: Difficulty; label: string; hint: string }[] = [
  { id: 'chill', label: 'Chill', hint: 'Warm-up energy' },
  { id: 'spicy', label: 'Spicy', hint: 'A bit bold' },
  { id: 'chaos', label: 'Chaos', hint: 'Zero shame left' },
];
const NICK_KEY = 'dareme:nickname';
const AVATAR_KEY = 'dareme:avatar';

function parseRounds(v: string | null): RoundCount {
  const n = Number(v);
  return (ROUND_OPTIONS as readonly number[]).includes(n) ? (n as RoundCount) : 10;
}
function readSaved(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function parseDifficulty(v: string | null): Difficulty {
  return v === 'chill' || v === 'spicy' || v === 'chaos' ? v : 'spicy';
}

export function SoloSetup() {
  const params = useSearchParams();
  const router = useRouter();
  const mode: Mode = params.get('mode') === 'family' ? 'family' : 'solo';
  const from = params.get('from');
  const challenger = sanitiseNickname(params.get('nick') ?? '');

  use(browser('Saved nickname and avatar live in localStorage.'));
  const [nickname, setNickname] = useState(() => readSaved(NICK_KEY) ?? '');
  const [avatar, setAvatar] = useState(() => readSaved(AVATAR_KEY) ?? DEFAULT_AVATAR);
  const [rounds, setRounds] = useState<RoundCount>(() => parseRounds(params.get('rounds')));
  const [difficulty, setDifficulty] = useState<Difficulty>(() => parseDifficulty(params.get('difficulty')));
  const [timer, setTimer] = useState(false);
  const [error, setError] = useState<string>();
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (from) track('challenge_started', { challenge: from });
  }, [from]);

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (starting) return;
    const clean = sanitiseNickname(nickname);
    if (!clean) {
      setError('Give yourself a name first. Anything goes.');
      return;
    }
    setStarting(true);
    try {
      localStorage.setItem(NICK_KEY, clean);
      localStorage.setItem(AVATAR_KEY, avatar);
    } catch {
      // fine
    }
    const state = startSoloGame({ config: { mode, difficulty, rounds, timer }, nickname: clean, avatar });
    track('solo_started', { mode, rounds, difficulty, timer, challenge: Boolean(from) });
    router.push(`/game/${state.id}`);
  }

  return (
    <form onSubmit={start} className="flex flex-1 flex-col gap-6 text-ink">
      <Link href="/play" aria-label="Back" className="-ml-2 mt-2 grid size-11 place-items-center">
        <ArrowLeft className="size-6" aria-hidden />
      </Link>
      <div>
        <p className="font-display text-sm font-black uppercase tracking-widest">{mode === 'family' ? 'Family · solo' : 'Solo'}</p>
        <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9] tracking-tight">
          Your reputation is <span className="text-cherry">on the line.</span>
        </h1>
      </div>

      {from && (
        <p className="flex items-center gap-2 rounded-sm border-4 border-ink bg-ink px-3 py-2 font-display font-black uppercase text-yellow">
          <Swords className="size-5 shrink-0" aria-hidden />
          {challenger ? `Beating ${challenger}'s score` : "Beating your friend's score"}
        </p>
      )}

      <NicknameField value={nickname} onChange={(v) => { setNickname(v); setError(undefined); }} error={error} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-display text-lg font-black">Pick your face</legend>
        <AvatarPicker value={avatar} onChange={setAvatar} />
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-display text-lg font-black">How many dares?</legend>
        <div role="radiogroup" aria-label="Rounds" className="grid grid-cols-3 gap-2">
          {ROUND_OPTIONS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={rounds === r} onClick={() => setRounds(r)}
              className={`min-h-14 rounded-sm border-4 border-ink font-display text-2xl font-black ${rounds === r ? 'bg-ink text-yellow' : 'bg-cream'}`}>
              {r}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-display text-lg font-black">How bold are you feeling?</legend>
        <p className="mb-2 text-sm">Social boldness, not danger. Every dare is safe and skipping is always free.</p>
        <div role="radiogroup" aria-label="Difficulty" className="grid grid-cols-3 gap-2">
          {DIFFICULTY.map((d) => (
            <button key={d.id} type="button" role="radio" aria-checked={difficulty === d.id} aria-label={d.label}
              onClick={() => setDifficulty(d.id)}
              className={`flex min-h-16 flex-col items-center justify-center rounded-sm border-4 border-ink px-1 ${difficulty === d.id ? 'bg-cherry text-cream' : 'bg-cream'}`}>
              <span className="font-display text-xl font-black uppercase">{d.label}</span>
              <span className="text-xs">{d.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex min-h-12 items-center justify-between gap-3 font-display text-lg font-black">
        Dare timer
        <input type="checkbox" role="switch" checked={timer} onChange={(e) => setTimer(e.target.checked)}
          className="size-7 accent-ink" />
      </label>

      <div className="mt-auto pt-2">
        <Button type="submit" variant="danger" size="lg" disabled={starting}>Start</Button>
      </div>
    </form>
  );
}
