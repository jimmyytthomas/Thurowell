import OrbLight from './OrbLight';

/** A soft circle of light that grows and shrinks like a calm breath. Decorative. */
export default function BreathingOrb() {
  return (
    <div aria-hidden className="flex flex-1 items-center justify-center py-10">
      <div className="relative h-[min(10.5rem,26svh)] w-[min(10.5rem,26svh)] md:h-[min(15rem,28svh)] md:w-[min(15rem,28svh)]">
        <OrbLight isBreathing />
      </div>
    </div>
  );
}
