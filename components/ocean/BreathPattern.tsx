import { breathLevel, type Practice } from '@/lib/practices';

const WIDTH = 96;
const HEIGHT = 38;
const PAD = 1.5;
const STEPS = 120;

interface BreathPatternProps {
  practice: Practice;
}

/** One full breath as a line: up is in, flat is hold, down is out. Drawn from the real timing. */
export default function BreathPattern({ practice }: BreathPatternProps) {
  const path = Array.from({ length: STEPS + 1 }, (_, i) => {
    const level = breathLevel(practice.phases, (i / STEPS) * practice.cycleSeconds);
    const x = PAD + (i / STEPS) * (WIDTH - PAD * 2);
    const y = HEIGHT - PAD - level * (HEIGHT - PAD * 2);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join('');

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden className="block w-full" fill="none">
      <path d={path} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
