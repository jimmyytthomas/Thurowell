'use client';

import { Figtree } from 'next/font/google';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { unlockBreathAudio } from '@/lib/breathAudio';
import { DEFAULT_SESSION_MINUTES } from '@/lib/breathPhases';
import type { Goal } from '@/types';
import { DISCLAIMER, practiceForGoal, rhythmText, sessionHref } from '../practices';
import ShaderCanvas from '../ShaderCanvas';

const figtree = Figtree({ subsets: ['latin'], display: 'swap' });

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2b48c]';

const FEELINGS: { goal: Goal; label: string }[] = [
  { goal: 'calm', label: 'Calm' },
  { goal: 'focus', label: 'Focused' },
  { goal: 'confidence', label: 'Confident' },
  { goal: 'reset', label: 'Reset' },
  { goal: 'sleep', label: 'Ready for sleep' },
];

// A river-worn stone with one pale vein, lit low from the side. The light drifts slowly.
const STONE = `
precision highp float;
uniform vec2 size; uniform float time; uniform float depth;
float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float stone(vec3 p) {
  float c = cos(0.45), s = sin(0.45);
  p.xz = mat2(c, -s, s, c) * p.xz;
  vec3 r = vec3(1.18, 0.60, 0.92);
  float k0 = length(p / r), k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / k1 + (noise(p * 1.3 + 4.0) - 0.5) * 0.17;
}
float map(vec3 p) { return min(stone(p) * 0.85, p.y + 0.56); }
vec3 scene(vec2 at) {
  vec2 uv = (at * 2.0 - size) / min(size.x, size.y * 1.25);
  vec3 bg = vec3(0.055, 0.047, 0.039);
  vec3 ro = vec3(0.0, 0.75, -4.6), rd = normalize(vec3(uv.x, uv.y - 0.32, 2.75));
  float t = 2.5; float d;
  for (int i = 0; i < 72; i++) { d = map(ro + rd * t); if (d < 0.0015 || t > 12.0) break; t += d; }
  vec3 color = bg;
  if (t < 12.0) {
    vec3 p = ro + rd * t; vec2 e = vec2(0.003, 0.0);
    vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
    bool isStone = stone(p) * 0.85 < p.y + 0.56;
    float drift = sin(time * 0.16);
    vec3 l = normalize(vec3(-0.95 + drift * 0.28, 0.72, 0.12));
    float shade = 1.0, st = 0.03;
    for (int i = 0; i < 28; i++) { float h = map(p + l * st); shade = min(shade, 7.0 * h / st); st += clamp(h, 0.03, 0.25); if (shade < 0.01) break; }
    shade = clamp(shade, 0.0, 1.0);
    if (isStone) {
      float grain = noise(p * 46.0) * 0.6 + noise(p * 95.0) * 0.4;
      n = normalize(n + (vec3(noise(p * 30.0), noise(p * 30.0 + 7.0), noise(p * 30.0 + 13.0)) - 0.5) * 0.14);
      float vein = abs(dot(p, normalize(vec3(0.86, 0.5, 0.18))) - 0.16 + (noise(p * 2.2) - 0.5) * 0.14);
      vec3 base = mix(vec3(0.40, 0.335, 0.265), vec3(0.50, 0.43, 0.345), grain);
      base = mix(base, vec3(0.86, 0.77, 0.65), (1.0 - smoothstep(0.012, 0.034, vein)) * 0.7);
      float key = max(dot(n, l), 0.0) * shade;
      float sky = 0.5 + 0.5 * n.y;
      float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * 0.10;
      color = base * (key * vec3(1.28, 1.08, 0.86) + sky * 0.19 + rim) + bg * 0.4;
    } else {
      float reach = exp(-dot(p.xz, p.xz) * 0.30);
      float contact = clamp(stone(p) * 2.2, 0.0, 1.0);
      color = bg + vec3(0.110, 0.087, 0.064) * reach * shade * contact - bg * 0.55 * reach * (1.0 - contact);
    }
  }
  return color;
}
void main() {
  // Two samples keep the outline smooth; the edges melt into the page background.
  vec3 color = (scene(gl_FragCoord.xy + vec2(-0.25, 0.25)) + scene(gl_FragCoord.xy + vec2(0.25, -0.25))) * 0.5;
  vec2 q = gl_FragCoord.xy / size;
  float edge = smoothstep(0.0, 0.24, q.y) * smoothstep(0.0, 0.16, q.x) * smoothstep(0.0, 0.16, 1.0 - q.x);
  color = mix(vec3(0.055, 0.047, 0.039), color, edge);
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(color + dither / 200.0, 1.0);
}`;

