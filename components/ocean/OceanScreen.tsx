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
    <main className="relative grid min-h-svh grid-rows-[minmax(10rem,0.62fr)_auto_minmax(min-content,1fr)] justify-items-center overflow-hidden px-6 text-center">
      {corner && <div className={`absolute left-3 top-3 z-10 md:left-7 md:top-5 ${words}`}>{corner}</div>}
      <div className={`relative z-10 flex w-full max-w-xl flex-col justify-end pb-6 pt-14 ${words}`}>{top}</div>
      <div
        aria-hidden
        className={`flex h-52 w-52 items-center justify-center transition-opacity duration-300 ease-out sm:h-60 sm:w-60 ${
          leaving === 'all' ? 'opacity-0' : ''
        }`}
      >
        {orb ?? (
          <div className="relative h-44 w-44 sm:h-52 sm:w-52">
            <OrbLight />
          </div>
        )}
      </div>
      <div className={`relative z-10 flex w-full max-w-sm flex-col items-center pb-8 pt-6 ${words}`}>{bottom}</div>
    </main>
  );
}
