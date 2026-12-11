import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { boardHash, boardLinkFrom } from "../bargain/link";
import type { Roster } from "../game/roster";
import type { BoardStore, SavedBoard } from "../store/boards";
import { BoardScreen } from "./board/BoardScreen";
import type { Steps } from "./history";
import { inAppTarget } from "./history";
import { HomeView } from "./home/HomeView";

interface Props {
  readonly roster: Roster;
  readonly store: BoardStore;
  readonly steps: Steps;
}

const Home = ({ roster, store, steps }: Props) => {
  const [saved, setSaved] = useState<readonly SavedBoard[]>([]);
  const refresh = useCallback(() => void store.all().then(setSaved), [store]);
  useEffect(refresh, [refresh]);
  return (
    <HomeView
      roster={roster}
      saved={saved}
      onCreate={(terms) => {
        steps.open(boardHash({ id: crypto.randomUUID(), terms, open: null }));
      }}
      onForget={(id) => void store.forget(id).then(refresh)}
    />
  );
};

/** Plain clicks on the app's own links become steps that remember where they came from. */
const useInAppLinks = (steps: Steps) =>
  useEffect(() => {
    const follow = (event: MouseEvent) => {
      const target = inAppTarget(event);
      if (target === null) return;
      event.preventDefault();
      steps.open(target);
    };
    document.addEventListener("click", follow);
    return () => document.removeEventListener("click", follow);
  }, [steps]);

export const App = ({ roster, store, steps }: Props) => {
  const hash = useSyncExternalStore(steps.subscribe, steps.current);
  useInAppLinks(steps);
  const link = boardLinkFrom(hash);
  return link ? (
    <BoardScreen key={link.id} link={link} roster={roster} store={store} steps={steps} />
  ) : (
    <Home roster={roster} store={store} steps={steps} />
  );
};
