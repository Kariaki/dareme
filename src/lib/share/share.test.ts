// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach, describe } from 'vitest';
import { copyText, saveImage, shareCard } from './share';

const blob = new Blob(['png'], { type: 'image/png' });
const input = { blob, text: 'hello', filename: 'dareme.png' };
const nav = navigator as Navigator & { canShare?: unknown; share?: unknown };

function stubShare(canShare: boolean, share: () => Promise<void>) {
  const s = vi.fn((data: ShareData) => (void data, share()));
  Object.defineProperty(nav, 'canShare', { value: vi.fn(() => canShare), configurable: true });
  Object.defineProperty(nav, 'share', { value: s, configurable: true });
  return s;
}

afterEach(() => {
  delete (nav as { canShare?: unknown }).canShare;
  delete (nav as { share?: unknown }).share;
  vi.restoreAllMocks();
});

it('shares the PNG as a file with the text', async () => {
  const share = stubShare(true, async () => {});
  await expect(shareCard(input)).resolves.toBe('shared');
  const arg = share.mock.calls[0][0];
  expect(arg.text).toBe('hello');
  expect(arg.files?.[0]).toBeInstanceOf(File);
  expect(arg.files?.[0].name).toBe('dareme.png');
  expect(arg.files?.[0].type).toBe('image/png');
});

it('falls back when files cannot be shared', async () => {
  const share = stubShare(false, async () => {});
  await expect(shareCard(input)).resolves.toBe('unsupported');
  expect(share).not.toHaveBeenCalled();
});

it('falls back when the browser has no Web Share at all', async () => {
  await expect(shareCard(input)).resolves.toBe('unsupported');
});

it('cancel is not an error', async () => {
  stubShare(true, async () => { throw new DOMException('cancelled', 'AbortError'); });
  await expect(shareCard(input)).resolves.toBe('cancelled');
});

it('a refused share (e.g. lost user activation) falls back instead of throwing', async () => {
  stubShare(true, async () => { throw new DOMException('no gesture', 'NotAllowedError'); });
  await expect(shareCard(input)).resolves.toBe('unsupported');
});

describe('saveImage', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:card');
    URL.revokeObjectURL = vi.fn();
  });

  it('downloads through an <a download> link', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(saveImage(blob, 'dareme.png')).toBe('downloaded');
    const a = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(a.download).toBe('dareme.png');
    expect(a.href).toBe('blob:card');
  });

  it('on iPhone opens the image in a new tab with a save hint', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    const doc = document.implementation.createHTMLDocument('');
    const open = vi.spyOn(window, 'open').mockReturnValue({ document: doc } as unknown as Window);
    expect(saveImage(blob, 'dareme.png')).toBe('opened');
    expect(open).toHaveBeenCalled();
    expect(doc.body.textContent).toContain('Press and hold to save');
    expect(doc.querySelector('img')?.getAttribute('src')).toBe('blob:card');
  });

  it('on iPhone with popups blocked still downloads', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    vi.spyOn(window, 'open').mockReturnValue(null);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(saveImage(blob, 'dareme.png')).toBe('downloaded');
  });
});

describe('copyText', () => {
  it('uses the clipboard API', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await expect(copyText('x')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('x');
  });

  it('returns false when copying is impossible', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('denied'); } }, configurable: true });
    document.execCommand = vi.fn(() => false);
    await expect(copyText('x')).resolves.toBe(false);
  });
});
