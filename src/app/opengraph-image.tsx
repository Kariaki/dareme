import { ImageResponse } from 'next/og';

export const alt = 'DARE ME! — The Holiday Dare Machine';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Satoshi ships as woff2, which next/og cannot read, so link previews use the built-in sans.
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0B0B0B', color: '#F9F5E6', padding: 72, position: 'relative' }}>
        <div style={{ position: 'absolute', right: -80, top: -80, width: 520, height: 520, borderRadius: 260, background: '#FF3B3B', display: 'flex' }} />
        <div style={{ position: 'absolute', right: 40, bottom: -160, width: 280, height: 280, background: '#FFC700', transform: 'rotate(18deg)', display: 'flex' }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 170, fontWeight: 900, fontStyle: 'italic', lineHeight: 0.85, letterSpacing: -6 }}>
            <span>DARE</span>
            <span style={{ display: 'flex' }}>ME<span style={{ color: '#FF3B3B' }}>!</span></span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 44, fontWeight: 700, maxWidth: 760 }}>
            <span>The Holiday Dare Machine.</span>
            <span style={{ color: '#FFC700' }}>What&apos;s your December personality?</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
