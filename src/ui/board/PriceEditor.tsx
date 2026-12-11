interface Props {
  /** Positive is a penalty, negative a reward. */
  readonly price: number;
  readonly note: string;
  readonly onPrice: (price: number) => void;
}

const wholeGold = (text: string) => Math.max(0, Math.round(Number(text) || 0));

export const PriceEditor = ({ price, note, onPrice }: Props) => (
  <div className="price-editor">
    <label>
      <span>Штраф: соперник платит вам</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={1000}
        placeholder="0"
        value={price > 0 ? price : ""}
        onChange={(event) => onPrice(wholeGold(event.target.value))}
      />
    </label>
    <label>
      <span>Награда: вы платите сопернику</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={1000}
        placeholder="0"
        value={price < 0 ? -price : ""}
        onChange={(event) => onPrice(-wholeGold(event.target.value))}
      />
    </label>
    <p className="hint">{note}</p>
  </div>
);
