import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import { priceOf, type Target } from "../../bargain/prices";
import type { Roster } from "../../game/roster";
import { gold } from "../leaf/gold";
import { PriceStepper } from "./PriceStepper";

interface Props {
  readonly roster: Roster;
  readonly title: string;
  readonly target: Target;
  readonly note: string;
  readonly board: Board;
  readonly phase: Phase;
  readonly onPrice: (target: Target, amount: number) => void;
}

const worded = (price: number) =>
  price === 0 ? "не назначена" : price > 0 ? `штраф ${gold(price)}` : `награда ${gold(-price)}`;

/** The prices on one castle or hero: editable while pricing, both sides' prices once they are open. */
export const PriceSection = ({ roster, title, target, note, board, phase, onPrice }: Props) => (
  <section className="price-section">
    <h2>{title}</h2>
    {phase.kind === "pricing" ? (
      <div className="price-editor">
        <PriceStepper roster={roster} label={title} target={target} draft={board.draft} terms={board.terms} steps={[10_000, 1000]} onPrice={onPrice} />
        {note && <p className="hint">{note}</p>}
      </div>
    ) : (
      <ul className="price-lines">
        <li>Ваша цена для соперника: {worded(priceOf(board.draft, target))}.</li>
        {"theirPrices" in phase && <li>Цена соперника для вас: {worded(priceOf(phase.theirPrices, target))}.</li>}
      </ul>
    )}
  </section>
);
