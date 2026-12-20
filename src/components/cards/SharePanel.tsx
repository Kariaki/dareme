'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Download, Link2, MessageCircle, Play, RotateCcw } from 'lucide-react';
import { Button, buttonClasses } from '@/components/ui/Button';
import { PERSONAS } from '@/engine/personas';
import type { PlayerResult } from '@/engine/types';
import { track } from '@/lib/analytics';
import { loadResults, type ResultsBundle } from '@/lib/results';
import { siteUrl } from '@/lib/site';
import { exportCard } from '@/lib/share/exportCard';
import { challengeMessage, whatsappUrl } from '@/lib/share/messages';
import { copyText, saveImage, shareCard } from '@/lib/share/share';
import { CardPreview } from './CardPreview';
import { CARD_FORMATS, CARD_SIZES, FORMAT_LABELS, type CardFormat } from './formats';
import { PersonaCard } from './PersonaCard';

const EXPORT_FAILED = "Couldn't make the image. Try again or save a screenshot.";
const STATUS_HINT = 'Image saved. Add it to your Status from WhatsApp → Status → camera icon';
const CONSENT = 'This creates a public link showing your nickname, persona and score for 30 days.';

type Notice = { tone: 'info' | 'error'; text: string; retry?: () => void; waLink?: string } | null;
type Loaded = { bundle: ResultsBundle; me: PlayerResult } | null | 'loading';

const challengeKey = (sessionId: string) => `dareme:challenge:${sessionId}`;

function readSavedChallenge(sessionId: string): string | null {
  try {
    return localStorage.getItem(challengeKey(sessionId));
  } catch {
    return null;
  }
}

function filename(me: PlayerResult, format: CardFormat): string {
  return `dareme-${me.personaId.replace(/_/g, '-')}-${format}.png`;
}

