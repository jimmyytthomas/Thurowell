import { getBreathConfig } from '@/lib/breathPhases';
import { PROTOCOLS } from '@/lib/protocols';
import type { BreathPhase } from '@/types';

export type Practice = {
  id: string;
  name: string;
  purpose: string;
  /** Seconds per phase, for example "4-7-8". */
  timing: string;
  phases: BreathPhase[];
  cycleSeconds: number;
};

// One purpose each, taken from the goals and descriptions in lib/protocols.ts.
const PURPOSES: Record<string, string> = {
  'box-breathing': 'Stay calm under pressure',
  '4-7-8-breathing': 'Wind down for sleep',
  'cyclic-sighing': 'Clear a scattered mind',
  'power-breath': 'Build confidence',
};

export const DISCLAIMER =
  'Thurowell is a wellness tool for performance and recovery. It is not a medical device and does not diagnose or treat any condition.';

/** The practices on the home page. */
export const PRACTICES: Practice[] = PROTOCOLS.filter(
  (p) => p.category === 'breathwork' && p.id !== 'bellows-breath',
).map((p) => {
  const phases = getBreathConfig(p.id)?.phases ?? [];
  return {
    id: p.id,
    name: p.name,
    purpose: PURPOSES[p.id] ?? p.description,
    timing: phases.map((phase) => phase.duration).join('-'),
    phases,
    cycleSeconds: phases.reduce((sum, phase) => sum + phase.duration, 0),
  };
});

export function sessionHref(practiceId: string): string {
  return `/session?protocolId=${encodeURIComponent(practiceId)}`;
}

/** How full the lungs are, 0 to 1, `seconds` into a cycle. */
export function breathLevel(phases: BreathPhase[], seconds: number): number {
  let level = 0;
  let start = 0;
  for (let i = 0; i < phases.length; i += 1) {
    const { label, duration } = phases[i];
    let target = level;
    if (label === 'Inhale') target = phases[i + 1]?.label === 'Inhale (sip)' ? 0.62 : 1;
    else if (label === 'Inhale (sip)') target = 1;
    else if (label === 'Exhale') target = 0;

    if (seconds < start + duration) {
      const eased = (1 - Math.cos((Math.PI * (seconds - start)) / duration)) / 2;
      return level + (target - level) * eased;
    }
    level = target;
    start += duration;
  }
  return level;
}

const RHYTHM_WORDS: Record<BreathPhase['label'], string> = {
  Inhale: 'in',
  'Inhale (sip)': 'in again',
  Hold: 'hold',
  Exhale: 'out',
  'Hold (empty)': 'hold',
};

/** For example "In 4, hold 7, out 8 seconds". */
export function rhythmText(phases: BreathPhase[]): string {
  const text = phases.map((p) => `${RHYTHM_WORDS[p.label]} ${p.duration}`).join(', ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} seconds`;
}
