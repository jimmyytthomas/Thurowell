interface OrbLightProps {
  /** Adds the slow breathing movement used on the welcome screen. */
  isBreathing?: boolean;
}

/** The glowing orb itself. Fills its parent, which sets the size. */
export default function OrbLight({ isBreathing = false }: OrbLightProps) {
  return (
    <>
      <span
        className={`absolute -inset-[70%] block rounded-full ${isBreathing ? 'orb-glow' : ''}`}
        style={{
          background:
            'radial-gradient(closest-side, rgba(95,175,210,0.34) 0%, rgba(95,175,210,0.2) 40%, rgba(95,175,210,0.07) 68%, rgba(95,175,210,0) 100%)',
        }}
      />
      <span
        className={`absolute inset-0 block rounded-full ${isBreathing ? 'orb-breath' : ''}`}
        style={{
          background:
            'radial-gradient(closest-side, rgba(208,233,240,0.92) 0%, rgba(200,228,236,0.9) 22%, rgba(164,208,221,0.78) 50%, rgba(118,176,196,0.56) 76%, rgba(96,160,184,0.38) 90%, rgba(90,155,180,0) 100%)',
        }}
      />
    </>
  );
}
