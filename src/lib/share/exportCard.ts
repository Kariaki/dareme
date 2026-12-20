import { domToBlob } from 'modern-screenshot';
import { CARD_SIZES, type CardFormat } from '@/components/cards/formats';

export const EXPORT_TIMEOUT_MS = 8000;

export class ExportError extends Error {
  readonly name = 'ExportError';
  constructor(readonly reason: 'timeout' | 'render', cause?: unknown) {
    super(reason === 'timeout' ? 'Card export timed out' : 'Card export failed', { cause });
  }
}

async function waitForAssets(node: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready;
  const images = Array.from(node.querySelectorAll('img'));
  // A broken image must not block the card: it renders without it.
  await Promise.all(images.map((img) => img.decode().catch(() => undefined)));
}

/**
 * Renders a full-size card node (`[data-card-root]`) to a PNG in the browser.
 * Waits for fonts and images first so the export matches the preview. Nothing leaves the phone.
 */
export async function exportCard(node: HTMLElement, format: CardFormat): Promise<Blob> {
  const { width, height } = CARD_SIZES[format];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ExportError('timeout')), EXPORT_TIMEOUT_MS);
  });
  const render = (async () => {
    await waitForAssets(node);
    try {
      const blob = await domToBlob(node, { width, height, scale: 1, type: 'image/png' });
      if (!blob) throw new Error('empty image');
      return blob;
    } catch (err) {
      throw new ExportError('render', err);
    }
  })();
  try {
    return await Promise.race([render, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
