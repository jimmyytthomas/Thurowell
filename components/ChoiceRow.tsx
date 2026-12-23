'use client';

interface ChoiceRowProps<T extends number> {
  label: string;
  name: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}

/** One short row of numbers to pick from. */
export default function ChoiceRow<T extends number>({ label, name, options, value, onChange }: ChoiceRowProps<T>) {
  return (
    <fieldset className="w-full max-w-[20rem]">
      <legend className="muted mx-auto pb-1.5 text-sm">{label}</legend>
      <div className="flex rounded-full border border-light/20">
        {options.map((option) => (
          <label key={option} className="relative flex-1 touch-manipulation [-webkit-tap-highlight-color:transparent]">
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === value}
              onChange={() => onChange(option)}
              className="peer sr-only"
            />
            <span className="choice">{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
