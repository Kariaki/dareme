import { test, expect, type Page } from '@playwright/test';

/** Runs in the page: lists every text block that leaves its card or its own box. Shared by the e2e and manual checks. */
function findCardOverflows(): string[] {
  const problems: string[] = [];
  document.querySelectorAll<HTMLElement>('[data-card-root]').forEach((root) => {
    const cell = root.closest('[data-card-cell]')?.getAttribute('data-card-cell') ?? root.dataset.layout;
    const r = root.getBoundingClientRect();
    const scale = r.width / root.offsetWidth || 1;
    const tol = 1.5 * scale;
    if (root.scrollWidth > root.offsetWidth) problems.push(`${cell}: root scrollWidth ${root.scrollWidth}`);
    root.querySelectorAll<HTMLElement>('[data-fit]').forEach((el) => {
      const e = el.getBoundingClientRect();
      const label = `${cell}: "${(el.textContent ?? '').slice(0, 30)}"`;
      if (e.left < r.left - tol || e.right > r.right + tol || e.top < r.top - tol || e.bottom > r.bottom + tol) {
        problems.push(`${label} outside card`);
      }
      if (el.scrollWidth > el.clientWidth + 1) problems.push(`${label} overflows its box (${el.scrollWidth} > ${el.clientWidth})`);
    });
  });
  return problems;
}

const SESSION = 'e2e-share-session';
const config = { mode: 'solo', difficulty: 'spicy', rounds: 10, timer: false };
const cats = { performance: 0, festive: 0, friendship: 0, mischief: 5, creativity: 0, kindness: 0, couples: 0, family: 0 };
const bundle = {
  sessionId: SESSION, mode: 'solo', config, meId: 'p1', finishedAt: 1,
  results: [{
    playerId: 'p1', nickname: 'Tomi', avatar: 'a1', personaId: 'christmas_menace',
    stats: {
      presented: 10, accepted: 8, completed: 8, skipped: 2, timedOut: 0, abandoned: 0, resolved: 10,
      completionRate: 0.8, skipRate: 0.2, completedByCategory: { ...cats, performance: 3 },
      completedByDifficulty: { chill: 1, spicy: 2, chaos: 5 }, longestStreak: 4, points: 700, rank: null, playerCount: 1,
      favouriteCategory: 'mischief',
    },
  }],
};

/** Seed solo results on this phone; optionally take Web Share away or stub it. */
async function openShare(page: Page, share: 'none' | 'abort' | 'keep' = 'none') {
  await page.addInitScript(
    ([key, value, mode]) => {
      localStorage.setItem(key, value);
      const nav = navigator as Navigator & Record<string, unknown>;
      if (mode === 'none') {
        Object.defineProperty(nav, 'share', { value: undefined, configurable: true });
        Object.defineProperty(nav, 'canShare', { value: undefined, configurable: true });
      } else if (mode === 'abort') {
        Object.defineProperty(nav, 'canShare', { value: () => true, configurable: true });
        Object.defineProperty(nav, 'share', { value: () => Promise.reject(new DOMException('cancelled', 'AbortError')), configurable: true });
      }
    },
    [`dareme:results:${SESSION}`, JSON.stringify(bundle), share] as const,
  );
  await page.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'whatsapp' }));
  await page.goto(`/results/${SESSION}/share`);
  await expect(page.getByRole('heading', { name: 'Your card is ready.' })).toBeVisible();
}

test('no card overflows', async ({ page }) => {
  await page.goto('/dev/cards?nick=WWWWWWWWWWWWWWWWWWWW&scale=0.2');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('[data-card-root]')).toHaveCount(27);
  for (const root of await page.locator('[data-card-root]').all()) {
    const size = await root.evaluate((el: HTMLElement) => ({ sw: el.scrollWidth, sh: el.scrollHeight, w: el.offsetWidth, h: el.offsetHeight }));
    expect(size.sw).toBeLessThanOrEqual(1080);
    expect(size.sh).toBeLessThanOrEqual(size.h);
  }
  expect(await page.evaluate(findCardOverflows)).toEqual([]);
  // Room cards carry a rank as well.
  await page.goto('/dev/cards?nick=WWWWWWWWWWWWWWWWWWWW&scale=0.2&rank=10');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(findCardOverflows)).toEqual([]);
});

