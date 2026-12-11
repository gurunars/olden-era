import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import { priceOf, spent, type Target } from "../../bargain/prices";
import type { Roster } from "../../game/roster";
import { heroesOfKind, specialtyKinds } from "../../game/specialties";
import { Amount } from "../leaf/Amount";
import { Meter } from "../leaf/Meter";
import { Modal } from "../leaf/Modal";
import { Portrait } from "../leaf/Portrait";
import { PriceStepper } from "./PriceStepper";
import { toneOf } from "./tones";
import "./meta-dialog.css";

interface Props {
  readonly roster: Roster;
  readonly board: Board;
  readonly phase: Phase;
  readonly onPrice: (target: Target, amount: number) => void;
  readonly onClose: () => void;
}

const PricesShown = ({ board, phase, target }: { readonly board: Board; readonly phase: Phase; readonly target: Target }) => (
  <span className="meta-prices">
    <span title="Ваша цена для соперника">
      Вы: <Amount amount={priceOf(board.draft, target)} />
      {priceOf(board.draft, target) === 0 && "0"}
    </span>
    {"theirPrices" in phase && (
      <span title="Цена соперника для вас">
        Соперник: <Amount amount={priceOf(phase.theirPrices, target)} />
        {priceOf(phase.theirPrices, target) === 0 && "0"}
      </span>
    )}
  </span>
);

/** Meta prices: one price on a kind of specialty, such as logistics, falls on every hero of that kind in every castle. */
export const MetaDialog = ({ roster, board, phase, onPrice, onClose }: Props) => (
  <Modal
    label="Мета-штрафы"
    onClose={onClose}
    head={
      <div className="trade-subject">
        <strong>Мета-штрафы</strong>
        <span>По типу специализации, на всех таких героев. Штраф расходует бюджет ×{board.terms.castleMultiplier} за каждого героя.</span>
      </div>
    }
    foot={
      <>
        {phase.kind === "pricing" && <Meter label="Бюджет штрафов" used={spent(roster, board.draft, board.terms)} limit={board.terms.budget} />}
        <button type="button" className="primary" onClick={onClose}>
          Готово
        </button>
      </>
    }
  >
    <ul className="meta-kinds">
      {specialtyKinds.map((kind) => {
        const heroes = heroesOfKind(roster, kind.id);
        const target: Target = { kind: "specialty", id: kind.id };
        return (
          <li key={kind.id}>
            <div className="meta-kind-head">
              <strong>{kind.name}</strong>
              <span className="meta-count">
                {heroes.length} × {board.terms.castleMultiplier}
              </span>
            </div>
            <ul className="meta-heroes" aria-label={heroes.map((hero) => hero.name).join(", ")}>
              {heroes.map((hero) => (
                <li key={hero.id} title={hero.name}>
                  <Portrait src={hero.portrait} name={hero.name} tone={toneOf(hero.castle)} />
                </li>
              ))}
            </ul>
            {phase.kind === "pricing" ? (
              <PriceStepper
                roster={roster}
                label={`Мета-цена: ${kind.name}`}
                target={target}
                draft={board.draft}
                terms={board.terms}
                steps={[1000]}
                onPrice={onPrice}
              />
            ) : (
              <PricesShown board={board} phase={phase} target={target} />
            )}
          </li>
        );
      })}
    </ul>
  </Modal>
);
