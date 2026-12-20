// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Button } from './Button';
import { NicknameField } from './NicknameField';
import { AvatarPicker } from './AvatarPicker';
import { Wordmark } from './Wordmark';
import { PhotoSlot } from './PhotoSlot';

it('Button renders its label as a button', () => {
  render(<Button variant="primary">Start game</Button>);
  expect(screen.getByRole('button', { name: 'Start game' })).toBeInTheDocument();
});

it('NicknameField caps input at 20 characters', async () => {
  function Harness() {
    const [v, setV] = useState('');
    return <NicknameField value={v} onChange={setV} />;
  }
  render(<Harness />);
  await userEvent.type(screen.getByLabelText(/nickname/i), 'a'.repeat(25));
  expect(screen.getByText('20/20')).toBeInTheDocument();
  expect(screen.getByLabelText(/nickname/i)).toHaveValue('a'.repeat(20));
});

it('AvatarPicker reports the clicked avatar', async () => {
  const onChange = vi.fn();
  render(<AvatarPicker value="crown" onChange={onChange} />);
  await userEvent.click(screen.getByRole('radio', { name: /bolt/i }));
  expect(onChange).toHaveBeenCalledWith('bolt');
});

it('Wordmark reads as DARE ME! to screen readers', () => {
  render(<Wordmark />);
  expect(screen.getByRole('img', { name: 'DARE ME!' })).toBeInTheDocument();
});

it('PhotoSlot shows a labelled placeholder when no photo exists', () => {
  render(<PhotoSlot slot="christmas_menace" />);
  expect(screen.getByRole('img', { name: /placeholder/i })).toBeInTheDocument();
});
