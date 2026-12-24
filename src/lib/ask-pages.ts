import type { Page } from "@scholarkit/diagrams/drawio";
import { useSyncExternalStore } from "react";

/** Which pages of a file to open: the app shows the question, and answers it. */
export interface PagesQuestion {
  file: string;
  pages: readonly Page[];
  answer: (chosen: readonly Page[]) => void;
}

let current: PagesQuestion | null = null;
const listeners = new Set<() => void>();
const set = (next: PagesQuestion | null) => {
  current = next;
  for (const listener of listeners) listener();
};

/** Asks which pages to open; none when the person changes their mind. */
export const askPages = (
  file: string,
  pages: readonly Page[],
): Promise<readonly Page[]> => {
  // Files can be dropped while it is asked: the last one counts.
  current?.answer([]);
  return new Promise((resolve) =>
    set({
      file,
      pages,
      answer: (chosen) => {
        set(null);
        resolve(chosen);
      },
    }),
  );
};

export const usePagesQuestion = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
