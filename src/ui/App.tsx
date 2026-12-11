import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { boardHash, boardLinkFrom } from "../bargain/link";
import type { Roster } from "../game/roster";
import type { BoardStore, SavedBoard } from "../store/boards";
import { BoardScreen } from "./board/BoardScreen";
import { HomeView } from "./home/HomeView";

interface Props {
  readonly roster: Roster;
  readonly store: BoardStore;
}

const onHashChange = (changed: () => void) => {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
};

const Home = ({ roster, store }: Props) => {
  const [saved, setSaved] = useState<readonly SavedBoard[]>([]);
  const refresh = useCallback(() => void store.all().then(setSaved), [store]);
  useEffect(refresh, [refresh]);
  return (
    <HomeView
      roster={roster}
      saved={saved}
      onCreate={(terms) => {
        location.hash = boardHash({ id: crypto.randomUUID(), terms, open: null });
      }}
      onForget={(id) => void store.forget(id).then(refresh)}
    />
  );
};

export const App = ({ roster, store }: Props) => {
  const hash = useSyncExternalStore(onHashChange, () => location.hash);
  const link = boardLinkFrom(hash);
  return link ? <BoardScreen key={link.id} link={link} roster={roster} store={store} /> : <Home roster={roster} store={store} />;
};
