import type { ReactNode } from "react";
import type { Target } from "../../bargain/prices";
import { Modal } from "../leaf/Modal";
import { Portrait } from "../leaf/Portrait";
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
  readonly moreHref: string;
  /** Leaves the dialog for the page it was opened over. */
  readonly onMore: () => void;
  /** Shown beside the close button, such as the budget while prices are set. */
  readonly status: ReactNode;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/** A castle or hero opened over the board: what it is up top, its details and price below. */
export const DetailDialog = ({ subject, moreHref, onMore, status, onClose, children }: Props) => (
  <Modal
    label={subject.name}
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
          }}
          title="Подробнее"
          aria-label={`Подробнее: ${subject.name}`}
        >
          <TomeIcon />
        </a>
      </>
    }
    foot={
      <>
        {status}
        <button type="button" className="primary" onClick={onClose}>
          Готово
        </button>
      </>
    }
  >
    {children}
  </Modal>
);
