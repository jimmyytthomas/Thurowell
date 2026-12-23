/** A soft circle of light that grows and shrinks like a calm breath. Decorative. */
export default function BreathingOrb() {
  return (
    <div aria-hidden className="flex flex-1 items-center justify-center py-10">
      <div className="relative h-[min(10.5rem,26svh)] w-[min(10.5rem,26svh)] md:h-[min(15rem,28svh)] md:w-[min(15rem,28svh)]">
        <div
          className="orb-glow absolute -inset-[70%] rounded-full"
          style={{
            background:
              'radial-gradient(closest-side, rgba(95,175,210,0.34) 0%, rgba(95,175,210,0.2) 40%, rgba(95,175,210,0.07) 68%, rgba(95,175,210,0) 100%)',
          }}
        />
        <div
          className="orb-breath absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(closest-side, rgba(208,233,240,0.92) 0%, rgba(200,228,236,0.9) 22%, rgba(164,208,221,0.78) 50%, rgba(118,176,196,0.56) 76%, rgba(96,160,184,0.38) 90%, rgba(90,155,180,0) 100%)',
          }}
        />
      </div>
    </div>
  );
}
