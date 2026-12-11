import type { Target, Terms } from "./prices";

export interface BoardLink {
  readonly id: string;
  readonly terms: Terms;
  /** The castle or hero whose page is open on the board, or null for the board itself. */
  readonly open: Target | null;
}

const wholeNumber = (text: string | null): number | null =>
  text !== null && /^\d{1,12}$/.test(text) ? Number(text) : null;

/** The part of the address after "#" that opens this board with these terms. */
export const boardHash = ({ id, terms, open }: BoardLink): string =>
  `#/board/${id}${open ? `/${open.kind}/${open.id}` : ""}?budget=${terms.budget}&castle=${terms.castleMultiplier}${terms.goldCap === null ? "" : `&cap=${terms.goldCap}`}`;

export const boardLinkFrom = (hash: string): BoardLink | null => {
  const match = /^#\/board\/([A-Za-z0-9-]{8,64})(?:\/(castle|hero)\/([a-z0-9-]+))?\?(.*)$/.exec(hash);
  if (!match) return null;
  const [, id, kind, target, terms] = match;
  const query = new URLSearchParams(terms);
  const budget = wholeNumber(query.get("budget"));
  const castleMultiplier = wholeNumber(query.get("castle"));
  const goldCap = wholeNumber(query.get("cap"));
  return budget === null || castleMultiplier === null || (query.has("cap") && goldCap === null)
    ? null
    : {
        id: id!,
        terms: { budget, castleMultiplier, goldCap },
        open: kind === "castle" || kind === "hero" ? { kind, id: target! } : null,
      };
};
