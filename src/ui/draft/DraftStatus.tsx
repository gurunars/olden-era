import type { DraftBreach, DraftPhase, Toss } from "../../draft/phase";
import type { Rules } from "../../draft/bans";
import { findCastle, findHero, type Roster } from "../../game/roster";

interface Props {
  readonly roster: Roster;
  readonly rules: Rules;
  readonly phase: DraftPhase;
}

const breaches: Readonly<Record<DraftBreach, string>> = {
  bansDoNotMatchSeal: "Соперник открыл не те баны, которые зафиксировал.",
  bansNotAllowed: "Баны соперника нарушают правила: их больше, чем можно, или таких замков и героев нет.",
  pickDoesNotMatchSeal: "Соперник открыл не тот выбор, который зафиксировал.",
  pickNotAllowed: "Соперник выбрал забаненного или несуществующего героя.",
};

const heroName = (roster: Roster, id: string) => findHero(roster, id)?.name ?? id;
const castleName = (roster: Roster, id: string) => findCastle(roster, id)?.name ?? id;
const played = (roster: Roster, id: string) => `${heroName(roster, id)} (${castleName(roster, findHero(roster, id)?.castle ?? "")})`;

const tossed = (roster: Roster, toss: Toss | null) =>
  toss && (
    <p className="draft-toss">
      🪙 Вы оба выбрали замок «{castleName(roster, toss.castle)}»: вы — {heroName(roster, toss.myFirst)}, соперник —{" "}
      {heroName(roster, toss.theirFirst)}. Жребий: {toss.iKeep ? "выбор остаётся за вами, соперник выбирает заново" : "выбор остаётся за соперником, вы выбираете заново"}.
    </p>
  );

export const DraftStatus = ({ roster, rules, phase }: Props) => {
  switch (phase.kind) {
    case "banning":
      return (
        <section className="status">
          <div>
            <h2>Шаг 1: баны</h2>
            <p>
              Забаньте замков: {rules.castleBans}, и до {rules.heroBansPerCastle} героев в каждом замке. Соперник делает то же
              самое и ваших банов не видит. Когда закончите, нажмите ✓ внизу: баны обоих откроются одновременно и могут
              совпасть. {phase.opponentReady && <strong>Соперник уже готов.</strong>}
            </p>
          </div>
        </section>
      );
    case "awaitingBans":
      return (
        <section className="status">
          <div>
            <h2>Баны зафиксированы</h2>
            <p>Ждём, пока соперник закончит свои. Изменить баны уже нельзя.</p>
          </div>
        </section>
      );
    case "picking":
      return (
        <section className="status">
          <div>
            <h2>{phase.toss ? "Выберите другого героя" : "Шаг 2: выберите героя"}</h2>
            {tossed(roster, phase.toss)}
            <p>
              {phase.toss
                ? `Замок «${castleName(roster, phase.toss.castle)}» остался за соперником. Откройте героя из другого замка и выберите его.`
                : "Откройте любого героя из оставшихся и выберите его. Выбор скрыт, пока не выберете оба. Если выберете один замок, монета решит, кто его оставит."}{" "}
              {!phase.toss && phase.opponentPicked && <strong>Соперник уже выбрал.</strong>}
            </p>
          </div>
        </section>
      );
    case "awaitingPick":
      return (
        <section className="status">
          <div>
            <h2>Ваш выбор: {heroName(roster, phase.myPick)}</h2>
            {tossed(roster, phase.toss)}
            <p>{phase.toss ? "Ждём, пока соперник выберет героя из другого замка." : "Ждём выбора соперника."}</p>
          </div>
        </section>
      );
    case "done":
      return (
        <section className="status status-settled">
          <div>
            <h2>Вы играете: {played(roster, phase.myPick)}</h2>
            <p>Соперник играет: {played(roster, phase.theirPick)}.</p>
            {tossed(roster, phase.toss)}
          </div>
        </section>
      );
    case "broken":
      return (
        <section className="status status-broken">
          <div>
            <h2>Драфт не может продолжаться</h2>
            <p>{breaches[phase.breach]} Создайте новый, чтобы начать заново.</p>
          </div>
        </section>
      );
  }
};