test('share page saves an image', async ({ page }) => {
  await openShare(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save image' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  const path = await file.path();
  const { readFile } = await import('node:fs/promises');
  const bytes = await readFile(path);
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  await expect(page.getByRole('status')).toContainText('Image saved.');
});

test('share falls back to save + WhatsApp link without file sharing', async ({ page }) => {
  await openShare(page, 'none');
  const download = page.waitForEvent('download');
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Share on WhatsApp' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
  const wa = await popup;
  expect(wa.url()).toContain('https://wa.me/?text=');
  expect(decodeURIComponent(wa.url())).toContain("Apparently, I'm a Certified Christmas Menace. I completed 8 out of 10 dares.");
  await expect(page.getByRole('status')).toContainText('Add it to your Status from WhatsApp');
  // WhatsApp already opened in a new tab: no second "Open WhatsApp" button.
  await expect(page.getByRole('link', { name: 'Open WhatsApp' })).toHaveCount(0);
});

test('native share opens straight from the tap with a ready image', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __tap: number; __shared: number; __files: number };
    document.addEventListener('click', () => (w.__tap = performance.now()), true);
    const nav = navigator as Navigator & Record<string, unknown>;
    Object.defineProperty(nav, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(nav, 'share', {
      value: (data: ShareData) => { w.__shared = performance.now(); w.__files = data.files?.length ?? 0; return Promise.resolve(); },
      configurable: true,
    });
  });
  await openShare(page, 'keep');
  // The image is made ahead of the tap (iOS only allows the sheet right after a tap).
  await expect(page.locator('[data-image-ready="story"]')).toBeAttached({ timeout: 15000 });
  await page.getByRole('button', { name: 'Share on WhatsApp' }).click();
  await page.waitForFunction(() => (window as unknown as { __shared?: number }).__shared !== undefined);
  const { tap, shared, files } = await page.evaluate(() => {
    const w = window as unknown as { __tap: number; __shared: number; __files: number };
    return { tap: w.__tap, shared: w.__shared, files: w.__files };
  });
  expect(files).toBe(1);
  expect(shared - tap).toBeLessThan(100);
});

test('cancelling the share sheet shows nothing', async ({ page }) => {
  await openShare(page, 'abort');
  await page.getByRole('button', { name: 'Share on WhatsApp' }).click();
  await expect(page.getByRole('button', { name: 'Share on WhatsApp' })).toBeEnabled();
  // Scoped to the page body: Next's route announcer is also role=alert.
  await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
  await expect(page.locator('main').getByRole('status')).toHaveCount(0);
});

test('challenge link opens challenge page', async ({ page }) => {
  await openShare(page);
  await page.getByRole('button', { name: 'Challenge a friend' }).click();
  await expect(page.getByText('This creates a public link showing your nickname, persona and score for 30 days.')).toBeVisible();
  const created = page.waitForResponse('**/api/challenges');
  await page.getByRole('button', { name: 'Create link' }).click();
  const res = await created;
  test.skip(res.status() === 503, 'Supabase is not configured for this run');
  expect(res.status()).toBe(201);
  const url = await page.getByTestId('challenge-url').textContent();
  const id = url!.split('/challenge/')[1];
  // The link is reused, not created again.
  await page.reload();
  await expect(page.getByTestId('challenge-url')).toHaveText(url!);
  await page.goto(`/challenge/${id}`);
  await expect(page.getByRole('heading', { name: 'The Christmas Menace' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Beat this score' })).toHaveAttribute('href', `/play/solo?rounds=10&difficulty=spicy&from=${id}&nick=Tomi`);
  await page.getByRole('link', { name: 'Beat this score' }).click();
  await expect(page.getByText("Beating Tomi's score")).toBeVisible();
});

test('expired or unknown challenge shows recovery', async ({ page }) => {
  await page.goto('/challenge/00000000-0000-4000-8000-000000000000');
  await expect(page.getByRole('link', { name: 'Discover your own December personality' })).toBeVisible();
});
