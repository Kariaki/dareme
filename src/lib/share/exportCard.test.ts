// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest';

const domToBlob = vi.fn();
vi.mock('modern-screenshot', () => ({ domToBlob: (...args: unknown[]) => domToBlob(...args) }));

const { exportCard, ExportError } = await import('./exportCard');

let resolveFonts: () => void;
const png = new Blob(['png'], { type: 'image/png' });

beforeEach(() => {
  domToBlob.mockReset();
  domToBlob.mockResolvedValue(png);
  const ready = new Promise<void>((r) => (resolveFonts = r));
  Object.defineProperty(document, 'fonts', { value: { ready }, configurable: true });
});
afterEach(() => vi.useRealTimers());

it('waits for fonts before export', async () => {
  const node = document.createElement('div');
  const done = exportCard(node, 'story');
  await new Promise((r) => setTimeout(r, 10));
  expect(domToBlob).not.toHaveBeenCalled();
  resolveFonts();
  await expect(done).resolves.toBe(png);
  expect(domToBlob).toHaveBeenCalledTimes(1);
});

it('waits for every image inside the card to decode', async () => {
  resolveFonts();
  const node = document.createElement('div');
  const img = document.createElement('img');
  let decoded!: () => void;
  img.decode = () => new Promise<void>((r) => (decoded = r));
  node.appendChild(img);
  const done = exportCard(node, 'square');
  await new Promise((r) => setTimeout(r, 10));
  expect(domToBlob).not.toHaveBeenCalled();
  decoded();
  await done;
  expect(domToBlob).toHaveBeenCalledTimes(1);
});

it('a broken image does not block the export', async () => {
  resolveFonts();
  const node = document.createElement('div');
  const img = document.createElement('img');
  img.decode = () => Promise.reject(new Error('broken'));
  node.appendChild(img);
  await expect(exportCard(node, 'square')).resolves.toBe(png);
});

it.each([
  ['story', 1080, 1920],
  ['portrait', 1080, 1350],
  ['square', 1080, 1080],
] as const)('passes exact size for each format (%s)', async (format, width, height) => {
  resolveFonts();
  const node = document.createElement('div');
  await exportCard(node, format);
  expect(domToBlob).toHaveBeenCalledWith(node, expect.objectContaining({ width, height, scale: 1, type: 'image/png' }));
});

it('times out with ExportError', async () => {
  vi.useFakeTimers();
  resolveFonts();
  domToBlob.mockReturnValue(new Promise(() => {}));
  const done = exportCard(document.createElement('div'), 'story');
  const check = expect(done).rejects.toMatchObject({ name: 'ExportError', reason: 'timeout' });
  await vi.advanceTimersByTimeAsync(8000);
  await check;
});

it('a render failure is an ExportError with reason render', async () => {
  resolveFonts();
  domToBlob.mockRejectedValue(new Error('canvas tainted'));
  const err = await exportCard(document.createElement('div'), 'story').catch((e) => e);
  expect(err).toBeInstanceOf(ExportError);
  expect(err.reason).toBe('render');
});