export default function WarmDarkPage() {
  const [goal, setGoal] = useState<Goal | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasChosen = useRef(false);

  // Move keyboard and screen reader focus along with the change of view.
  useEffect(() => {
    if (hasChosen.current) headingRef.current?.focus({ preventScroll: true });
  }, [goal]);

  const show = (next: Goal | null) => {
    hasChosen.current = true;
    setGoal(next);
  };

  const practice = goal ? practiceForGoal(goal) : null;

  return (
    <div className={`${figtree.className} bg-[#0e0c0a] text-[#ede6dc]`}>
      <main className="relative flex min-h-[calc(100svh-2.75rem)] flex-col md:grid md:grid-cols-2 md:items-center">
        <p translate="no" className="absolute left-6 top-6 z-10 text-base font-medium md:left-10 md:top-8">
          Thurowell
        </p>

        <ShaderCanvas
          fragment={STONE}
          className="h-[38svh] w-full shrink-0 md:order-2 md:h-[calc(100svh-2.75rem)]"
        />

        <div className="flex flex-1 flex-col px-6 pb-6 pt-3 md:mx-auto md:w-full md:max-w-[28rem] md:flex-none md:p-0">
          {practice === null ? (
            <div key="question" className="quiet-in">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-[1.625rem] font-medium leading-tight tracking-[-0.015em] outline-none md:text-[2.25rem]"
              >
                How do you want to feel?
              </h1>
              <ul className="mt-5 md:mt-8">
                {FEELINGS.map(({ goal: option, label }) => (
                  <li key={option} className="border-t border-[#ede6dc]/[0.12] first:border-t-0">
                    <button
                      type="button"
                      onClick={() => show(option)}
                      className={`flex min-h-[3.25rem] w-full items-center rounded-sm text-left text-lg text-[#ede6dc]/85 transition-[color,padding] duration-500 hover:pl-2 hover:text-[#ede6dc] motion-reduce:transition-none md:min-h-[3.75rem] ${FOCUS}`}
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div key={practice.id} className="quiet-in">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-[1.625rem] font-medium leading-tight tracking-[-0.015em] outline-none md:text-[2.25rem]"
              >
                {practice.name}
              </h1>
              <p className="mt-3 text-pretty text-lg leading-normal text-[#ede6dc]/80">{practice.summary}</p>
              <p className="mt-5 border-t border-[#ede6dc]/[0.12] pt-5 text-base text-[#ede6dc]/80">
                {rhythmText(practice.phases)}
              </p>
              <Link
                href={sessionHref(practice.id)}
                onClick={unlockBreathAudio}
                className={`mt-8 flex min-h-[3.25rem] items-center justify-center rounded-full bg-[#d2b48c] text-base font-medium text-[#17120c] transition-colors duration-500 hover:bg-[#dfc7a6] ${FOCUS}`}
              >
                Start {DEFAULT_SESSION_MINUTES} minutes
              </Link>
              <div className="mt-2 flex justify-between text-base text-[#ede6dc]/80">
                <button
                  type="button"
                  onClick={() => show(null)}
                  className={`min-h-11 rounded-sm transition-colors duration-500 hover:text-[#ede6dc] ${FOCUS}`}
                >
                  Go back
                </button>
                <Link
                  href={practice.setupHref}
                  className={`flex min-h-11 items-center rounded-sm transition-colors duration-500 hover:text-[#ede6dc] ${FOCUS}`}
                >
                  Change length
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="px-6 pb-10 pt-6 md:px-10">
        <p className="max-w-[56ch] text-pretty text-sm leading-relaxed text-[#ede6dc]/65">{DISCLAIMER}</p>
      </footer>
    </div>
  );
}
