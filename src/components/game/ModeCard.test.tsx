// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
afterEach(cleanup);
import { ModeCard } from './ModeCard';

it('renders title and description and links to its href', () => {
  render(<ModeCard title="Solo" description="Just you and your nerve." href="/play/solo" emoji="🕺" tone="yellow" />);
  const link = screen.getByRole('link', { name: /solo/i });
  expect(link).toHaveAttribute('href', '/play/solo');
  expect(screen.getByText('Just you and your nerve.')).toBeInTheDocument();
});

it('renders a disabled note instead of a link when unavailable', () => {
  render(<ModeCard title="Friends" description="x" emoji="🎉" tone="cherry" disabledNote="Rooms opening soon" />);
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.getByText('Rooms opening soon')).toBeInTheDocument();
});
