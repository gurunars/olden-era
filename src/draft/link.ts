import type { Rules } from "./bans";

export interface DraftLink {
  readonly id: string;
  readonly rules: Rules;
  /** The hero whose dialog is open over the draft, or null. */
  readonly open: string | null;
}

const count = (text: string | null): number | null => (text !== null && /^\d{1,2}$/.test(text) ? Number(text) : null);

/** The part of the address after "#" that opens this draft with these rules. */
export const draftHash = ({ id, rules, open }: DraftLink): string =>
  `#/draft/${id}${open === null ? "" : `/hero/${open}`}?heroes=${rules.heroBansPerCastle}`;

export const draftLinkFrom = (hash: string): DraftLink | null => {
  const match = /^#\/draft\/([A-Za-z0-9-]{8,64})(?:\/hero\/([a-z0-9-]+))?\?(.*)$/.exec(hash);
  if (!match) return null;
  const query = new URLSearchParams(match[3]);
  const heroBansPerCastle = count(query.get("heroes"));
  return heroBansPerCastle === null ? null : { id: match[1]!, rules: { heroBansPerCastle }, open: match[2] ?? null };
};
