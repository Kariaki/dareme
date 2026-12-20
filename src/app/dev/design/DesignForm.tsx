'use client';
import { useState } from 'react';
import { AvatarPicker } from '@/components/ui/AvatarPicker';
import { NicknameField } from '@/components/ui/NicknameField';

export function DesignForm() {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('crown');
  return (
    <section className="flex max-w-sm flex-col gap-6">
      <NicknameField value={name} onChange={setName} />
      <AvatarPicker value={avatar} onChange={setAvatar} />
    </section>
  );
}
