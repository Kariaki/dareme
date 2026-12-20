// @vitest-environment jsdom
import { it, expect, describe, beforeEach } from 'vitest';
import { render, within } from '@testing-library/react';
import { PERSONAS } from '@/engine/personas';
import type { PersonaId } from '@/engine/types';
import { PersonaCard } from './PersonaCard';
import { CARD_SIZES, type CardFormat } from './formats';
import { sampleResult } from './samples';

const IDS = Object.keys(PERSONAS) as PersonaId[];
const FORMATS: CardFormat[] = ['story', 'portrait', 'square'];

beforeEach(() => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://dareme.app';
});

describe.each(IDS)('%s card', (id) => {
  it.each(FORMATS)('renders title, nickname, domain and a stat (%s)', (format) => {
    const result = sampleResult(id, { nickname: 'Tomi' });
    const { container } = render(<PersonaCard result={result} format={format} />);
    const root = container.querySelector<HTMLElement>('[data-card-root]')!;
    expect(root).toBeTruthy();
    expect(root.style.width).toBe(`${CARD_SIZES[format].width}px`);
    expect(root.style.height).toBe(`${CARD_SIZES[format].height}px`);
    const card = within(root);
    expect(card.getByText(PERSONAS[id].title)).toBeInTheDocument();
    expect(card.getByText('Tomi')).toBeInTheDocument();
    expect(card.getByText('dareme.app')).toBeInTheDocument();
    expect(card.getByText(PERSONAS[id].tagline)).toBeInTheDocument();
    expect(card.getByText("What's your December personality?")).toBeInTheDocument();
    expect(root.querySelector('[data-card-stat]')?.textContent).toMatch(/\d/);
    expect(root.querySelector('button, a, input')).toBeNull();
  });
});

it('solo card has no rank', () => {
  const { container } = render(<PersonaCard result={sampleResult('detty_champion')} format="story" />);
  expect(container.querySelector('[data-card-rank]')).toBeNull();
  expect(container.textContent).not.toMatch(/#\d/);
});

it('room card shows the rank', () => {
  const { container } = render(<PersonaCard result={sampleResult('detty_champion')} format="story" rank={2} />);
  expect(container.querySelector('[data-card-rank]')?.textContent).toContain('#2');
});

it('layouts differ in structure, not only colour', () => {
  const shapes = IDS.map((id) => {
    const { container, unmount } = render(<PersonaCard result={sampleResult(id)} format="story" />);
    const layout = container.querySelector('[data-card-root]')!.getAttribute('data-layout');
    unmount();
    return layout;
  });
  expect(new Set(shapes).size).toBe(IDS.length);
});

it('renders a nickname as text, never as HTML', () => {
  const { container } = render(<PersonaCard result={sampleResult('christmas_menace', { nickname: '<b>x</b>' })} format="square" />);
  expect(container.querySelector('[data-card-root] b')).toBeNull();
  expect(container.textContent).toContain('<b>x</b>');
});
