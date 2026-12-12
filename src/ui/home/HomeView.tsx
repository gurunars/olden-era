import { useState } from "react";
import { boardHash } from "../../bargain/link";
import { phase } from "../../bargain/phase";
import { defaultTerms, type Terms } from "../../bargain/prices";
import type { Roster } from "../../game/roster";
import { defaultRules } from "../../draft/bans";
import { draftHash } from "../../draft/link";
import { draftPhase } from "../../draft/phase";
import type { SavedBoard, SavedDraft } from "../../store/boards";
import "./home.css";

interface Props {
  readonly roster: Roster;
  readonly saved: readonly SavedBoard[];
  readonly onCreate: (terms: Terms) => void;
  readonly onForget: (id: string) => void;
  readonly savedDrafts: readonly SavedDraft[];
  readonly onCreateDraft: () => void;
  readonly onForgetDraft: (id: string) => void;
}

const draftStages = {
  banning: "Драфт: баны",
  awaitingBans: "Драфт: ожидание банов соперника",
  picking: "Драфт: выбор героя",
  awaitingPick: "Драфт: ожидание выбора соперника",
  done: "Драфт завершён",
  broken: "Драфт сорван",
} as const;

const stages = {
  pricing: "Назначение цен",
  awaitingPrices: "Ожидание цен соперника",
  picking: "Выбор героя",
  awaitingPick: "Ожидание выбора соперника",
  settled: "Расчёт завершён",
  broken: "Торг сорван",
} as const;

const whole = (text: string) => (/^\d+$/.test(text) ? Number(text) : null);

export const HomeView = ({ roster, saved, onCreate, onForget, savedDrafts, onCreateDraft, onForgetDraft }: Props) => {
  const [budget, setBudget] = useState(String(defaultTerms.budget));
  const [castleMultiplier, setCastleMultiplier] = useState(String(defaultTerms.castleMultiplier));
  const [goldCap, setGoldCap] = useState("");
  const terms =
    whole(budget) !== null && whole(castleMultiplier) !== null && (goldCap === "" || whole(goldCap) !== null)
      ? { budget: whole(budget)!, castleMultiplier: whole(castleMultiplier)!, goldCap: whole(goldCap) }
      : null;
  return (
    <main className="home">
      <h1>Olden Era: торг</h1>
      <p className="lead">
        Два игрока назначают друг другу цены на замки и героев, а затем одновременно выбирают. Сильный выбор стоит
        золота, слабый его приносит, а доска считает, кто кому должен.
      </p>
      <form
        className="new-board"
        onSubmit={(event) => {
          event.preventDefault();
          if (terms) onCreate(terms);
        }}
      >
        <h2>Торг: новая доска</h2>
        <label>
          <span>Бюджет штрафов на игрока, в золоте</span>
          <input inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} />
        </label>
        <label>
          <span>Во сколько раз штраф за замок дороже штрафа за героя</span>
          <input inputMode="numeric" value={castleMultiplier} onChange={(event) => setCastleMultiplier(event.target.value)} />
        </label>
        <label>
          <span>Стартовое золото в игре: задолжать больше нельзя (оставьте пустым, если ограничения нет)</span>
          <input inputMode="numeric" value={goldCap} onChange={(event) => setGoldCap(event.target.value)} />
        </label>
        <button type="submit" className="primary" disabled={!terms}>
          Создать доску
        </button>
      </form>
      <section className="new-board">
        <h2>Баны и выбор</h2>
        <p className="hint">
          Без золота. Каждый тайно банит замков: {defaultRules.castleBans}, и до {defaultRules.heroBansPerCastle} героев в каждом замке;
          баны открываются одновременно. Затем оба тайно выбирают героя из оставшихся. Если выбрали один замок, монета решает,
          кто его оставит, а второй выбирает заново.
        </p>
        <button type="button" className="primary" onClick={onCreateDraft}>
          Создать драфт
        </button>
      </section>
      {saved.length + savedDrafts.length > 0 && (
        <section>
          <h2>Ваши доски</h2>
          <ul className="saved">
            {[...savedDrafts]
              .sort((a, b) => b.savedAt - a.savedAt)
              .map(({ id, draft, savedAt }) => (
                <li key={id}>
                  <a href={draftHash({ id, rules: draft.rules, open: null })}>
                    <strong>{draftStages[draftPhase(roster, draft).kind]}</strong>
                    <span>{new Date(savedAt).toLocaleString("ru-RU")}</span>
                  </a>
                  <button type="button" className="quiet" onClick={() => onForgetDraft(id)}>
                    Удалить
                  </button>
                </li>
              ))}
            {[...saved]
              .sort((a, b) => b.savedAt - a.savedAt)
              .map(({ id, board, savedAt }) => (
                <li key={id}>
                  <a href={boardHash({ id, terms: board.terms, open: null })}>
                    <strong>{stages[phase(roster, board).kind]}</strong>
                    <span>{new Date(savedAt).toLocaleString("ru-RU")}</span>
                  </a>
                  <button type="button" className="quiet" onClick={() => onForget(id)}>
                    Удалить
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}
    </main>
  );
};
