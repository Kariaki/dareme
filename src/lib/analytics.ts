// Privacy-conscious event log: no names, no contact data. Share events mean intent, not delivery.

export type AnalyticsEvent =
  | 'landing_viewed' | 'mode_selected' | 'solo_started' | 'room_created' | 'room_joined' | 'invite_clicked'
  | 'dare_accepted' | 'dare_completed' | 'dare_skipped' | 'game_completed' | 'recap_viewed' | 'persona_revealed'
  | 'image_generated' | 'share_initiated' | 'image_saved' | 'challenge_opened' | 'challenge_started' | 'replay';

export type EventProps = Record<string, string | number | boolean>;
export interface QueuedEvent { name: AnalyticsEvent; anonId: string; props?: EventProps; at: number; }

const FLUSH_AT = 20;
let queue: QueuedEvent[] = [];
let listening = false;

function anonId(): string {
  try {
    let id = localStorage.getItem('dareme:anon');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('dareme:anon', id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

export function flush(): void {
  if (!queue.length) return;
  const body = JSON.stringify(queue);
  queue = [];
  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) navigator.sendBeacon('/api/events', body);
    else void fetch('/api/events', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } });
  } catch {
    // analytics must never break the game
  }
}

export function track(event: AnalyticsEvent, props?: EventProps): void {
  if (typeof window === 'undefined') return;
  if (!listening) {
    listening = true;
    window.addEventListener('pagehide', flush);
  }
  queue.push({ name: event, anonId: anonId(), props, at: Date.now() });
  if (event === 'game_completed' || queue.length >= FLUSH_AT) flush();
}

/** Test helper. */
export const _queueLength = () => queue.length;
