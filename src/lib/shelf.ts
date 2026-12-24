import { useSyncExternalStore } from "react";
import type { Diagram } from "./diagram";
import { browserStorage, type Storage } from "./storage";

/** The open diagrams, kept in this browser: closing the page and coming back shows them again. */
export interface Shelf {
  diagrams: readonly Diagram[];
  /** The one on screen; null is the page to start something new. */
  open: string | null;
  /**
   * How often each diagram was changed from outside its editor, such as in another window. The
   * editor opens it again when this counts up.
   */
  editions: Readonly<Record<string, number>>;
}

const CHANNEL = "figure";
const PAUSE = 1000;

let shelf: Shelf = { diagrams: [], open: null, editions: {} };
let storage: Storage | null = null;
let onFailed: () => void = () => {};
let channel: BroadcastChannel | null = null;
const listeners = new Set<() => void>();

const tell = () => {
  for (const listener of listeners) listener();
};
const orderOf = (diagrams: readonly Diagram[]) => diagrams.map(({ id }) => id);

function keep(work: (storage: Storage) => Promise<void>) {
  if (!storage) return;
  work(storage).then(
    () => channel?.postMessage("changed"),
    () => onFailed(),
  );
}

function set(diagrams: readonly Diagram[], open: string | null) {
  const moved =
    open !== shelf.open || orderOf(diagrams).join() !== orderOf(shelf.diagrams).join();
  shelf = { ...shelf, diagrams, open };
  if (moved) keep((own) => own.keepWindow({ order: orderOf(diagrams), open }));
  tell();
}

async function load(from: Storage) {
  const { diagrams, window } = await from.load();
  const place = (id: string) => {
    const at = window.order.indexOf(id);
    return at < 0 ? window.order.length : at;
  };
  const sorted = diagrams.sort((a, b) => place(a.id) - place(b.id));
  const before = new Map(shelf.diagrams.map((diagram) => [diagram.id, diagram]));
  const editions = { ...shelf.editions };
  for (const { id, source } of sorted) {
    const old = before.get(id);
    if (old && old.source !== source) editions[id] = (editions[id] ?? 0) + 1;
  }
  // Each window has its own diagram on screen, once it shows any.
  const shown = storage ? shelf.open : window.open;
  const open = sorted.some(({ id }) => id === shown) ? shown : null;
  shelf = { diagrams: sorted, open, editions };
  tell();
}

/**
 * Reads what this browser kept, and keeps every change from then on. `failed` is called when the
 * browser refuses to. Returns how to stop.
 */
export async function startKeeping(
  failed: () => void,
  own: Storage = browserStorage(),
): Promise<() => void> {
  onFailed = failed;
  try {
    await load(own);
    storage = own;
  } catch {
    // Storage is off in this browser: it works until the page closes.
    failed();
    return () => {};
  }
  channel =
    typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
  // Another window changed them. Take those over once it pauses, unless someone works in this one.
  let pause: number | undefined;
  channel?.addEventListener("message", () => {
    window.clearTimeout(pause);
    pause = window.setTimeout(() => {
      if (!document.hasFocus()) void load(own).catch(failed);
    }, PAUSE);
  });
  return () => {
    window.clearTimeout(pause);
    channel?.close();
    channel = null;
    storage = null;
  };
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useShelf = (): Shelf => useSyncExternalStore(subscribe, () => shelf);
export const currentShelf = (): Shelf => shelf;
export const diagramWith = (id: string): Diagram | undefined =>
  shelf.diagrams.find((diagram) => diagram.id === id);

export const show = (id: string | null) => set(shelf.diagrams, id);

/** Adds a diagram after the one on screen, and shows it. */
export function add(diagram: Diagram) {
  const at = shelf.diagrams.findIndex(({ id }) => id === shelf.open);
  const diagrams = [...shelf.diagrams];
  diagrams.splice(at < 0 ? diagrams.length : at + 1, 0, diagram);
  keep((own) => own.keep(diagram));
  set(diagrams, diagram.id);
}

/** Changes what we know of a diagram. The drawing itself comes from its editor. */
export function change(id: string, changes: Partial<Omit<Diagram, "id">>) {
  const before = diagramWith(id);
  if (!before) return;
  const after = { ...before, ...changes };
  keep((own) => own.keep(after));
  set(
    shelf.diagrams.map((diagram) => (diagram === before ? after : diagram)),
    shelf.open,
  );
}

/** Puts another drawing in a diagram, such as a newer one from its project: its editor opens again. */
export function reload(id: string, changes: Partial<Omit<Diagram, "id">>) {
  shelf = {
    ...shelf,
    editions: { ...shelf.editions, [id]: (shelf.editions[id] ?? 0) + 1 },
  };
  change(id, changes);
}

/** Closes a diagram, which is also where it was kept. Returns how to get it back. */
export function close(id: string): () => void {
  const at = shelf.diagrams.findIndex((diagram) => diagram.id === id);
  const closed = shelf.diagrams[at];
  if (!closed) return () => {};
  const wasOpen = shelf.open === id;
  const rest = shelf.diagrams.filter((diagram) => diagram !== closed);
  keep((own) => own.forget(id));
  set(rest, wasOpen ? (rest[Math.min(at, rest.length - 1)]?.id ?? null) : shelf.open);
  return () => {
    const diagrams = [...shelf.diagrams];
    diagrams.splice(Math.min(at, diagrams.length), 0, closed);
    keep((own) => own.keep(closed));
    set(diagrams, wasOpen ? id : shelf.open);
  };
}
