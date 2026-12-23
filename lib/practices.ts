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

/** The practices on the practice page. */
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

const MOST_PHASES_TO_LIST = 6;

/**
 * For example "In 4, hold 7, out 8 seconds". Long patterns are grouped instead:
 * "In 0.5, out 0.5, 30 times, then in 3, out 4, 3 times".
 */
export function rhythmText(phases: BreathPhase[]): string {
  const words = phases.map((p) => `${RHYTHM_WORDS[p.label]} ${p.duration}`);
  let text = `${words.join(', ')} seconds`;

  if (phases.length > MOST_PHASES_TO_LIST) {
    const groups: { breath: string; times: number }[] = [];
    for (let i = 0; i < words.length; i += 2) {
      const breath = words.slice(i, i + 2).join(', ');
      const last = groups[groups.length - 1];
      if (last?.breath === breath) last.times += 1;
      else groups.push({ breath, times: 1 });
    }
    text = groups.map(({ breath, times }) => `${breath}, ${times} times`).join(', then ');
  }
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
