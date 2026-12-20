// @vitest-environment jsdom
import { it, expect, vi, beforeEach } from 'vitest';
import { track, flush, _queueLength } from './analytics';

beforeEach(() => {
  flush();
  Object.defineProperty(navigator, 'sendBeacon', { value: vi.fn(() => true), configurable: true });
});

it('queues events and flushes on game_completed', () => {
  track('solo_started', { rounds: 5 });
  expect(_queueLength()).toBe(1);
  track('game_completed');
  expect(_queueLength()).toBe(0);
  const [url, body] = (navigator.sendBeacon as ReturnType<typeof vi.fn>).mock.calls[0];
  expect(url).toBe('/api/events');
  const events = JSON.parse(body as string);
  expect(events.map((e: { name: string }) => e.name)).toEqual(['solo_started', 'game_completed']);
});

it('flushes at 20 events', () => {
  for (let i = 0; i < 20; i++) track('dare_skipped');
  expect(_queueLength()).toBe(0);
});
