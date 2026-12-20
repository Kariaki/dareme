import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { PERSONAS } from '@/engine/personas';
import type { PersonaId } from '@/engine/types';
import { sanitiseNickname } from '@/engine/nickname';
import { PersonaCard } from '@/components/cards/PersonaCard';
import { CardPreview } from '@/components/cards/CardPreview';
import { CARD_FORMATS, FORMAT_LABELS, type CardFormat } from '@/components/cards/formats';
import { sampleResult } from '@/components/cards/samples';

const IDS = Object.keys(PERSONAS) as PersonaId[];

/**
 * Development-only gallery: every persona × format with sample results.
 * Query: ?nick=NAME, ?persona=id, ?format=story|portrait|square, ?rank=2, ?scale=0.3
 */
export default function DevCardsPage({ searchParams }: PageProps<'/dev/cards'>) {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <Suspense fallback={<p className="p-6">Loading cards…</p>}>
      <Gallery searchParams={searchParams} />
    </Suspense>
  );
}

async function Gallery({ searchParams }: Pick<PageProps<'/dev/cards'>, 'searchParams'>) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const nickname = sanitiseNickname(one(q.nick) ?? '') ?? 'Tomi';
  const persona = one(q.persona);
  const format = one(q.format);
  const rank = one(q.rank) ? Number(one(q.rank)) : null;
  const scale = Number(one(q.scale) ?? '0.3') || 0.3;
  const ids = IDS.filter((id) => !persona || id === persona);
  const formats = CARD_FORMATS.filter((f) => !format || f === format) as CardFormat[];

  return (
    <main className="flex flex-col gap-12 p-6">
      <h1 className="font-display text-3xl font-black">Cards · {nickname}</h1>
      {ids.map((id) => (
        <section key={id} className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-bold">{PERSONAS[id].title} <span className="text-cream/50">({id})</span></h2>
          <div className="flex flex-wrap items-start gap-6">
            {formats.map((f) => (
              <figure key={f} className="flex flex-col gap-2" data-card-cell={`${id}:${f}`}>
                <CardPreview format={f} width={1080 * scale}>
                  <PersonaCard result={sampleResult(id, { nickname, stats: { ...sampleResult(id).stats, rank, playerCount: rank ? 6 : 1 } })} format={f} date="DEC 2026" />
                </CardPreview>
                <figcaption className="text-sm text-cream/60">{FORMAT_LABELS[f]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
