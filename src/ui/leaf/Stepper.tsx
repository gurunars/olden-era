import type { ReactNode } from "react";
import { shortGold } from "./gold";
import "./stepper.css";

export interface Side {
  readonly icon: ReactNode;
  /** What a press of this side does, read aloud with its step: "Штраф" reads as "Штраф 1к". */
  readonly label: string;
}

interface Props {
  readonly label: string;
  /** Negative on the down side, positive on the up side. */
  readonly amount: number;
  /** Step sizes, largest first; each gets a button on both sides. */
  readonly steps: readonly number[];
  readonly down: Side;
  readonly up: Side;
  /** Whether the amount a press would lead to is refused, so its button is off. */
  readonly refused: (amount: number) => boolean;
  readonly onAmount: (amount: number) => void;
}

const signed = (amount: number) => (amount > 0 ? `+${shortGold(amount)}` : amount < 0 ? `−${shortGold(-amount)}` : "0");

const tone = (amount: number) => (amount > 0 ? "stepper-up" : amount < 0 ? "stepper-down" : "stepper-zero");

/** A signed amount changed only by buttons, so no keyboard opens: the down side's buttons on the left, the up side's on the right. */
export const Stepper = ({ label, amount, steps, down, up, refused, onAmount }: Props) => {
  const press = (side: Side, delta: number) => (
    <button
      key={delta}
      type="button"
      className={delta < 0 ? "step step-down" : "step step-up"}
      title={`${side.label} ${shortGold(Math.abs(delta))}`}
      aria-label={`${side.label} ${shortGold(Math.abs(delta))}`}
      disabled={refused(amount + delta)}
      onClick={() => onAmount(amount + delta)}
    >
      {side.icon}
      {steps.length > 1 && <span className="step-size">{shortGold(Math.abs(delta))}</span>}
    </button>
  );
  return (
    <div className={`stepper ${tone(amount)}`} role="group" aria-label={label}>
      {steps.map((step) => press(down, -step))}
      <output className="stepper-amount" aria-live="polite">
        {signed(amount)}
      </output>
      {[...steps].reverse().map((step) => press(up, step))}
    </div>
  );
};
