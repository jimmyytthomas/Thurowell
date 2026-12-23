import type { ReactNode } from 'react';
import OrbLight from './OrbLight';

interface OceanScreenProps {
  /** Words above the orb. */
  top: ReactNode;
  /** Words and buttons below the orb. */
  bottom?: ReactNode;
  /** Small link in the top left corner. */
  corner?: ReactNode;
  /** Replaces the resting orb, for example with the breathing one. */
  orb?: ReactNode;
  /** Fades the words only, or the words and the orb, before moving to another screen. */
  leaving?: 'words' | 'all' | null;
}

/** The layout every full-screen moment shares. The orb never changes place between screens. */
export default function OceanScreen({ top, bottom, corner, orb, leaving = null }: OceanScreenProps) {
  const words = `transition-opacity duration-300 ease-out ${leaving ? 'pointer-events-none opacity-0' : ''}`;
  return (
    <main className="relative grid min-h-svh grid-rows-[minmax(8.5rem,0.62fr)_auto_minmax(min-content,1fr)] justify-items-center overflow-hidden px-6 text-center">
      {corner && <div className={`absolute left-3 top-3 z-10 md:left-7 md:top-5 ${words}`}>{corner}</div>}
      <div className={`relative z-10 flex w-full max-w-xl flex-col justify-end pb-5 pt-12 ${words}`}>{top}</div>
      <div
        aria-hidden
        className={`orb-room transition-opacity duration-300 ease-out ${
          leaving === 'all' ? 'opacity-0' : ''
        }`}
      >
        {orb ?? (
          <div className="orb-size">
            <OrbLight />
          </div>
        )}
      </div>
      <div className={`relative z-10 flex w-full max-w-sm flex-col items-center pb-6 pt-4 ${words}`}>{bottom}</div>
    </main>
  );
}
