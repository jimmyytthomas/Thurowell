'use client';

import OrbLight from '@/components/ocean/OrbLight';
import { DISCLAIMER } from '@/lib/practices';

const STEPS = [
  { title: 'Choose a practice', description: 'Each one has a single purpose, like winding down for sleep.' },
  { title: 'Set your time', description: 'Pick a session length and tap Start. A short 3, 2, 1 lets you settle.' },
  { title: 'Follow the orb', description: 'Breathe in as it grows and out as it shrinks. Pause or end any time.' },
] as const;

export type WelcomeInstructionsProps = {
  onReady: () => void;
};

/** Shown once, the first time someone opens the app on a device. */
export default function WelcomeInstructions({ onReady }: WelcomeInstructionsProps) {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 py-8">
      <div className="quiet-in flex w-full max-w-[34rem] flex-col items-center">
        <div aria-hidden className="relative h-16 w-16">
          <OrbLight isBreathing />
        </div>
        <h1 className="title mt-7 text-center">Welcome to Thurowell</h1>
        <p className="muted mt-2 text-center text-lg">Control your breath, control your mind.</p>

        <ol className="card mt-6 w-full">
          {STEPS.map(({ title, description }) => (
            <li key={title} className="card-row px-6 py-3.5">
              <h2 className="text-lg font-medium leading-snug">{title}</h2>
              <p className="muted mt-0.5 text-pretty text-base leading-snug">{description}</p>
            </li>
          ))}
        </ol>

        <button type="button" onClick={onReady} className="button-main mt-6">
          I’m ready
        </button>
        <p className="fine-print mt-6 text-center">{DISCLAIMER}</p>
      </div>
    </main>
  );
}
