'use client';

import { useCallback, useState } from 'react';
import type { CheckIn, Goal } from '@/types';

const GOALS: { label: string; value: Goal }[] = [
  { label: 'Calm Down', value: 'calm' },
  { label: 'Focus', value: 'focus' },
  { label: 'Sleep', value: 'sleep' },
  { label: 'Reset', value: 'reset' },
  { label: 'Confidence', value: 'confidence' },
];

export type CheckInFormProps = {
  onSubmit: (checkIn: CheckIn) => void;
};

export default function CheckInForm({ onSubmit }: CheckInFormProps) {
  const [stress, setStress] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [focus, setFocus] = useState(3);
  const [goal, setGoal] = useState<Goal | null>(null);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (goal === null) return;
      onSubmit({ stress, energy, focus, goal });
    },
    [stress, energy, focus, goal, onSubmit],
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="card flex w-full flex-col gap-8 p-6 md:p-8"
    >
      <div className="space-y-8">
        <SliderRow label="Stress" value={stress} onChange={setStress} id="stress" />
        <SliderRow label="Energy" value={energy} onChange={setEnergy} id="energy" />
        <SliderRow label="Focus" value={focus} onChange={setFocus} id="focus" />
      </div>

      <fieldset className="space-y-4 border-0 p-0">
        <legend className="mb-3 block text-base font-medium">
          Goal
        </legend>
        <div className="flex flex-wrap gap-3">
          {GOALS.map(({ label, value }) => {
            const isActive = goal === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setGoal(value)}
                aria-pressed={isActive}
                className={`min-h-11 rounded-full border px-5 text-base transition-colors duration-300 ${
                  isActive ? 'border-light/60 bg-light/20 font-medium' : 'border-light/20 text-foam/80 hover:text-foam'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={goal === null}
        className="button-main self-center disabled:cursor-not-allowed disabled:opacity-50"
      >
        Find my practice
      </button>
    </form>
  );
}

type SliderRowProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  id: string;
};

function SliderRow({ label, value, onChange, id }: SliderRowProps) {
  return (
    <div className="space-y-3">
      <label htmlFor={id} className="block text-base font-medium">
        {label}:{' '}
        <span className="tabular-nums">{value}</span>
      </label>
      <input
        id={id}
        type="range"
        min={1}
        max={5}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-light"
      />
      <div className="muted flex justify-between text-sm">
        <span>1</span>
        <span>5</span>
      </div>
    </div>
  );
}
