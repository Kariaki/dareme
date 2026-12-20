export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported';

/**
 * Native share sheet with the PNG attached (Android Chrome, iOS Safari).
 * 'shared' means the player picked a target: it is intent, not delivery.
 * 'unsupported' means the caller should fall back to save image + wa.me link.
 */
export async function shareCard({ blob, text, filename }: { blob: Blob; text: string; filename: string }): Promise<ShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return 'unsupported';
  }
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  if (!navigator.canShare({ files: [file] })) return 'unsupported';
  try {
    await navigator.share({ files: [file], text });
    return 'shared';
  } catch (err) {
    // The player closed the sheet: not an error, nothing to show.
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    // NotAllowedError (user activation expired during export), DataError, …: use the fallback.
    return 'unsupported';
  }
}

function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function download(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * Saves the PNG. iOS Safari saves downloads to Files, not Photos, so there the image opens in a
 * new tab with a "Press and hold to save" hint; if the tab is blocked it downloads instead.
 */
export function saveImage(blob: Blob, filename: string): 'downloaded' | 'opened' {
  const url = URL.createObjectURL(blob);
  if (isIOS()) {
    const tab = window.open('', '_blank');
    if (tab) {
      const doc = tab.document;
      doc.title = filename;
      doc.body.style.cssText = 'margin:0;background:#0B0B0B;color:#F9F5E6;font:600 18px system-ui;text-align:center';
      const hint = doc.createElement('p');
      hint.textContent = 'Press and hold to save';
      hint.style.cssText = 'padding:16px;margin:0';
      const img = doc.createElement('img');
      img.src = url;
      img.alt = 'Your DARE ME! card';
      img.style.cssText = 'max-width:100%;height:auto;display:block;margin:0 auto';
      doc.body.append(hint, img);
      return 'opened';
    }
  }
  download(url, filename);
  // Give the browser time to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}

/** Copies text; true when it worked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
