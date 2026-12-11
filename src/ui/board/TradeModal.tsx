import { spent, type Prices, type Target, type Terms } from "../../bargain/prices";
import { Meter } from "../leaf/Meter";
import { Modal } from "../leaf/Modal";
import { Portrait } from "../leaf/Portrait";
import { SignedInput } from "../leaf/SignedInput";
import { TomeIcon } from "../leaf/TomeIcon";

export interface Subject {
  readonly target: Target;
  readonly name: string;
  readonly brief: string;
  readonly picture: string | null;
  readonly tone: string;
}

interface Props {
  readonly subject: Subject;
  readonly draft: Prices;
  readonly terms: Terms;
  readonly price: number;
  readonly moreHref: string;
  /** Leaves the dialog for the page it was opened over. */
  readonly onMore: () => void;
  readonly onPrice: (amount: number) => void;
  readonly onClose: () => void;
}

/** Setting one price: a penalty is the opponent's loss, shown as minus; a reward their gain, shown as plus. */
export const TradeModal = ({ subject, draft, terms, price, moreHref, onMore, onPrice, onClose }: Props) => (
  <Modal
    label={`Цена: ${subject.name}`}
    onClose={onClose}
    head={
      <>
        <span className="trade-picture">
          <Portrait src={subject.picture} name={subject.name} tone={subject.tone} />
        </span>
        <div className="trade-subject">
          <strong>{subject.name}</strong>
          <span>{subject.brief}</span>
        </div>
        <a
          className="trade-more"
          href={moreHref}
          onClick={(event) => {
            event.preventDefault();
            onMore();
          }} title="Подробнее" aria-label={`Подробнее: ${subject.name}`}>
          <TomeIcon />
        </a>
      </>
    }
    foot={
      <>
        <Meter label="Бюджет штрафов" used={spent(draft, terms)} limit={terms.budget} />
        <button type="button" className="primary" onClick={onClose}>
          Готово
        </button>
      </>
    }
  >
    <SignedInput
      label="Цена"
      amount={-price}
      sides={{ minus: "Штраф", plus: "Награда" }}
      step={1000}
      onAmount={(amount) => onPrice(-amount)}
    />
    {subject.target.kind === "castle" && (
      <p className="hint trade-note">Штраф за замок расходует бюджет ×{terms.castleMultiplier} и действует на всех его героев.</p>
    )}
  </Modal>
);
