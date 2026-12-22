import { describe, expect, it } from 'vitest';
import type { CheckIn, Goal } from '../types';
import { PROTOCOLS } from './protocols';
import { classify } from './recommend';

// These tests record what classify() does today, including behavior we may
// want to change later. If a rule changes on purpose, update its test too.

const LEVELS = [1, 2, 3, 4, 5];
const GOALS: Goal[] = ['calm', 'focus', 'sleep', 'reset', 'confidence'];

// A middle-of-the-road check-in. Each test changes only what it cares about.
function checkIn(changes: Partial<CheckIn> = {}): CheckIn {
  return { stress: 3, energy: 3, focus: 3, goal: 'calm', ...changes };
}

function everyCheckIn(): CheckIn[] {
  return LEVELS.flatMap((stress) =>
    LEVELS.flatMap((energy) =>
      LEVELS.flatMap((focus) =>
        GOALS.map((goal) => ({ stress, energy, focus, goal })),
      ),
    ),
  );
}

describe('each rule', () => {
  it.each<[string, Partial<CheckIn>, string]>([
    ['high stress', { stress: 5 }, '4-7-8-breathing'],
    ['low energy + confidence', { energy: 1, goal: 'confidence' }, 'power-breath'],
    ['low energy', { energy: 1 }, 'bellows-breath'],
    ['low focus', { focus: 1 }, 'cyclic-sighing'],
    ['focus goal', { goal: 'focus' }, 'cyclic-sighing'],
    ['calm goal', { goal: 'calm' }, '4-7-8-breathing'],
    ['reset goal', { goal: 'reset' }, '4-7-8-breathing'],
    ['sleep goal', { goal: 'sleep' }, 'body-scan'],
    ['confidence goal', { goal: 'confidence' }, 'power-breath'],
  ])('%s', (_name, changes, expected) => {
    expect(classify(checkIn(changes))).toBe(expected);
  });
});

describe('boundaries', () => {
  // The sleep goal gives body-scan unless a stress, energy or focus rule wins.
  it('treats stress as high from 4, not 3', () => {
    expect(classify(checkIn({ stress: 3, goal: 'sleep' }))).toBe('body-scan');
    expect(classify(checkIn({ stress: 4, goal: 'sleep' }))).toBe('4-7-8-breathing');
  });

  it('treats energy as low at 2, not 3', () => {
    expect(classify(checkIn({ energy: 3, goal: 'sleep' }))).toBe('body-scan');
    expect(classify(checkIn({ energy: 2, goal: 'sleep' }))).toBe('bellows-breath');
  });

  it('treats focus as low at 2, not 3', () => {
    expect(classify(checkIn({ focus: 3, goal: 'sleep' }))).toBe('body-scan');
    expect(classify(checkIn({ focus: 2, goal: 'sleep' }))).toBe('cyclic-sighing');
  });
});

describe('priority when several rules match', () => {
  it.each(GOALS)('high stress beats everything else (goal: %s)', (goal) => {
    expect(classify({ stress: 4, energy: 1, focus: 1, goal })).toBe('4-7-8-breathing');
  });

  it('low energy beats low focus', () => {
    expect(classify(checkIn({ energy: 2, focus: 2 }))).toBe('bellows-breath');
  });

  it('low focus beats the goal', () => {
    expect(classify(checkIn({ focus: 2, goal: 'confidence' }))).toBe('cyclic-sighing');
  });
});

describe('every possible check-in', () => {
  it('returns a protocol that exists', () => {
    const knownIds = PROTOCOLS.map((protocol) => protocol.id);
    const all = everyCheckIn();

    expect(all).toHaveLength(625);
    for (const input of all) {
      expect(knownIds, JSON.stringify(input)).toContain(classify(input));
    }
  });
});

describe('known oddities (current behavior, not necessarily desired)', () => {
  it('suggests an energizing exercise for low energy + sleep', () => {
    expect(classify(checkIn({ energy: 1, goal: 'sleep' }))).toBe('bellows-breath');
  });

  it('never suggests box breathing', () => {
    expect(everyCheckIn().map(classify)).not.toContain('box-breathing');
  });
});
