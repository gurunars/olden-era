import { useState } from "react";
import "./portrait.css";

interface Props {
  readonly src: string | null;
  readonly name: string;
  /** Any CSS colour; tints the tile shown when there is no picture. */
  readonly tone: string;
}

const initials = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter((word) => /^\p{Lu}/u.test(word))
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

/** A square picture, or a tinted tile with initials when there is no picture or it will not load. */
export const Portrait = ({ src, name, tone }: Props) => {
  const [failed, setFailed] = useState<string | null>(null);
  return src === null || failed === src ? (
    <span className="portrait portrait-blank" style={{ "--tone": tone } as React.CSSProperties} role="img" aria-label={name}>
      {initials(name) || name.slice(0, 2)}
    </span>
  ) : (
    <img className="portrait" src={src} alt={name} loading="lazy" onError={() => setFailed(src)} />
  );
};
