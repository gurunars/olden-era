import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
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

/** An ornamented panel beside its anchor: to the right where there is room, and moved up as far as it takes to stay whole on screen. */
export const Tooltip = ({ anchor, children }: Props) => {
  const panel = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const height = panel.current?.offsetHeight ?? 0;
    setTop(Math.max(GAP, Math.min(anchor.top, window.innerHeight - height - GAP)));
  }, [anchor.top, children]);
  const fitsRight = anchor.right + GAP + WIDTH <= window.innerWidth;
  return (
    <div
      ref={panel}
      className="tooltip"
      role="tooltip"
      style={{
        width: WIDTH,
        left: fitsRight ? anchor.right + GAP : Math.max(GAP, anchor.left - GAP - WIDTH),
        top: top ?? anchor.top,
        visibility: top === null ? "hidden" : "visible",
      }}
    >
      {children}
    </div>
  );
};
