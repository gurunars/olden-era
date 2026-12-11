import { useState } from "react";
import "./signed-input.css";

export type Sign = "minus" | "plus";

interface Props {
  readonly label: string;
  /** Negative on the minus side, positive on the plus side. */
  readonly amount: number;
  readonly sides: Readonly<Record<Sign, string>>;
  readonly step: number;
  readonly onAmount: (amount: number) => void;
}

const signOf = (amount: number, chosen: Sign): Sign => (amount < 0 ? "minus" : amount > 0 ? "plus" : chosen);
const signed = (sign: Sign, size: number) => (sign === "minus" ? -size : size);
const wholeSize = (text: string) => Math.max(0, Math.round(Number(text) || 0));

/** A whole amount with its sign chosen by a two-way toggle: minus in red, plus in green, the sign drawn before the number. */
export const SignedInput = ({ label, amount, sides, step, onAmount }: Props) => {
  const [chosen, setChosen] = useState<Sign>("minus");
  const sign = signOf(amount, chosen);
  const size = Math.abs(amount);
  const choose = (next: Sign) => {
    setChosen(next);
    onAmount(signed(next, size));
  };
  return (
    <div className={`signed signed-${sign}`}>
      <div className="signed-toggle" role="radiogroup" aria-label={label}>
        {(["minus", "plus"] as const).map((side) => (
          <button key={side} type="button" role="radio" aria-checked={sign === side} className={`signed-side-${side}`} onClick={() => choose(side)}>
            {sides[side]}
          </button>
        ))}
      </div>
      <label className="signed-field">
        <span className="signed-glyph" aria-hidden="true">
          {sign === "minus" ? "−" : "+"}
        </span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          step={step}
          placeholder="0"
          aria-label={`${label}: ${sides[sign]}`}
          autoFocus
          value={size === 0 ? "" : size}
          onChange={(event) => onAmount(signed(sign, wholeSize(event.target.value)))}
        />
      </label>
    </div>
  );
};
