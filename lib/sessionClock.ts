import type { BreathPhase, BreathProtocolConfig } from '@/types';

/**
 * Where every breath sits in a session, measured from its first inhale. Phases are always
 * placed from that one starting point, so small timer delays never add up over a long session.
 */

export function cycleSeconds(phases: BreathPhase[]): number {
  return phases.reduce((sum, phase) => sum + phase.duration, 0);
}

/** Seconds from the first inhale to the start of a phase. Cycles count from 1. */
export function phaseStartSeconds(phases: BreathPhase[], cycle: number, phaseIndex: number): number {
  return (cycle - 1) * cycleSeconds(phases) + cycleSeconds(phases.slice(0, phaseIndex));
}

/** The phase after this one, or null once the last breath is complete. */
export function nextPhase(
  config: BreathProtocolConfig,
  cycle: number,
  phaseIndex: number,
): { cycle: number; phaseIndex: number } | null {
  if (phaseIndex + 1 < config.phases.length) return { cycle, phaseIndex: phaseIndex + 1 };
  if (cycle < config.totalCycles) return { cycle: cycle + 1, phaseIndex: 0 };
  return null;
}

/** Real length of a session. Always a whole number of breaths. */
export function sessionSeconds(config: BreathProtocolConfig): number {
  return config.totalCycles * cycleSeconds(config.phases);
}

/** For example "4 minutes left". Changes once a minute, so it stays quiet. */
export function timeLeftText(seconds: number): string {
  if (seconds <= 60) return 'Less than a minute left';
  return `${Math.ceil(seconds / 60)} minutes left`;
}
