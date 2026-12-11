import type { ReactNode } from "react";
import "./tooltip.css";

export interface Anchor {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface Props {
  /** Where on the screen the thing being explained is, in viewport pixels. */
  readonly anchor: Anchor;
  readonly children: ReactNode;
}

const WIDTH = 352;
const GAP = 10;

/** An ornamented panel beside its anchor: to the right where there is room, hanging from whichever edge keeps it on screen. */
export const Tooltip = ({ anchor, children }: Props) => {
  const fitsRight = anchor.right + GAP + WIDTH <= window.innerWidth;
  const upperHalf = anchor.top < window.innerHeight / 2;
  return (
    <div
      className="tooltip"
      role="tooltip"
      style={{
        width: WIDTH,
        left: fitsRight ? anchor.right + GAP : Math.max(GAP, anchor.left - GAP - WIDTH),
        ...(upperHalf ? { top: Math.max(GAP, anchor.top) } : { bottom: Math.max(GAP, window.innerHeight - anchor.bottom) }),
      }}
    >
      {children}
    </div>
  );
};
