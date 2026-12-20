import { test, expect, type Browser, type Page } from '@playwright/test';

// Three phones (separate browser contexts = separate anonymous identities).
async function phone(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  return ctx.newPage();
}

async function createRoom(page: Page, nickname: string, mode = 'friends'): Promise<string> {
  await page.goto(`/room/create?mode=${mode}`);
  await page.getByLabel('Your nickname').fill(nickname);
  await page.getByRole('button', { name: 'Create room' }).click();
  await page.waitForURL(/\/room\/[A-HJ-NP-Z2-9]{6}$/);
  await expect(page.getByTestId('room-code')).toBeVisible();
  return page.url().split('/').pop()!;
}

async function joinRoom(page: Page, code: string, nickname: string) {
  await page.goto(`/room/${code}`);
  await page.getByLabel('Your nickname').fill(nickname);
  await page.getByRole('button', { name: 'Join the crew' }).click();
  await expect(page.getByTestId('room-code')).toHaveText(code);
}

async function startGame(host: Page, players: Page[]) {
  await host.getByRole('button', { name: 'Start game' }).click();
  for (const p of [host, ...players]) await p.waitForURL(/\/game$/);
}

/** Each phone acts only when the turn is its own. Returns when every phone has reached results. */
async function playToEnd(pages: Page[], decide: (i: number) => 'COMPLETE' | 'SKIP' = () => 'COMPLETE') {
  const deadline = Date.now() + Number(process.env.E2E_DEADLINE_MS ?? 120_000);
  const done = new Set<number>();
  while (done.size < pages.length) {
    if (Date.now() > deadline) {
      const where = await Promise.all(pages.map(async (p) => `${p.url()} :: ${(await p.locator('body').innerText({ timeout: 2_000 }).catch(() => '')).slice(0, 300).replace(/\s+/g, ' ')}`));
      throw new Error(`game did not finish in time\n${where.join('\n')}`);
    }
    let acted = false;
    for (const [i, page] of pages.entries()) {
      if (done.has(i)) continue;
      if (/\/results\//.test(page.url()) || (await page.getByTestId('game-over').isVisible().catch(() => false))) {
        done.add(i);
        continue;
      }
      for (const name of ['Next dare', 'DO IT', decide(i) === 'COMPLETE' ? 'Done' : 'Skip']) {
        const btn = page.getByRole('button', { name, exact: true });
        if (await btn.isVisible().catch(() => false) && (await btn.isEnabled({ timeout: 500 }).catch(() => false))) {
          // The screen may move on between the check and the click (another phone acted): don't wait for it.
          acted = await btn.click({ timeout: 2_000 }).then(() => true, () => false);
          if (process.env.E2E_LOG) console.log(new Date().toISOString(), 'phone', i, name, acted);
          break;
        }
      }
    }
    if (!acted) await pages[0].waitForTimeout(150);
  }
}

test('host creates, two join, everyone sees the lobby update', async ({ browser }) => {
  const [host, bo, cy] = [await phone(browser), await phone(browser), await phone(browser)];
  const code = await createRoom(host, 'Ada');
  await expect(host.getByTestId('player-count')).toHaveText('1/10');
  await joinRoom(bo, code, 'Bo');
  await expect(host.getByTestId('player-count')).toHaveText('2/10');
  await joinRoom(cy, code, 'Cy');
  for (const p of [host, bo, cy]) {
    await expect(p.getByTestId('player-count')).toHaveText('3/10');
    await expect(p.getByTestId('player')).toHaveCount(3);
  }
  await expect(bo.getByRole('button', { name: 'Start game' })).toHaveCount(0);
  await expect(host.getByRole('button', { name: 'Start game' })).toBeEnabled();
});

