import type { Board } from "../../bargain/board";
import type { Breach, Phase } from "../../bargain/phase";
import { spent } from "../../bargain/prices";
import type { Settlement } from "../../bargain/settlement";
import { findHero, type Roster } from "../../game/roster";
import { gold } from "../leaf/gold";
import { Meter } from "../leaf/Meter";

interface Props {
  readonly roster: Roster;
  readonly board: Board;
  readonly phase: Phase;
}

const breaches: Readonly<Record<Breach, string>> = {
  pricesResealed: "Соперник подменил зафиксированные цены после того, как увидел ваши.",
  pricesDoNotMatchSeal: "Соперник открыл не те цены, которые зафиксировал.",
  pricesOverBudget: "Цены соперника превышают бюджет.",
  pickDoesNotMatchSeal: "Соперник открыл не тот выбор, который зафиксировал.",
  pickNotAllowed: "Соперник выбрал запрещённого или несуществующего героя.",
};

const debt = ({ net }: Settlement) =>
  net === 0
    ? "Никто никому не должен."
    : net > 0
      ? `Вы должны сопернику ${gold(net)} золота.`
      : `Соперник должен вам ${gold(-net)} золота.`;

const paid = (amount: number) =>
  amount === 0 ? "бесплатно" : amount > 0 ? `штраф ${gold(amount)}` : `награда ${gold(-amount)}`;

const nameOf = (roster: Roster, hero: string) => findHero(roster, hero)?.name ?? hero;

const bannedNote = (roster: Roster, banned: readonly string[]) =>
  banned.length === 0 ? null : (
    <p className="hint">Запрещены, потому что вы оба их выбрали: {banned.map((hero) => nameOf(roster, hero)).join(", ")}.</p>
  );

export const StatusPanel = ({ roster, board, phase }: Props) => {
  switch (phase.kind) {
    case "pricing":
      return (
        <section className="status">
          <div>
            <h2>Раунд 1: назначьте цены</h2>
            <p>
              Откройте замок или героя, чтобы назначить сопернику штраф или награду за игру им. На портрете видна вся
              цена героя вместе с ценой замка. Соперник ничего не увидит, пока вы оба не зафиксируете цены кнопкой ✓ внизу. {phase.opponentLocked && <strong>Соперник уже зафиксировал цены.</strong>}
            </p>
          </div>
          <Meter label="Бюджет штрафов" used={spent(board.draft, board.terms)} limit={board.terms.budget} />
        </section>
      );
    case "awaitingPrices":
      return (
        <section className="status">
          <div>
            <h2>Цены зафиксированы</h2>
            <p>
              {phase.editable
                ? "Ждём, пока соперник зафиксирует свои. До этого цены можно изменить кнопкой ✎ внизу. Оба списка цен откроются одновременно."
                : "Соперник тоже зафиксировал цены, теперь их не изменить. Открываем оба списка."}
            </p>
          </div>
        </section>
      );
    case "picking":
      return (
        <section className="status">
          <div>
            <h2>Раунд 2: выберите героя</h2>
            <p>
              На каждом портрете указано, во что вам обойдётся игра этим героем вместе с ценой замка. Откройте героя,
              чтобы выбрать его. Ваш выбор скрыт, пока не выберете оба.{" "}
              {phase.opponentPicked && <strong>Соперник уже выбрал.</strong>}
            </p>
            {bannedNote(roster, phase.banned)}
          </div>
        </section>
      );
    case "awaitingPick":
      return (
        <section className="status">
          <div>
            <h2>Ваш выбор: {nameOf(roster, phase.myPick)}</h2>
            <p>Ждём выбора соперника.</p>
            {bannedNote(roster, phase.banned)}
          </div>
        </section>
      );
    case "settled":
      return (
        <section className="status status-settled">
          <div>
            <h2>{debt(phase.settlement)}</h2>
            <p>
              Ваш герой: {nameOf(roster, phase.myPick)} ({paid(phase.settlement.iPay)}). Герой соперника:{" "}
              {nameOf(roster, phase.theirPick)} ({paid(phase.settlement.theyPay)}).
              {board.terms.goldCap !== null && ` Долг ограничен стартовым золотом: ${gold(board.terms.goldCap)}.`}
            </p>
            {bannedNote(roster, phase.banned)}
          </div>
        </section>
      );
    case "broken":
      return (
        <section className="status status-broken">
          <div>
            <h2>Торг не может продолжаться</h2>
            <p>{breaches[phase.breach]} Создайте новую доску, чтобы поторговаться заново.</p>
          </div>
        </section>
      );
  }
};
