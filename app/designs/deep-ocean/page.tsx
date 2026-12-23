'use client';

import { Albert_Sans } from 'next/font/google';
import Link from 'next/link';
import { useCallback, useRef, type MouseEvent } from 'react';
import { unlockBreathAudio } from '@/lib/breathAudio';
import { DEFAULT_SESSION_MINUTES } from '@/lib/breathPhases';
import { DISCLAIMER, PRACTICES, sessionHref } from '../practices';
import ShaderCanvas from '../ShaderCanvas';

const albert = Albert_Sans({ subsets: ['latin'], display: 'swap' });

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a9cfd8]';

// Daylight entering the water above the screen, fading as you go deeper.
const WATER = `
precision highp float;
uniform vec2 size; uniform float time; uniform float depth;
float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
void main() {
  vec2 uv = gl_FragCoord.xy / size; uv.y = 1.0 - uv.y;
  float aspect = min(size.x / size.y, 1.5);
  vec2 d = vec2((uv.x - 0.6) * aspect, uv.y + 0.42);
  float angle = atan(d.x, d.y);
  float rays = noise(angle * 7.0 + time * 0.06 + 20.0) * 0.6 + noise(angle * 15.0 - time * 0.08 + 60.0) * 0.4;
  rays = smoothstep(0.25, 0.9, rays);
  float glow = exp(-dot(d, d) * 1.55);
  float swell = 0.92 + 0.08 * sin(time * 0.45);
  float light = (glow * 0.75 + rays * glow * 0.8) * swell * (1.0 - depth * 0.72);
  vec3 color = mix(vec3(0.010, 0.032, 0.055), vec3(0.020, 0.115, 0.170), smoothstep(0.0, 0.45, light));
  color = mix(color, vec3(0.270, 0.500, 0.560), smoothstep(0.3, 1.45, light) * 0.85);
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
    <div className={`${albert.className} relative bg-[#03080e] text-[#e3edf1]`}>
      <ShaderCanvas fragment={WATER} getDepth={getDepth} className="fixed inset-0 h-lvh w-full" />

      <main className="relative">
        <section className="flex min-h-[calc(100svh-2.75rem)] flex-col px-6 pb-10 pt-6 md:px-10 md:pb-16 md:pt-8">
          <p translate="no" className="text-base font-medium">
            Thurowell
          </p>
          <div className="quiet-in mt-auto flex flex-col items-center text-center">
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
              Choose a practice
            </a>
          </div>
        </section>

        <section
          id="practices"
          ref={practicesRef}
          tabIndex={-1}
          aria-labelledby="practices-heading"
          className="flex min-h-svh flex-col justify-center px-6 py-16 outline-none"
        >
          <div className="mx-auto w-full max-w-[34rem]">
            <h2
              id="practices-heading"
              className="text-[1.625rem] font-medium leading-tight tracking-[-0.015em] md:text-[2rem]"
            >
              Choose a practice
            </h2>
            <p className="mt-3 text-base leading-normal text-[#e3edf1]/80">
              Tap one to start. Each is {DEFAULT_SESSION_MINUTES} minutes.
            </p>

            <ul className="mt-8 overflow-hidden rounded-[1.25rem] border border-[#a9cfd8]/15 bg-[#071521]/60">
              {PRACTICES.map((p) => (
                <li key={p.id} className="border-t border-[#a9cfd8]/10 first:border-t-0">
                  <Link
                    href={sessionHref(p.id)}
                    onClick={unlockBreathAudio}
                    className="group flex min-h-[5.25rem] items-center justify-between gap-5 px-6 py-4 transition-colors duration-500 hover:bg-[#a9cfd8]/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#a9cfd8] md:px-7"
                  >
                    <span className="min-w-0">
                      <span className="block text-lg font-medium leading-snug">{p.name}</span>
                      <span className="mt-0.5 block text-base leading-snug text-[#e3edf1]/75">
                        {p.helpsWith}
                      </span>
                    </span>
                    <svg
                      viewBox="0 0 20 20"
                      aria-hidden
                      className="h-5 w-5 shrink-0 text-[#e3edf1]/50 transition-[color,transform] duration-500 group-hover:translate-x-1 group-hover:text-[#e3edf1] motion-reduce:transition-none"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M7.5 4.5 13 10l-5.5 5.5" />
                    </svg>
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
