import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { boardHash, boardLinkFrom } from "../bargain/link";
import type { Roster } from "../game/roster";
import { defaultRules } from "../draft/bans";
import { draftHash, draftLinkFrom } from "../draft/link";
import type { BoardStore, DraftStore, SavedBoard, SavedDraft } from "../store/boards";
import { BoardScreen } from "./board/BoardScreen";
import { DraftScreen } from "./draft/DraftScreen";
import type { Steps } from "./history";
import { inAppTarget } from "./history";
import { HomeView } from "./home/HomeView";

interface Props {
  readonly roster: Roster;
  readonly store: BoardStore;
  readonly drafts: DraftStore;
  readonly steps: Steps;
}

const Home = ({ roster, store, drafts, steps }: Props) => {
  const [saved, setSaved] = useState<readonly SavedBoard[]>([]);
  const [savedDrafts, setSavedDrafts] = useState<readonly SavedDraft[]>([]);
  const refresh = useCallback(() => {
    void store.all().then(setSaved);
    void drafts.all().then(setSavedDrafts);
  }, [store, drafts]);
  useEffect(refresh, [refresh]);
  return (
    <HomeView
      roster={roster}
      saved={saved}
      onCreate={(terms) => {
        steps.open(boardHash({ id: crypto.randomUUID(), terms, open: null }));
      }}
      onForget={(id) => void store.forget(id).then(refresh)}
      savedDrafts={savedDrafts}
      onCreateDraft={() => steps.open(draftHash({ id: crypto.randomUUID(), rules: defaultRules, open: null }))}
      onForgetDraft={(id) => void drafts.forget(id).then(refresh)}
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

export const App = ({ roster, store, drafts, steps }: Props) => {
  const hash = useSyncExternalStore(steps.subscribe, steps.current);
  useInAppLinks(steps);
  const link = boardLinkFrom(hash);
  const draftLink = draftLinkFrom(hash);
  if (link) return <BoardScreen key={link.id} link={link} roster={roster} store={store} steps={steps} />;
  if (draftLink) return <DraftScreen key={draftLink.id} link={draftLink} roster={roster} store={drafts} steps={steps} />;
  return <Home roster={roster} store={store} drafts={drafts} steps={steps} />;
};
