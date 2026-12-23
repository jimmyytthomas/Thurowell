import { describe, expect, it } from 'vitest';
import {
  BREATH_CONFIGS,
  SESSION_DURATION_MINUTES,
  getBreathConfig,
  isFiveMinutesOnly,
} from './breathPhases';
import { rhythmText } from './practices';
import { cycleSeconds, nextPhase, phaseStartSeconds, sessionSeconds, timeLeftText } from './sessionClock';

const IDS = BREATH_CONFIGS.map((config) => config.protocolId);

function configFor(id: string, sessionMinutes: number) {
  const config = getBreathConfig(id, { sessionMinutes });
  if (!config) throw new Error(`No config for ${id}`);
  return config;
}

describe('session lengths', () => {
  it('offers 5, 7, 10, 15 and 20 minutes', () => {
    expect([...SESSION_DURATION_MINUTES]).toEqual([5, 7, 10, 15, 20]);
  });

  it.each(IDS.flatMap((id) => SESSION_DURATION_MINUTES.map((minutes) => [id, minutes] as const)))(
    '%s for %i minutes ends on a complete breath, close to the chosen length',
    (id, minutes) => {
      const config = configFor(id, minutes);
      const expected = isFiveMinutesOnly(id) ? 5 : minutes;
      expect(Number.isInteger(config.totalCycles)).toBe(true);
      const difference = Math.abs(sessionSeconds(config) - expected * 60);
      expect(difference).toBeLessThanOrEqual(cycleSeconds(config.phases) / 2);
    },
  );

  it('keeps fast breathing at 5 minutes', () => {
    expect(IDS.filter(isFiveMinutesOnly).sort()).toEqual(['bellows-breath', 'power-breath']);
    expect(configFor('power-breath', 20)).toEqual(configFor('power-breath', 5));
  });

  it('never changes a breathing pattern when the length changes', () => {
    const seconds = (id: string, minutes: number) => configFor(id, minutes).phases.map((p) => p.duration);
    for (const minutes of SESSION_DURATION_MINUTES) {
      expect(seconds('box-breathing', minutes)).toEqual([4, 4, 4, 4]);
      expect(seconds('4-7-8-breathing', minutes)).toEqual([4, 7, 8]);
      expect(seconds('cyclic-sighing', minutes)).toEqual([3, 1.5, 6]);
      expect(seconds('power-breath', minutes)).toEqual([3, 4]);
    }
  });
});

describe('session clock', () => {
  it.each(IDS)('%s walks through every phase once with no gaps', (id) => {
    const config = configFor(id, 20);
    let at: { cycle: number; phaseIndex: number } | null = { cycle: 1, phaseIndex: 0 };
    let expectedStart = 0;
    let count = 0;
    while (at) {
      expect(phaseStartSeconds(config.phases, at.cycle, at.phaseIndex)).toBeCloseTo(expectedStart, 6);
      expectedStart += config.phases[at.phaseIndex].duration;
      count += 1;
      at = nextPhase(config, at.cycle, at.phaseIndex);
    }
    expect(count).toBe(config.totalCycles * config.phases.length);
    expect(expectedStart).toBeCloseTo(sessionSeconds(config), 6);
  });

  it('describes the time left in plain words', () => {
    expect(timeLeftText(1197)).toBe('20 minutes left');
    expect(timeLeftText(61)).toBe('2 minutes left');
    expect(timeLeftText(60)).toBe('Less than a minute left');
  });
});

describe('rhythm text', () => {
  it('lists short patterns and groups long ones', () => {
    expect(rhythmText(configFor('4-7-8-breathing', 5).phases)).toBe('In 4, hold 7, out 8 seconds');
    expect(rhythmText(configFor('bellows-breath', 5).phases)).toBe(
      'In 0.5, out 0.5, 30 times, then in 3, out 4, 3 times',
    );
  });
});
