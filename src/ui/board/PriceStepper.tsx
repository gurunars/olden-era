import type { Roster } from "../../game/roster";
import { affordable, priceOf, type Prices, type Target, type Terms } from "../../bargain/prices";
import { Stepper } from "../leaf/Stepper";
import "./price-stepper.css";

interface Props {
  readonly roster: Roster;
  readonly label: string;
  readonly target: Target;
  readonly draft: Prices;
  readonly terms: Terms;
  readonly steps: readonly number[];
  readonly onPrice: (target: Target, amount: number) => void;
}

const sides = { down: "Штраф", up: "Награда" };

/** One price set by steps: minus adds to the penalty, shown red; plus to the reward, shown green. */
export const PriceStepper = ({ roster, label, target, draft, terms, steps, onPrice }: Props) => (
  <Stepper
    label={label}
    amount={-priceOf(draft, target)}
    steps={steps}
    {...sides}
    refused={(amount) => !affordable(roster, draft, terms, target, -amount)}
    onAmount={(amount) => onPrice(target, -amount)}
  />
);
