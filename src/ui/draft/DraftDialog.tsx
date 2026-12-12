import type { ReactNode } from "react";
import type { Castle, Hero, HeroClass } from "../../game/roster";
import { DetailDialog } from "../board/DetailDialog";
import { HeroDetails } from "../board/HeroDetails";
import { toneOf } from "../board/tones";

interface Props {
  readonly hero: Hero;
  readonly heroClass: HeroClass;
  readonly castle: Castle;
  /** What can be done with the hero right now: a ban toggle, the pick, or a note on why neither. */
  readonly action: ReactNode;
  readonly onClose: () => void;
}

/** A hero opened over the draft: full details, then what can be done with them at this step. */
export const DraftDialog = ({ hero, heroClass, castle, action, onClose }: Props) => (
  <DetailDialog
    subject={{ target: { kind: "hero", id: hero.id }, name: hero.name, brief: `${heroClass.name}, ${castle.name}`, picture: hero.portrait, tone: toneOf(castle.id) }}
    more={null}
    status={null}
    onClose={onClose}
  >
    <HeroDetails hero={hero} heroClass={heroClass} />
    <div className="draft-action">{action}</div>
  </DetailDialog>
);