test('play a 5-round game to results', async ({ browser }) => {
  const pages = [await phone(browser), await phone(browser), await phone(browser)];
  const code = await createRoom(pages[0], 'Ada');
  await joinRoom(pages[1], code, 'Bo');
  await joinRoom(pages[2], code, 'Cy');
  if (process.env.E2E_LOG) console.log('joined');
  await startGame(pages[0], pages.slice(1));
  if (process.env.E2E_LOG) console.log('started');
  await playToEnd(pages, (i) => (i === 2 ? 'SKIP' : 'COMPLETE'));

  // Every phone lands on the same results; final scores match on all three.
  const bundles = [];
  for (const p of pages) {
    await p.waitForURL(/\/results\/[0-9a-f-]{36}$/, { timeout: 20_000 });
    const sessionId = p.url().split('/').pop()!;
    const res = await p.request.get(`/api/results/${sessionId}`);
    expect(res.status()).toBe(200);
    bundles.push(await res.json());
  }
  const scores = (b: { results: { nickname: string; stats: { points: number } }[] }) =>
    Object.fromEntries(b.results.map((r) => [r.nickname, r.stats.points]));
  expect(scores(bundles[1])).toEqual(scores(bundles[0]));
  expect(scores(bundles[2])).toEqual(scores(bundles[0]));
  expect(scores(bundles[0]).Cy).toBe(0); // Cy skipped everything: 0 points, no deductions
  expect(scores(bundles[0]).Ada).toBeGreaterThan(0);
  expect(new Set(bundles.map((b) => b.meId)).size).toBe(3);
  for (const b of bundles) expect(b.results.every((r: { stats: { resolved: number } }) => r.stats.resolved === 5)).toBe(true);
});

test('refresh mid-turn resumes', async ({ browser }) => {
  const [host, bo] = [await phone(browser), await phone(browser)];
  const code = await createRoom(host, 'Ada');
  await joinRoom(bo, code, 'Bo');
  await startGame(host, [bo]);
  await host.getByRole('button', { name: 'Next dare' }).click();
  const dare = await host.getByTestId('dare-text').textContent();
  const turn = await host.getByTestId('turn-stage').getAttribute('data-turn');
  await host.reload();
  await expect(host.getByTestId('dare-text')).toHaveText(dare!);
  await expect(host.getByTestId('turn-stage')).toHaveAttribute('data-turn', turn!);
  // The other phone refreshes too and still sees whose turn it is.
  await bo.reload();
  await expect(bo.getByText("Ada, you're up")).toBeVisible();
  await expect(bo.getByText(dare!)).toBeVisible();
  // And play carries on.
  await host.getByRole('button', { name: 'DO IT' }).click();
  await host.getByRole('button', { name: 'Done' }).click();
  await expect(bo.getByRole('button', { name: 'Next dare' })).toBeVisible();
});

test('host skips a stalled player', async ({ browser }) => {
  const [host, bo] = [await phone(browser), await phone(browser)];
  const code = await createRoom(host, 'Ada');
  await joinRoom(bo, code, 'Bo');
  await startGame(host, [bo]);
  await host.getByRole('button', { name: 'Next dare' }).click();
  await host.getByRole('button', { name: 'Skip' }).click();
  // Bo's turn: Bo goes idle. After the (shortened) idle window the host is offered "Skip turn".
  await expect(bo.getByRole('button', { name: 'Next dare' })).toBeVisible();
  await expect(bo.getByRole('button', { name: 'Skip turn' })).toHaveCount(0);
  const skip = host.getByRole('button', { name: 'Skip turn' });
  await expect(skip).toBeVisible({ timeout: 15_000 });
  await skip.click();
  // Round 2 starts with the host; Bo's phone shows the new turn.
  await expect(host.getByRole('button', { name: 'Next dare' })).toBeVisible();
  await expect(host.getByTestId('turn-stage')).toHaveAttribute('data-turn', /^2:/);
  await expect(bo.getByTestId('turn-stage')).toHaveAttribute('data-turn', /^2:/);
});

test('join a started room', async ({ browser }) => {
  const [host, bo, late] = [await phone(browser), await phone(browser), await phone(browser)];
  const code = await createRoom(host, 'Ada');
  await joinRoom(bo, code, 'Bo');
  await startGame(host, [bo]);
  await late.goto(`/room/${code}`);
  await expect(late.getByTestId('room-error')).toContainText('This game already started.');
  await expect(late.getByRole('link', { name: 'Create a room' })).toBeVisible();
  await late.goto('/room/ZZZZZZ');
  await expect(late.getByTestId('room-error')).toContainText('No room with that code.');
});

test('couples room is capped at two', async ({ browser }) => {
  const [host, bo, cy] = [await phone(browser), await phone(browser), await phone(browser)];
  const code = await createRoom(host, 'Ada', 'couples');
  await expect(host.getByTestId('player-count')).toHaveText('1/2');
  await expect(host.getByRole('button', { name: 'Start game' })).toBeDisabled();
  await joinRoom(bo, code, 'Bo');
  await expect(host.getByRole('button', { name: 'Start game' })).toBeEnabled();
  await cy.goto(`/room/${code}`);
  await expect(cy.getByTestId('room-error')).toContainText('This crew is full.');
});
