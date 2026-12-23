import type { CSSProperties } from 'react';
import stillTall from './ocean-still-tall.webp';
import stillWide from './ocean-still-wide.webp';

const STILL_IMAGES = {
  '--still-tall': `url(${stillTall.src})`,
  '--still-wide': `url(${stillWide.src})`,
} as CSSProperties;

/** The ocean as a picture, for when it can't or shouldn't move. */
export default function StillOcean() {
  return (
    <div
      aria-hidden
      style={STILL_IMAGES}
      className="absolute inset-0 bg-[image:var(--still-tall)] bg-cover bg-top landscape:bg-[image:var(--still-wide)]"
    />
  );
}
