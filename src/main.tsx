import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { roster } from "./game/roster";
import { browserBoards, browserDrafts } from "./store/boards";
import { App } from "./ui/App";
import { browserSteps } from "./ui/history";
import "./ui/theme.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App roster={roster} store={browserBoards()} drafts={browserDrafts()} steps={browserSteps()} />
  </StrictMode>,
);
