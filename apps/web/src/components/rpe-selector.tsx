"use client";

const BANDS = [
  { max: 4, label: "Fácil", className: "bg-accent text-accentText" },
  { max: 7, label: "Moderado", className: "bg-warn text-bg" },
  { max: 9, label: "Pesado", className: "bg-info text-bg" },
  { max: 10, label: "Máximo", className: "bg-danger text-bg" },
];

function bandFor(value: number) {
  return BANDS.find((band) => value <= band.max) ?? BANDS[3];
}

type Props = {
  value: number;
  onChange: (value: number) => void;
};

export function RpeSelector({ value, onChange }: Props) {
  const band = bandFor(value);
  return (
    <fieldset className="space-y-3">
      <legend className="text-lg font-semibold">¿Cómo se sintió el esfuerzo?</legend>
      <p className="text-muted">
        RPE {value}: {band.label}. 1 es muy fácil y 10 es el máximo.
      </p>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10" role="radiogroup" aria-label="Selector de RPE">
        {Array.from({ length: 10 }, (_, index) => {
          const score = index + 1;
          const selected = score === value;
          const itemBand = bandFor(score);
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`RPE ${score}, ${itemBand.label}`}
              onClick={() => onChange(score)}
              className={`min-h-touch rounded-xl border text-base font-bold ${
                selected ? `${itemBand.className} border-transparent` : "border-line bg-raised text-text"
              }`}
            >
              {score}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
