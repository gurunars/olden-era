import { createStore, del, get, set, values } from "idb-keyval";
import type { Board } from "../bargain/board";

export interface SavedBoard {
  readonly id: string;
  readonly board: Board;
  /** Milliseconds since the epoch. */
  readonly savedAt: number;
}

export interface BoardStore {
  readonly save: (saved: SavedBoard) => Promise<void>;
  readonly load: (id: string) => Promise<SavedBoard | undefined>;
  readonly all: () => Promise<readonly SavedBoard[]>;
  readonly forget: (id: string) => Promise<void>;
}

/** Boards kept in this browser's own database, so they are still there next session. */
export const browserBoards = (): BoardStore => {
  const database = createStore("olden-era-bargain", "boards");
  return {
    save: (saved) => set(saved.id, saved, database),
    load: (id) => get<SavedBoard>(id, database),
    all: () => values<SavedBoard>(database),
    forget: (id) => del(id, database),
  };
};
