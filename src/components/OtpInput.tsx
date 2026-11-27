import { useState, type RefObject } from "react";

interface Props {
  id: string;
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  describedBy?: string;
}

/**
 * Six digit boxes for the SMS code. There is one real input (transparent, laid over the boxes),
 * so SMS autofill (autocomplete="one-time-code"), pasting and screen readers all work normally.
 */
export default function OtpInput({ id, value, onChange, length = 6, disabled, invalid, inputRef, describedBy }: Props) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <div className="relative">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }} aria-hidden>
        {Array.from({ length }, (_, i) => {
          const isActive = focused && !disabled && i === active;
          return (
            <div
              key={i}
              className={`flex h-13 items-center justify-center rounded-xl border text-2xl font-semibold tabular transition-colors duration-150 ${
                disabled
                  ? "border-ink-200 bg-ink-100 text-ink-400"
                  : invalid
                    ? "border-red-300 bg-red-50/40 text-ink-900"
                    : isActive
                      ? "border-brand-700 bg-white text-ink-900 ring-2 ring-brand-700/15"
                      : value[i]
                        ? "border-ink-300 bg-white text-ink-900"
                        : "border-ink-200 bg-ink-50 text-ink-900"
              }`}
            >
              {value[i] ?? (isActive ? <span className="h-6 w-0.5 animate-pulse bg-brand-700" /> : "")}
            </div>
          );
        })}
      </div>
      <input
        id={id}
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={length}
        value={value}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))}
        onFocus={(e) => {
          setFocused(true);
          const end = e.currentTarget.value.length;
          e.currentTarget.setSelectionRange(end, end);
        }}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none disabled:cursor-not-allowed"
      />
    </div>
  );
}
