import { useState } from "react";
import { boardHash } from "../../bargain/link";
import { phase } from "../../bargain/phase";
import { defaultTerms, type Terms } from "../../bargain/prices";
import type { Roster } from "../../game/roster";
import type { SavedBoard } from "../../store/boards";
import "./home.css";

interface Props {
  readonly roster: Roster;
  readonly saved: readonly SavedBoard[];
  readonly onCreate: (terms: Terms) => void;
  readonly onForget: (id: string) => void;
}

const stages = {
  pricing: "Назначение цен",
  awaitingPrices: "Ожидание цен соперника",
  picking: "Выбор героя",
  awaitingPick: "Ожидание выбора соперника",
  settled: "Расчёт завершён",
  broken: "Торг сорван",
} as const;

const whole = (text: string) => (/^\d+$/.test(text) ? Number(text) : null);

export const HomeView = ({ roster, saved, onCreate, onForget }: Props) => {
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
        <h2>Новая доска</h2>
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
      {saved.length > 0 && (
        <section>
          <h2>Ваши доски</h2>
          <ul className="saved">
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
