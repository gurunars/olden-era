/** Moving between the app's addresses so that the browser's Back button undoes each step. */
export interface Steps {
  /** The address now open, after "#". */
  readonly current: () => string;
  /** Opens an address as a new step, remembering where it was opened from. */
  readonly open: (hash: string) => void;
  /** Leaves the current address for the one above it: a step back if that is where it was opened from, otherwise in its place. */
  readonly up: (to: string) => void;
  /** Puts another address in place of the current one, keeping where it was opened from. */
  readonly swap: (hash: string) => void;
  readonly subscribe: (changed: () => void) => () => void;
}

interface Opened {
  readonly from: string;
}

const isOpened = (state: unknown): state is Opened =>
  state !== null && typeof state === "object" && typeof (state as Opened).from === "string";

/** Whether going up to an address is a step back through history, or a replacement where the history holds something else. */
export const wayUp = (state: unknown, to: string): "back" | "replace" => (isOpened(state) && state.from === to ? "back" : "replace");

/** Steps over the window's own history; each address it opens records the one it came from. */
export const browserSteps = (): Steps => {
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((listener) => listener());
  return {
    current: () => location.hash,
    open: (hash) => {
      if (hash === location.hash) return;
      history.pushState({ from: location.hash } satisfies Opened, "", hash);
      changed();
    },
    up: (to) => {
      if (wayUp(history.state, to) === "back") return history.back();
      history.replaceState(null, "", to);
      changed();
    },
    swap: (hash) => {
      history.replaceState(history.state, "", hash);
      changed();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      addEventListener("popstate", listener);
      addEventListener("hashchange", listener);
      return () => {
        listeners.delete(listener);
        removeEventListener("popstate", listener);
        removeEventListener("hashchange", listener);
      };
    },
  };
};

/** The in-app address a plain click on a link goes to, or null when the browser should handle the click itself. */
export const inAppTarget = (event: MouseEvent): string | null => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = (event.target as Element | null)?.closest?.("a[href^='#']");
  return link && !link.hasAttribute("target") ? link.getAttribute("href") : null;
};
