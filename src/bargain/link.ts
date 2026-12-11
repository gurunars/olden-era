import type { Target, Terms } from "./prices";

/** What is open over the board: a castle's or hero's page or dialog, or the dialog of meta prices on specialty kinds. */
export type Opened = { readonly view: "page" | "trade"; readonly target: Target } | { readonly view: "meta" };

export interface BoardLink {
  readonly id: string;
  readonly terms: Terms;
  /** What is open over the board, or null for the board itself. */
  readonly open: Opened | null;
}

const wholeNumber = (text: string | null): number | null =>
  text !== null && /^\d{1,12}$/.test(text) ? Number(text) : null;

const openedPath = (open: Opened | null): string =>
  open === null
    ? ""
    : open.view === "meta"
      ? "/meta"
      : `${open.view === "trade" ? "/trade" : ""}/${open.target.kind}/${open.target.id}`;

/** The part of the address after "#" that opens this board with these terms. */
export const boardHash = ({ id, terms, open }: BoardLink): string =>
  `#/board/${id}${openedPath(open)}?budget=${terms.budget}&castle=${terms.castleMultiplier}${terms.goldCap === null ? "" : `&cap=${terms.goldCap}`}`;

export const boardLinkFrom = (hash: string): BoardLink | null => {
  const match = /^#\/board\/([A-Za-z0-9-]{8,64})(\/meta|(?:(\/trade)?\/(castle|hero)\/([a-z0-9-]+)))?\?(.*)$/.exec(hash);
  if (!match) return null;
  const [, id, opened, trade, kind, target, terms] = match;
  const query = new URLSearchParams(terms);
  const budget = wholeNumber(query.get("budget"));
  const castleMultiplier = wholeNumber(query.get("castle"));
  const goldCap = wholeNumber(query.get("cap"));
  return budget === null || castleMultiplier === null || (query.has("cap") && goldCap === null)
    ? null
    : {
        id: id!,
        terms: { budget, castleMultiplier, goldCap },
        open:
          opened === "/meta"
            ? { view: "meta" }
            : kind === "castle" || kind === "hero"
              ? { view: trade ? "trade" : "page", target: { kind, id: target! } }
              : null,
      };
};
