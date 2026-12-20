import { it, expect } from 'vitest';
import { challengeMessage, inviteMessage, whatsappUrl } from './messages';

it('builds the room invite exactly', () => {
  expect(inviteMessage({ code: 'K7QX2M', url: 'https://dareme.app/room/K7QX2M' })).toBe(
    "Your December reputation is on the line. I've created a DARE ME! room. Join my crew and let's see who chickens out first. https://dareme.app/room/K7QX2M Room code: K7QX2M",
  );
});

it('builds the challenge message and drops a leading "The "', () => {
  expect(challengeMessage({ personaTitle: 'The Christmas Menace', completed: 8, total: 10, url: 'https://dareme.app/challenge/abc' })).toBe(
    "Apparently, I'm a Certified Christmas Menace. I completed 8 out of 10 dares. Think you can beat me? Discover your own December personality: https://dareme.app/challenge/abc",
  );
  expect(challengeMessage({ personaTitle: 'Fearless Legend', completed: 5, total: 5, url: 'u' })).toContain("I'm a Certified Fearless Legend.");
});

it('reads naturally for a Warming Up card', () => {
  expect(challengeMessage({ personaTitle: 'Still Warming Up', completed: 2, total: 5, url: 'u' })).toBe(
    "Apparently, I'm still warming up. I completed 2 out of 5 dares. Think you can beat me? Discover your own December personality: u",
  );
});

it('encodes &, ? and emoji for wa.me', () => {
  const url = whatsappUrl('Dare & win? 🎄 https://dareme.app/c?x=1&y=2');
  expect(url.startsWith('https://wa.me/?text=')).toBe(true);
  const text = url.slice('https://wa.me/?text='.length);
  expect(text).not.toMatch(/[&?🎄 ]/u);
  expect(decodeURIComponent(text)).toBe('Dare & win? 🎄 https://dareme.app/c?x=1&y=2');
});
