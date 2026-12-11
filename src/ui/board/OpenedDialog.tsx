import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import { spent, type Target } from "../../bargain/prices";
import { findCastle, findClass, findHero, type Roster } from "../../game/roster";
import { specialtyKindOfHero } from "../../game/specialties";
import { Meter } from "../leaf/Meter";
import { DetailDialog } from "./DetailDialog";
import { HeroDetails } from "./HeroDetails";
import { PriceSection } from "./PriceSection";
import { toneOf } from "./tones";

interface Props {
  readonly roster: Roster;
  readonly target: Target;
  readonly board: Board;
  readonly phase: Phase;
  readonly moreHref: string;
  readonly onMore: () => void;
  readonly onPrice: (target: Target, amount: number) => void;
  readonly onPick: (hero: string) => void;
  readonly onClose: () => void;
}

const metaNote = (castle: string, kind: string | null) =>
  kind === null
    ? `Играя им, соперник платит ещё цену замка «${castle}».`
    : `Играя им, соперник платит ещё цену замка «${castle}» и мета-цену «${kind}».`;

const PickButton = ({ phase, hero, onPick }: { readonly phase: Phase; readonly hero: string; readonly onPick: (hero: string) => void }) =>
  phase.kind !== "picking" ? null : (
    <button type="button" className="primary" disabled={phase.banned.includes(hero)} onClick={() => onPick(hero)}>
      {phase.banned.includes(hero) ? "Запрещён: вы оба выбрали этого героя" : "Играть этим героем"}
    </button>
  );

/** The castle or hero the address opens over the board, with its details, its price, and in the picking phase the pick. */
export const OpenedDialog = ({ roster, target, board, phase, moreHref, onMore, onPrice, onPick, onClose }: Props) => {
  const hero = target.kind === "hero" ? findHero(roster, target.id) : undefined;
  const heroClass = hero && findClass(roster, hero.class);
  const castle = findCastle(roster, hero?.castle ?? target.id);
  if (!castle || (target.kind === "hero" && !heroClass)) return null;
  const status = phase.kind === "pricing" && <Meter label="Бюджет штрафов" used={spent(roster, board.draft, board.terms)} limit={board.terms.budget} />;
  const shared = { roster, board, phase, onPrice };
  return hero && heroClass ? (
    <DetailDialog
      subject={{ target, name: hero.name, brief: `${heroClass.name}, ${castle.name}`, picture: hero.portrait, tone: toneOf(castle.id) }}
      moreHref={moreHref}
      onMore={onMore}
      status={status}
      onClose={onClose}
    >
      <HeroDetails hero={hero} heroClass={heroClass} />
      <PriceSection title="Цена героя" target={target} note={metaNote(castle.name, specialtyKindOfHero(hero)?.name ?? null)} {...shared} />
      <PickButton phase={phase} hero={hero.id} onPick={onPick} />
    </DetailDialog>
  ) : (
    <DetailDialog
      subject={{ target, name: castle.name, brief: "Замок", picture: null, tone: toneOf(castle.id) }}
      moreHref={moreHref}
      onMore={onMore}
      status={status}
      onClose={onClose}
    >
      <PriceSection
        title="Цена замка"
        target={target}
        note={`Штраф за замок расходует бюджет ×${board.terms.castleMultiplier} и действует на всех его героев.`}
        {...shared}
      />
    </DetailDialog>
  );
};
