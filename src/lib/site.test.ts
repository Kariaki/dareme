import { it, expect } from 'vitest';
import { siteUrl } from './site';

it('builds absolute urls from NEXT_PUBLIC_SITE_URL', () => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://dareme.app/';
  expect(siteUrl('/challenge/abc')).toBe('https://dareme.app/challenge/abc');
  expect(siteUrl()).toBe('https://dareme.app');
});

it('falls back to localhost', () => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
  expect(siteUrl('/x')).toBe('http://localhost:3000/x');
});
