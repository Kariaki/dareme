'use client';
import { useState } from 'react';
import { Copy, Link as LinkIcon, MessageCircle } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { track } from '@/lib/analytics';
import { siteUrl } from '@/lib/site';
import { copyText, inviteMessage, whatsappUrl } from './share';

/** Code with copy, WhatsApp invite (opens WhatsApp with a prefilled message; the player sends it), copy link. */
export function InvitePanel({ code }: { code: string }) {
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const url = siteUrl(`/room/${code}`);
  const copy = async (what: 'code' | 'link') => {
    if (await copyText(what === 'code' ? code : url)) {
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    }
  };
  return (
    <section className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => copy('code')}
        aria-label={`Room code ${code.split('').join(' ')}, tap to copy`}
        className="flex min-h-14 items-center justify-between rounded-2xl bg-cream px-4 text-ink"
      >
        <span className="font-sans text-xs font-bold uppercase">Room code</span>
        <span data-testid="room-code" className="font-display text-3xl font-black tracking-[0.2em]">{code}</span>
        <span className="flex items-center gap-1 text-xs font-bold">
          <Copy className="size-4" aria-hidden /> {copied === 'code' ? 'Copied' : 'Copy'}
        </span>
      </button>
      <a
        href={whatsappUrl(inviteMessage({ code, url }))}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('invite_clicked', { surface: 'lobby' })}
        className={buttonClasses('whatsapp', 'md')}
      >
        <MessageCircle className="size-6" aria-hidden /> Invite on WhatsApp
      </a>
      <button type="button" onClick={() => copy('link')} className={buttonClasses('ghost', 'md')}>
        <LinkIcon className="size-5" aria-hidden /> {copied === 'link' ? 'Link copied' : 'Copy link'}
      </button>
    </section>
  );
}
