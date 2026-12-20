import { expect, test, type Page } from '@playwright/test';
import { applyAction, createGame, currentTurn } from '../src/engine';
import { PERSONAS } from '../src/engine/personas';
import { DARES } from '../src/content/dares';
import type { GameState } from '../src/engine/types';

// Before track 1's persona engine merges, only check that a persona title renders.
// With the real engine, run with E2E_REAL_PERSONAS=1 to check the exact personas.
const REAL_PERSONAS = process.env.E2E_REAL_PERSONAS === '1';
const ANY_PERSONA = new RegExp(
  Object.values(PERSONAS).map((p) => p.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
);

async function startSolo(page: Page, nickname = 'Tomi') {
  await page.goto('/');
  await page.getByRole('link', { name: 'Play solo' }).click();
  await page.getByLabel(/your nickname/i).fill(nickname);
  await page.getByRole('radio', { name: '5', exact: true }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.waitForURL(/\/game\//);
  await page.getByRole('button', { name: 'Skip intro' }).click();
}

async function reveal(page: Page) {
  await page.getByRole('button', { name: /reveal my dare|next dare/i }).click();
  await expect(page.getByRole('button', { name: /do it/i })).toBeVisible();
}

async function playRound(page: Page, choice: 'complete' | 'skip', revealed = false) {
  if (!revealed) await reveal(page);
  if (choice === 'complete') {
    await page.getByRole('button', { name: /do it/i }).click();
    await page.getByRole('button', { name: 'Done' }).click();
  } else {
    await page.getByRole('button', { name: /skip this one/i }).click();
  }
}

async function personaHeading(page: Page) {
  // The game-over screen moves on by itself; then step through the story to the persona slide.
  await expect(page.getByRole('heading', { name: 'Your December. Unfiltered.' })).toBeVisible({ timeout: 15_000 });
  const heading = page.getByRole('heading', { name: ANY_PERSONA });
  for (let i = 0; i < 8 && !(await heading.isVisible()); i++) await page.keyboard.press('ArrowRight');
  await expect(heading).toBeVisible();
  return heading;
}

test('solo game to persona', async ({ page }) => {
  await startSolo(page);
  for (let i = 0; i < 5; i++) await playRound(page, 'complete');
  await expect(page.getByRole('heading', { name: /the dares are over/i })).toBeVisible();
  await page.waitForURL(/\/results\//);
  const heading = await personaHeading(page);
  if (REAL_PERSONAS) await expect(heading).toHaveText('Fearless Legend');
});

test('skip everything', async ({ page }) => {
  await startSolo(page);
  for (let i = 0; i < 5; i++) {
    await playRound(page, 'skip');
    if (i < 4) await expect(page.getByTestId('round-feedback')).toContainText('Strategic retreat? Interesting.');
  }
  const heading = await personaHeading(page);
  if (REAL_PERSONAS) await expect(heading).toHaveText('Professional Chicken');
});

test('resumes after reload mid-dare', async ({ page }) => {
  await startSolo(page);
  await playRound(page, 'complete');
  await reveal(page);
  await page.getByRole('button', { name: /do it/i }).click();
  const dareText = await page.locator('#active-dare').innerText();
  const score = await page.getByLabel(/^score /i).getAttribute('aria-label');
  await page.reload();
  await expect(page.locator('#active-dare')).toHaveText(dareText);
  await expect(page.getByLabel(/^score /i)).toHaveAttribute('aria-label', score!);
  expect(score).not.toBe('Score 0'); // the completed first dare scored
  await expect(page.getByText(/round 2\/5/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done' })).toBeEnabled();
});

test('plays offline after load', async ({ page, context }) => {
  await startSolo(page);
  await reveal(page);
  await context.setOffline(true);
  await playRound(page, 'complete', true);
  for (let i = 0; i < 4; i++) await playRound(page, i % 2 ? 'skip' : 'complete');
  await personaHeading(page);
  await expect(page).toHaveURL(/\/results\//);
  await context.setOffline(false);
});

test('unknown game shows recovery', async ({ page }) => {
  await page.goto('/game/not-a-real-game');
  await expect(page.getByRole('heading', { name: /game not found/i })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Play solo' })).toHaveAttribute('href', '/play/solo');
});

test.describe('small screen', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('long dare fits small screen', async ({ page }) => {
    // Put the longest dare we ship on screen, mid-turn, then check the buttons are reachable.
    const longest = [...DARES].sort((a, b) => (b.text + (b.instructions ?? '')).length - (a.text + (a.instructions ?? '')).length)[0];
    const now = Date.now();
    let s: GameState = createGame({ id: 'e2e-long', config: { mode: 'solo', difficulty: 'chaos', rounds: 5, timer: false }, host: { id: 'me', nickname: 'WWWWWWWWWWWWWWWWWWWW', avatar: 'crown' }, seed: 1, now });
    const step = (type: 'START' | 'REVEAL' | 'ACCEPT') => {
      const turn = currentTurn(s);
      const r = applyAction(s, type === 'START' ? { type, by: 'me' } : { type, by: 'me', turnId: turn!.id }, now, [longest]);
      if (!r.ok) throw new Error(r.error);
      s = r.state;
    };
    step('START');
    step('REVEAL');
    await page.goto('/');
    await page.evaluate((state) => localStorage.setItem(`dareme:game:${state.id}`, JSON.stringify(state)), s);
    await page.goto(`/game/${s.id}`);
    await expect(page.getByText(longest.text)).toBeVisible();
    await expect(page.getByRole('button', { name: /do it/i })).toBeInViewport();
    await page.getByRole('button', { name: /do it/i }).click();
    const done = page.getByRole('button', { name: 'Done' });
    await expect(done).toBeInViewport();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(320);
  });

  test('persona slide fits small screen', async ({ page }) => {
    await startSolo(page, 'WWWWWWWWWWWWWWWWWWWW');
    for (let i = 0; i < 5; i++) await playRound(page, i % 2 ? 'skip' : 'complete');
    const heading = await personaHeading(page);
    await page.waitForTimeout(2000); // let the reveal animation settle
    const description = heading.locator('xpath=following-sibling::p').last();
    await expect(description).toBeVisible();
    const box = await description.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(568);
  });

  test('longest persona title fits small screen', async ({ page }) => {
    const stats = {
      presented: 20, accepted: 20, completed: 19, skipped: 1, timedOut: 0, abandoned: 0, resolved: 20,
      completionRate: 0.95, skipRate: 0.05,
      completedByCategory: { performance: 10, festive: 2, friendship: 2, mischief: 1, creativity: 4, kindness: 0, couples: 0, family: 0 },
      completedByDifficulty: { chill: 5, spicy: 7, chaos: 7 },
      longestStreak: 14, points: 1625, rank: null, playerCount: 1, favouriteCategory: 'performance',
    };
    const bundle = {
      sessionId: 'e2e-main', mode: 'solo', config: { mode: 'solo', difficulty: 'chaos', rounds: 20, timer: false }, meId: 'me', finishedAt: 1,
      results: [{ playerId: 'me', nickname: 'WWWWWWWWWWWWWWWWWWWW', avatar: 'crown', personaId: 'main_character', stats }],
    };
    await page.goto('/');
    await page.evaluate((b) => localStorage.setItem(`dareme:results:${b.sessionId}`, JSON.stringify(b)), bundle);
    await page.goto(`/results/${bundle.sessionId}`);
    const heading = await personaHeading(page);
    await expect(heading).toHaveText('Main Character of the Season');
    await page.waitForTimeout(2000);
    const description = heading.locator('xpath=following-sibling::p').last();
    const box = await description.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(568);
  });
});
