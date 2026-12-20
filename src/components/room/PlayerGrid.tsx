import type { GameState } from '@/engine/types';
import { Avatar } from '@/components/ui/AvatarPicker';
import { HostBadge } from './HostBadge';

/** Live roster: avatar, nickname (plain text, never HTML), host badge and a connection dot. */
export function PlayerGrid({ state, meId }: { state: GameState; meId?: string }) {
  const players = state.players.filter((p) => !p.left).sort((a, b) => a.joinOrder - b.joinOrder);
  return (
    <ul aria-label="Players" className="grid grid-cols-2 gap-3">
      {players.map((p) => (
        <li key={p.id} data-testid="player" className="flex min-h-14 items-center gap-3 rounded-2xl bg-cream/10 p-2">
          <span className="relative">
            <Avatar id={p.avatar} className="size-11 text-2xl" />
            <span
              aria-label={p.connected ? 'connected' : 'away'}
              className={`absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full ring-2 ring-ink ${p.connected ? 'bg-whatsapp' : 'bg-cream/40'}`}
            />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-display font-black">
              {p.nickname}
              {p.id === meId && <span className="font-sans text-xs font-semibold opacity-70"> (you)</span>}
            </span>
            {p.id === state.hostId && <HostBadge className="self-start" />}
          </span>
        </li>
      ))}
    </ul>
  );
}
