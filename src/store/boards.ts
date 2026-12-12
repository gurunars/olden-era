import { createStore, del, get, set, values } from "idb-keyval";
import type { Board } from "../bargain/board";
import type { Draft } from "../draft/draft";

export interface SavedBoard {
  readonly id: string;
  readonly board: Board;
  /** Milliseconds since the epoch. */
  readonly savedAt: number;
}

export interface SavedDraft {
  readonly id: string;
  readonly draft: Draft;
  /** Milliseconds since the epoch. */
  readonly savedAt: number;
}

export interface Kept<T> {
  readonly save: (saved: T) => Promise<void>;
  readonly load: (id: string) => Promise<T | undefined>;
  readonly all: () => Promise<readonly T[]>;
  readonly forget: (id: string) => Promise<void>;
}

export type BoardStore = Kept<SavedBoard>;
export type DraftStore = Kept<SavedDraft>;

const keptIn = <T extends { readonly id: string }>(name: string): Kept<T> => {
  const database = createStore(name, "boards");
  return {
    save: (saved) => set(saved.id, saved, database),
    load: (id) => get<T>(id, database),
    all: () => values<T>(database),
    forget: (id) => del(id, database),
  };
};

/** Boards kept in this browser's own database, so they are still there next session. */
export const browserBoards = (): BoardStore => keptIn<SavedBoard>("olden-era-bargain");

/** Ban-and-pick drafts, kept apart from the bargain boards. */
export const browserDrafts = (): DraftStore => keptIn<SavedDraft>("olden-era-draft");
