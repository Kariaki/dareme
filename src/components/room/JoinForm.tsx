'use client';
import { useState } from 'react';
import { DEFAULT_AVATAR } from '@/content/avatars';
import { sanitiseNickname } from '@/engine/nickname';
import type { AvatarId } from '@/engine/types';
import { AvatarPicker } from '@/components/ui/AvatarPicker';
import { Button } from '@/components/ui/Button';
import { NicknameField } from '@/components/ui/NicknameField';

/** Nickname + avatar, used by both the create and join screens. */
export function PlayerFields({ nickname, setNickname, avatar, setAvatar, error }: {
  nickname: string; setNickname: (v: string) => void; avatar: AvatarId; setAvatar: (v: AvatarId) => void; error?: string;
}) {
  return (
    <>
      <NicknameField value={nickname} onChange={setNickname} error={error} />
      <div className="flex flex-col gap-2">
        <p className="font-display text-lg font-black">Pick your look</p>
        <AvatarPicker value={avatar} onChange={setAvatar} />
      </div>
    </>
  );
}

export function JoinForm({ roomName, playerCount, onJoin }: {
  roomName: string; playerCount: number; onJoin: (nickname: string, avatar: AvatarId) => Promise<string | null>;
}) {
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<AvatarId>(DEFAULT_AVATAR);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sanitiseNickname(nickname)) return setError('Pick a nickname first.');
    setBusy(true);
    const err = await onJoin(nickname, avatar);
    setBusy(false);
    if (err) setError(err);
  };
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-6 py-6">
      <header className="flex flex-col gap-1">
        <p className="font-sans text-xs font-bold uppercase opacity-70">You&apos;re invited</p>
        <h1 className="font-display text-4xl font-black leading-[0.9] tracking-tight">Join {roomName}</h1>
        <p className="text-sm opacity-80">{playerCount} already in. Your December reputation is on the line.</p>
      </header>
      <PlayerFields nickname={nickname} setNickname={setNickname} avatar={avatar} setAvatar={setAvatar} error={error} />
      <Button type="submit" size="lg" className="mt-auto" disabled={busy}>Join the crew</Button>
    </form>
  );
}
