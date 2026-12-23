'use client';

import { Albert_Sans } from 'next/font/google';
import Link from 'next/link';
import { useCallback, useRef, type MouseEvent } from 'react';
import { unlockBreathAudio } from '@/lib/breathAudio';
import { DEFAULT_SESSION_MINUTES } from '@/lib/breathPhases';
import { DISCLAIMER, PRACTICES, rhythmText, sessionHref } from '../practices';
import ShaderCanvas from '../ShaderCanvas';
import BreathPattern from './BreathPattern';
import BreathingOrb from './BreathingOrb';

const albert = Albert_Sans({ subsets: ['latin'], display: 'swap' });

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a9cfd8]';

// Daylight entering the water above the screen. Two layers of rays drift past each other,
// and everything sinks into the dark as `depth` goes from 0 to 1.
const WATER = `
precision highp float;
uniform vec2 size; uniform float time; uniform float depth;
float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
void main() {
  vec2 uv = gl_FragCoord.xy / size; uv.y = 1.0 - uv.y;
  float aspect = clamp(size.x / size.y, 0.55, 1.5);
  float sway = sin(time * 0.11) * 0.05;
  vec2 d = vec2((uv.x - 0.56 - sway) * aspect, uv.y + 0.40);
  float angle = atan(d.x, d.y);
  float wide = noise(angle * 6.0 + time * 0.10 + 20.0);
  float fine = noise(angle * 17.0 - time * 0.15 + 60.0);
  float rays = smoothstep(0.22, 0.92, wide * 0.62 + fine * 0.38);
  float reach = exp(-uv.y * 2.1) * exp(-d.x * d.x * 0.9);
  float ambient = exp(-uv.y * 1.7) * exp(-d.x * d.x * 0.35);
  float swell = 0.93 + 0.07 * sin(time * 0.35);
  float dim = 1.0 - depth * 0.86;
  vec3 color = mix(vec3(0.010, 0.030, 0.056), vec3(0.022, 0.150, 0.235), ambient * dim);
  color += vec3(0.150, 0.248, 0.264) * rays * reach * swell * dim;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(color + grain / 160.0, 1.0);
}`;

export default function DeepOceanPage() {
  const practicesRef = useRef<HTMLElement>(null);

  const getDepth = useCallback(
    () => Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 0.9))),
    [],
  );

  const handleDescend = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    practicesRef.current?.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth' });
    practicesRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className={`${albert.className} relative overflow-x-clip bg-[#03080e] text-[#e3edf1]`}>
      <ShaderCanvas fragment={WATER} getDepth={getDepth} className="fixed inset-0 h-lvh w-full" />

      <main className="relative">
        <section className="flex min-h-svh flex-col px-6 pb-10 pt-6 md:px-10 md:pb-16 md:pt-8">
          <p translate="no" className="text-base font-medium">
            Thurowell
          </p>
          <BreathingOrb />
          <div className="quiet-in flex flex-col items-center text-center">
            <h1 className="text-balance text-[1.875rem] font-medium leading-[1.2] tracking-[-0.015em] md:text-[2.75rem]">
              Control your breath, control your mind.
            </h1>
            <p className="mt-4 text-pretty text-lg leading-normal text-[#e3edf1]/80">
              Guided breathing for focus and recovery.
            </p>
            <a
              href="#practices"
              onClick={handleDescend}
              className={`mt-10 flex min-h-[3.25rem] w-full max-w-[20rem] items-center justify-center rounded-full bg-[#a9cfd8] text-base font-medium text-[#04111b] transition-colors duration-500 hover:bg-[#c3dfe5] ${FOCUS}`}
            >
              Start breathing
            </a>
          </div>
        </section>

        <section
          id="practices"
          ref={practicesRef}
          tabIndex={-1}
          aria-labelledby="practices-heading"
          className="flex min-h-svh flex-col justify-center px-6 py-14 outline-none"
        >
          <div className="mx-auto w-full max-w-[34rem]">
            <h2
              id="practices-heading"
              className="text-[1.625rem] font-medium leading-tight tracking-[-0.015em] md:text-[2rem]"
            >
              Choose a practice
            </h2>
            <p className="mt-3 text-base leading-normal text-[#e3edf1]/80">
              {DEFAULT_SESSION_MINUTES} minutes each. Timing is in seconds.
            </p>

            <ul className="mt-8 overflow-hidden rounded-[1.25rem] border border-[#a9cfd8]/15 bg-[#071521]/60">
              {PRACTICES.map((p) => (
                <li key={p.id} className="border-t border-[#a9cfd8]/10 first:border-t-0">
                  <Link
                    href={sessionHref(p.id)}
                    onClick={unlockBreathAudio}
                    className="group relative flex min-h-[5.75rem] touch-manipulation items-center justify-between gap-5 px-6 py-4 [-webkit-tap-highlight-color:transparent] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#a9cfd8] md:px-7"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-r from-[#a9cfd8]/[0.05] to-[#a9cfd8]/[0.16] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100 group-active:duration-75 motion-reduce:transition-none"
                    />
                    <span className="relative min-w-0">
                      <span className="block text-lg font-medium leading-snug">{p.name}</span>{' '}
                      <span className="mt-0.5 block text-pretty text-base leading-snug text-[#e3edf1]/80">
                        {p.purpose}
                      </span>
                    </span>{' '}
                    <span className="relative w-20 shrink-0 text-[#a9cfd8]/75 transition-colors duration-500 group-hover:text-[#d3e8ed] group-active:text-[#d3e8ed] motion-reduce:transition-none md:w-24">
                      <BreathPattern practice={p} />
                      <span aria-hidden className="mt-2 block text-center text-sm tabular-nums leading-none text-[#e3edf1]/80">
                        {p.timing}
                      </span>
                      <span className="sr-only">{rhythmText(p.phases)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <p className="mt-10 text-pretty text-sm leading-relaxed text-[#e3edf1]/65">{DISCLAIMER}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
