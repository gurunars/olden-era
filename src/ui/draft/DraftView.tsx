import { heroBansLeft, pickable, type Banned, type Bans, type Closed } from "../../draft/bans";
import type { Draft } from "../../draft/draft";
import type { DraftPhase } from "../../draft/phase";
import { classesOf, findCastle, findClass, findHero, heroesOf, type Hero, type Roster } from "../../game/roster";
import { CastleColumn } from "../board/CastleColumn";
import type { Mark } from "../board/HeroTile";
import { DraftDialog } from "./DraftDialog";
import { DraftStatus } from "./DraftStatus";
import "./draft.css";

interface Props {
  readonly roster: Roster;
  readonly draft: Draft;
  readonly phase: DraftPhase;
  readonly opponentOnline: boolean;
  /** The hero whose dialog is open, or null. */
  readonly opened: string | null;
  readonly hrefOf: (hero: string) => string;
  readonly onOpen: (hero: string) => void;
  readonly onClose: () => void;
  readonly onCopyLink: () => void;
  readonly onToggleBan: (target: Banned) => void;
  readonly onReady: () => void;
  readonly onPick: (hero: string) => void;
}

/** What is out of play as this player sees it now: their own bans while banning, everyone's once they are open. */
const closedNow = (draft: Draft, phase: DraftPhase): Closed => ("closed" in phase ? phase.closed : draft.bans);

const markOf = (phase: DraftPhase, closed: Closed, hero: Hero): Mark | null =>
  "myPick" in phase && phase.myPick === hero.id
    ? "mine"
    : phase.kind === "done" && phase.theirPick === hero.id
      ? "theirs"
      : phase.kind === "picking" && phase.toss?.theirFirst === hero.id
        ? "theirs"
        : closed.heroes.includes(hero.id)
          ? "banned"
          : null;

const BanToggle = ({ banned, full, label, onToggle }: { readonly banned: boolean; readonly full: boolean; readonly label: string; readonly onToggle: () => void }) => (
  <button type="button" className="ban-toggle" aria-pressed={banned} aria-label={label} title={label} disabled={!banned && full} onClick={onToggle}>
    {banned ? "Снять бан" : "Бан"}
  </button>
);

const banToggle = (roster: Roster, draft: Draft, bans: Bans, target: Banned, onToggleBan: (target: Banned) => void) => {
  if (target.kind === "castle") {
    const name = findCastle(roster, target.id)?.name ?? target.id;
    return (
      <span className="castle-bans">
        <span className="hint" title="Сколько героев этого замка ещё можно забанить">
          герои: {draft.rules.heroBansPerCastle - heroBansLeft(roster, draft.rules, bans, target.id)}/{draft.rules.heroBansPerCastle}
        </span>
        <BanToggle banned={bans.castles.includes(target.id)} full={false} label={`Бан замка: ${name}`} onToggle={() => onToggleBan(target)} />
      </span>
    );
  }
  const hero = findHero(roster, target.id);
  return (
    <BanToggle
      banned={bans.heroes.includes(target.id)}
      full={hero !== undefined && heroBansLeft(roster, draft.rules, bans, hero.castle) <= 0}
      label={`Бан героя: ${hero?.name ?? target.id}`}
      onToggle={() => onToggleBan(target)}
    />
  );
};

const pickAction = (roster: Roster, closed: Closed, hero: Hero, onPick: (hero: string) => void) =>
  pickable(roster, closed, hero.id) ? (
    <button type="button" className="primary" onClick={() => onPick(hero.id)}>
      Играть этим героем
    </button>
  ) : (
    <p className="hint">Этот герой недоступен: он или его замок забанен либо остался за соперником.</p>
  );

export const DraftView = ({ roster, draft, phase, opponentOnline, opened, hrefOf, onOpen, onClose, onCopyLink, onToggleBan, onReady, onPick }: Props) => {
  const closed = closedNow(draft, phase);
  const hero = opened === null ? undefined : findHero(roster, opened);
  const heroClass = hero && findClass(roster, hero.class);
  const castle = hero && findCastle(roster, hero.castle);
  return (
    <main className="board">
      <header className="board-head">
        <a href="#/" className="home-link" aria-label="Olden Era, к списку досок">
          <span aria-hidden="true">⌂</span>
        </a>
        <strong className="draft-title">Баны и выбор</strong>
        <span
          className={opponentOnline ? "presence presence-on" : "presence"}
          role="status"
          title={opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
          aria-label={opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
        />
        <button type="button" className="action" title="Скопировать ссылку на драфт" aria-label="Скопировать ссылку на драфт" onClick={onCopyLink}>
          🔗
        </button>
      </header>
      {phase.kind === "banning" && (
        <button type="button" className="fab" title="Готово: зафиксировать баны" aria-label="Зафиксировать баны" onClick={onReady}>
          ✓
        </button>
      )}
      <DraftStatus roster={roster} rules={draft.rules} phase={phase} />
      <div className="castles">
        {roster.castles.map((shown) => (
          <CastleColumn
            key={shown.id}
            castle={shown}
            closed={closed.castles.includes(shown.id)}
            groups={classesOf(roster, shown.id).map((known) => ({ heroClass: known, heroes: heroesOf(roster, known.id) }))}
            castleHref={hrefOf("")}
            castleAmount={0}
            heroHref={(tile) => hrefOf(tile.id)}
            heroAmount={() => 0}
            heroMark={(tile) => markOf(phase, closed, tile)}
            onPoint={() => undefined}
            onOpen={(target) => target.kind === "hero" && onOpen(target.id)}
            stepperOf={
              phase.kind === "banning"
                ? (target) => (target.kind === "specialty" ? null : banToggle(roster, draft, draft.bans, target, onToggleBan))
                : null
            }
          />
        ))}
      </div>
      {hero && heroClass && castle && (
        <DraftDialog
          hero={hero}
          heroClass={heroClass}
          castle={castle}
          onClose={onClose}
          action={
            phase.kind === "banning"
              ? banToggle(roster, draft, draft.bans, { kind: "hero", id: hero.id }, onToggleBan)
              : phase.kind === "picking"
                ? pickAction(roster, phase.closed, hero, onPick)
                : null
          }
        />
      )}
    </main>
  );
};