/** Share screen: card preview, format switch, and the share / save / challenge actions. */
export function SharePanel({ sessionId }: { sessionId: string }) {
  const [loaded, setLoaded] = useState<Loaded>('loading');
  const [format, setFormat] = useState<CardFormat>('story');
  const [busy, setBusy] = useState<'share' | 'save' | 'challenge' | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [consent, setConsent] = useState(false);
  const [challengeUrl, setChallengeUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewWidth, setPreviewWidth] = useState(300);

  useEffect(() => {
    let live = true;
    loadResults(sessionId).then((bundle) => {
      if (!live) return;
      const me = bundle?.results.find((r) => r.playerId === bundle.meId);
      setLoaded(bundle && me ? { bundle, me } : null);
      setChallengeUrl(readSavedChallenge(sessionId));
    });
    return () => {
      live = false;
    };
  }, [sessionId]);

  useEffect(() => {
    const el = previewRef.current?.parentElement;
    if (!el) return;
    // Keep the main action above the fold: the preview takes at most ~half the screen height.
    const fit = () => {
      const { width, height } = CARD_SIZES[format];
      setPreviewWidth(Math.floor(Math.min(340, el.clientWidth, (window.innerHeight * 0.5 * width) / height)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loaded, format]);

  // PNGs made ahead of the tap, one per format. iOS only opens the share sheet right after a tap,
  // so the Share tap must not wait for an export.
  const images = useRef(new Map<CardFormat, Blob>());
  const [readyFormat, setReadyFormat] = useState<CardFormat | null>(null);

  /** Exports the card currently in the preview (its own data-format decides the size). */
  const makeImage = useCallback(async (): Promise<Blob | null> => {
    const node = previewRef.current?.querySelector<HTMLElement>('[data-card-root]');
    const nodeFormat = node?.dataset.format as CardFormat | undefined;
    if (!node || !nodeFormat) return null;
    const cached = images.current.get(nodeFormat);
    if (cached) return cached;
    try {
      const blob = await exportCard(node, nodeFormat);
      images.current.set(nodeFormat, blob);
      track('image_generated', { format: nodeFormat });
      return blob;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!loaded || loaded === 'loading') return;
    let live = true;
    setReadyFormat(images.current.has(format) ? format : null);
    // Let the preview for this format paint first.
    const t = setTimeout(() => {
      makeImage().then((blob) => {
        if (live && blob) setReadyFormat(format);
      });
    }, 50);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [loaded, format, makeImage]);

  if (loaded === 'loading') {
    return <p className="m-auto text-cream/70" role="status">Loading your card…</p>;
  }
  if (!loaded) {
    return (
      <div className="m-auto flex flex-col items-center gap-6 text-center">
        <h1 className="font-display text-3xl font-black">We couldn&apos;t find these results on this phone.</h1>
        <Link href="/play" className={buttonClasses('primary', 'lg')}>
          <span className="flex-1 text-center">Play a game</span>
        </Link>
      </div>
    );
  }

  const { bundle, me } = loaded;
  const persona = PERSONAS[me.personaId];
  const isRoom = bundle.results.length > 1;
  const rank = isRoom ? me.stats.rank : null;
  const message = (url: string) =>
    challengeMessage({ personaTitle: persona.title, completed: me.stats.completed, total: me.stats.resolved, url });

  async function onShare() {
    setBusy('share');
    setNotice(null);
    const blob = await makeImage();
    if (!blob) {
      setBusy(null);
      setNotice({ tone: 'error', text: EXPORT_FAILED, retry: onShare });
      return;
    }
    const text = message(challengeUrl ?? siteUrl());
    const outcome = await shareCard({ blob, text, filename: filename(me, format) });
    if (outcome === 'shared') {
      track('share_initiated', { method: 'native', format });
    } else if (outcome === 'unsupported') {
      saveImage(blob, filename(me, format));
      track('image_saved', { format, via: 'share_fallback' });
      track('share_initiated', { method: 'wa_link', format });
      const wa = whatsappUrl(text);
      // Not 'noopener' in the features: that makes window.open return null even when the tab opened.
      const tab = window.open(wa, '_blank');
      if (tab) tab.opener = null;
      setNotice({ tone: 'info', text: STATUS_HINT, waLink: tab ? undefined : wa });
    }
    // 'cancelled': the player closed the sheet. Nothing to log or show.
    setBusy(null);
  }

  async function onSave() {
    setBusy('save');
    setNotice(null);
    const blob = await makeImage();
    setBusy(null);
    if (!blob) {
      setNotice({ tone: 'error', text: EXPORT_FAILED, retry: onSave });
      return;
    }
    const how = saveImage(blob, filename(me, format));
    track('image_saved', { format });
    setNotice({ tone: 'info', text: how === 'opened' ? 'Your card opened in a new tab. Press and hold it to save.' : 'Image saved.' });
  }

  async function createChallenge() {
    setBusy('challenge');
    setNotice(null);
    const body = isRoom
      ? { source: 'room', sessionId: bundle.sessionId, playerId: me.playerId }
      : {
          source: 'solo', nickname: me.nickname, personaId: me.personaId, completed: me.stats.completed,
          total: me.stats.resolved, points: me.stats.points, config: bundle.config,
        };
    try {
      const res = await fetch('/api/challenges', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (res.status === 429) throw new Error('Too many links right now. Try again in a minute.');
      if (!res.ok) throw new Error("Couldn't create the link. Try again.");
      const { url } = (await res.json()) as { url: string };
      setChallengeUrl(url);
      setConsent(false);
      try {
        localStorage.setItem(challengeKey(sessionId), url);
      } catch {
        // Private mode: the link still works for this visit.
      }
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : "Couldn't create the link. Try again." });
    } finally {
      setBusy(null);
    }
  }

  async function onCopy(url: string) {
    const ok = await copyText(message(url));
    setCopied(ok);
    if (ok) track('share_initiated', { method: 'copy_link' });
    else setNotice({ tone: 'error', text: `Couldn't copy. Your link: ${url}` });
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-black leading-none">Your card is ready.</h1>

      <div className="flex justify-center">
        <div ref={previewRef} data-image-ready={readyFormat ?? undefined} className="overflow-hidden rounded-2xl shadow-[0_8px_0_#000]">
          <CardPreview format={format} width={previewWidth}>
            <PersonaCard result={me} format={format} rank={rank} />
          </CardPreview>
        </div>
      </div>

      <div role="radiogroup" aria-label="Card size" className="grid grid-cols-3 gap-2">
        {CARD_FORMATS.map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={format === f}
            onClick={() => { setFormat(f); setNotice(null); }}
            className={`min-h-11 rounded-full px-2 text-sm font-bold ring-2 ring-cream/40 ${format === f ? 'bg-cream text-ink' : 'text-cream'}`}
          >
            {FORMAT_LABELS[f]}
          </button>
        ))}
      </div>

      {notice ? (
        <div role={notice.tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl p-4 text-sm font-semibold ${notice.tone === 'error' ? 'bg-cherry text-cream' : 'bg-cream text-ink'}`}>
          <p>{notice.text}</p>
          {notice.retry ? (
            <button type="button" onClick={notice.retry} className="mt-2 min-h-11 font-black underline underline-offset-4">Retry</button>
          ) : null}
          {notice.waLink ? (
            <a href={notice.waLink} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-black underline underline-offset-4">Open WhatsApp</a>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <Button variant="whatsapp" size="lg" icon={MessageCircle} onClick={onShare} disabled={busy !== null}>
          {busy === 'share' ? 'Making your image…' : 'Share on WhatsApp'}
        </Button>
        <Button variant="secondary" icon={Download} onClick={onSave} disabled={busy !== null}>
          {busy === 'save' ? 'Making your image…' : 'Save image'}
        </Button>

        {challengeUrl ? (
          <div className="flex flex-col gap-2 rounded-2xl p-4 ring-2 ring-cream/30">
            <p className="text-sm font-bold">Your challenge link (live for 30 days)</p>
            <p className="break-all text-sm text-cream/80" data-testid="challenge-url">{challengeUrl}</p>
            <a
              href={whatsappUrl(message(challengeUrl))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('share_initiated', { method: 'wa_challenge' })}
              className={buttonClasses('whatsapp', 'md')}
            >
              <MessageCircle className="size-6 shrink-0" aria-hidden />
              <span className="flex-1 text-center">Send the challenge</span>
            </a>
            <Button variant="ghost" icon={Copy} onClick={() => onCopy(challengeUrl)}>{copied ? 'Copied!' : 'Copy challenge'}</Button>
          </div>
        ) : consent ? (
          <div className="flex flex-col gap-3 rounded-2xl p-4 ring-2 ring-cream/30">
            <p className="text-sm">{CONSENT}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => setConsent(false)} disabled={busy !== null}>Not now</Button>
              <Button onClick={createChallenge} disabled={busy !== null}>{busy === 'challenge' ? 'Creating…' : 'Create link'}</Button>
            </div>
          </div>
        ) : (
          <Button variant="primary" icon={Link2} onClick={() => setConsent(true)} disabled={busy !== null}>Challenge a friend</Button>
        )}

        <Link href={`/results/${encodeURIComponent(sessionId)}`} className={buttonClasses('ghost', 'md')}>
          <RotateCcw className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-center">Replay recap</span>
        </Link>
        <Link href="/play" className={buttonClasses('ghost', 'md')} onClick={() => track('replay', { from: 'share' })}>
          <Play className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-center">Play again</span>
        </Link>
      </div>
      <p className="text-center text-xs text-cream/60">Your card is made on this phone. Nothing is posted unless you share it.</p>
    </div>
  );
}
