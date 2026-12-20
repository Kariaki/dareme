import type { Metadata, Viewport } from 'next';
import { inter, satoshi } from './fonts';
import { siteUrl } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'DARE ME! — The Holiday Dare Machine',
  description: 'Play hilarious holiday dares, discover your December personality and challenge your friends.',
  openGraph: {
    title: 'DARE ME! — The Holiday Dare Machine',
    description: 'Play hilarious holiday dares, discover your December personality and challenge your friends.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0B0B0B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${satoshi.variable} ${inter.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
