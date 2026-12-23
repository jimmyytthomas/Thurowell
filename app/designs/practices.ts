import {
  DEFAULT_SESSION_MINUTES,
  getBreathConfig,
  type SessionDurationMinutes,
} from '@/lib/breathPhases';
import { PROTOCOLS } from '@/lib/protocols';
import type { BreathPhase, Goal } from '@/types';

export type Practice = {
  id: string;
  name: string;
  summary: string;
  helpsWith: string;
  tags: Goal[];
  phases: BreathPhase[];
  cycleSeconds: number;
  setupHref: string;
};

const SUMMARIES: Record<string, string> = {
  'box-breathing': 'Equal counts in, hold, out, hold. Steady under pressure.',
  '4-7-8-breathing': 'A long, slow breath out to help you wind down.',
  'cyclic-sighing': 'Two breaths in, one long breath out. Clears a scattered mind.',
  'power-breath': 'Full, strong breaths with a tall posture. Builds confidence.',
};

export const DISCLAIMER =
  'Thurowell is a wellness tool for performance and recovery. It is not a medical device and does not diagnose or treat any condition.';

function goalList(goals: Goal[]): string {
  const words = goals.map((goal) => (goal === 'reset' ? 'resetting' : goal));
  const text =
    words.length > 1
      ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
      : words.join('');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** The same four practices the live home page offers. */
export const PRACTICES: Practice[] = PROTOCOLS.filter(
  (p) => p.category === 'breathwork' && p.id !== 'bellows-breath',
).map((p) => {
  const phases = getBreathConfig(p.id)?.phases ?? [];
  return {
    id: p.id,
    name: p.name,
    summary: SUMMARIES[p.id] ?? p.description,
    helpsWith: goalList(p.tags),
    tags: p.tags,
    phases,
    cycleSeconds: phases.reduce((sum, phase) => sum + phase.duration, 0),
    setupHref: `/result?protocolId=${encodeURIComponent(p.id)}`,
  };
});

/** The practice that lists this goal earliest in its own tags. */
export function practiceForGoal(goal: Goal): Practice {
  const rank = (p: Practice) => {
    const index = p.tags.indexOf(goal);
    return index === -1 ? Number.POSITIVE_INFINITY : index;
  };
  return PRACTICES.reduce((best, p) => (rank(p) < rank(best) ? p : best));
}

/** Opens the existing session page with the same settings the setup page would send. */
export function sessionHref(
  practiceId: string,
  minutes: SessionDurationMinutes = DEFAULT_SESSION_MINUTES,
): string {
  const params = new URLSearchParams({ protocolId: practiceId, duration: String(minutes) });
  if (practiceId === 'box-breathing') params.set('phaseDuration', '4');
  return `/session?${params.toString()}`;
}

/** How full the lungs are (0 to 1) and which phase is active, `seconds` into a cycle. */
export function breathAt(
  phases: BreathPhase[],
  seconds: number,
): { level: number; phaseIndex: number } {
  let level = 0;
  let start = 0;
  for (let i = 0; i < phases.length; i += 1) {
    const { label, duration } = phases[i];
    let target = level;
    if (label === 'Inhale') target = phases[i + 1]?.label === 'Inhale (sip)' ? 0.7 : 1;
    else if (label === 'Inhale (sip)') target = 1;
    else if (label === 'Exhale') target = 0;

    if (seconds < start + duration) {
      const eased = (1 - Math.cos((Math.PI * (seconds - start)) / duration)) / 2;
      return { level: level + (target - level) * eased, phaseIndex: i };
    }
    level = target;
    start += duration;
  }
  return { level, phaseIndex: Math.max(0, phases.length - 1) };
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
