import { shortGold } from "./gold";
import "./amount.css";

/** A signed gold amount as a small tag: a cost in one colour, a gain in the other, nothing at zero. */
export const Amount = ({ amount }: { readonly amount: number }) =>
  amount === 0 ? null : (
    <span className={amount > 0 ? "amount amount-cost" : "amount amount-gain"}>
      {amount > 0 ? "−" : "+"}
      {shortGold(Math.abs(amount))}
    </span>
  );
