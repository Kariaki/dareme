'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { ResultsBundle } from '@/lib/results';
import { track } from '@/lib/analytics';
import { buildSlides, type SlideSpec } from './buildSlides';
import { IntroSlide } from './slides/IntroSlide';
import { CompletionSlide } from './slides/CompletionSlide';
import { CategorySlide } from './slides/CategorySlide';
import { BehaviourSlide } from './slides/BehaviourSlide';
import { CrewSlide } from './slides/CrewSlide';
import { PersonaSlide } from './slides/PersonaSlide';
import { ShareSlide } from './slides/ShareSlide';

const SLIDE_MS = 5000;
const PERSONA_MS = 8000;
const HOLD_MS = 250;

function Slide({ spec }: { spec: SlideSpec }) {
  switch (spec.kind) {
    case 'intro': return <IntroSlide {...spec} />;
    case 'completion': return <CompletionSlide {...spec} />;
    case 'category': return <CategorySlide {...spec} />;
    case 'behaviour': return <BehaviourSlide {...spec} />;
    case 'crew': return <CrewSlide {...spec} />;
    case 'persona': return <PersonaSlide {...spec} />;
    case 'share': return <ShareSlide {...spec} />;
  }
}

/**
 * Wrapped-style story. Tap right third: next; left third: back; press and hold: pause.
 * Keyboard ←/→/Space. Auto-advances (persona slide stays longer) and stops on the last slide.
 */
export function RecapStory({ bundle, autoAdvance = true }: { bundle: ResultsBundle; autoAdvance?: boolean }) {
  const router = useRouter();
  const slides = useMemo(() => buildSlides(bundle), [bundle]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pressedAt = useRef<number | null>(null);
  const personaSeen = useRef(false);
  const last = slides.length - 1;
  const spec = slides[index];

  const go = useCallback((delta: number) => setIndex((i) => Math.min(last, Math.max(0, i + delta))), [last]);

  useEffect(() => {
    track('recap_viewed', { mode: bundle.mode, slides: slides.length });
  }, [bundle.mode, slides.length]);

  useEffect(() => {
    if (spec.kind === 'persona' && !personaSeen.current) {
      personaSeen.current = true;
      track('persona_revealed', { persona: spec.personaId, mode: bundle.mode });
    }
  }, [spec, bundle.mode]);

  useEffect(() => {
    if (!autoAdvance || paused || index >= last) return;
    const t = setTimeout(() => go(1), spec.kind === 'persona' ? PERSONA_MS : SLIDE_MS);
    return () => clearTimeout(t);
  }, [autoAdvance, paused, index, last, spec.kind, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const fromControl = (t: EventTarget | null) => t instanceof Element && Boolean(t.closest('a,button'));

  function onPointerDown(e: React.PointerEvent) {
    if (fromControl(e.target)) return;
    pressedAt.current = e.timeStamp;
    setPaused(true);
  }
  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const start = pressedAt.current;
    pressedAt.current = null;
    setPaused(false);
    if (start === null || fromControl(e.target)) return;
    if (e.timeStamp - start > HOLD_MS) return; // that was a hold, not a tap
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x < 1 / 3) go(-1);
    else if (x > 2 / 3) go(1);
  }

  const duration = spec.kind === 'persona' ? PERSONA_MS : SLIDE_MS;

  return (
    <section
      aria-roledescription="story"
      aria-label="Your December recap"
      className="fixed inset-0 z-30 mx-auto max-w-[430px] touch-manipulation select-none overflow-hidden bg-ink"
    >
      <div
        className="absolute inset-0"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { pressedAt.current = null; setPaused(false); }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div key={index} className="h-full" aria-live="polite">
          <Slide spec={spec} />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex gap-1 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]" aria-hidden>
        {slides.map((s, i) => (
          <span key={`${s.kind}-${i}`} className="h-1 flex-1 overflow-hidden rounded-full bg-cream/35">
            <span
              className="recap-progress block h-full origin-left bg-cream"
              style={
                i < index
                  ? { transform: 'scaleX(1)' }
                  : i > index
                    ? { transform: 'scaleX(0)' }
                    : autoAdvance && index < last
                      ? { animation: `recap-fill ${duration}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }
                      : { transform: 'scaleX(1)' }
              }
            />
          </span>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">Slide {index + 1} of {slides.length}</p>
      <button
        type="button"
        aria-label="Close recap"
        onClick={() => router.push(`/results/${bundle.sessionId}/share`)}
        className="absolute right-2 top-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))] grid size-11 place-items-center text-current mix-blend-difference"
      >
        <X className="size-6 text-cream" aria-hidden />
      </button>
      <style>{`@keyframes recap-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </section>
  );
}
