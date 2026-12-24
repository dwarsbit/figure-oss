import type { Diagram } from "./diagram";

/** The order of the open diagrams, and the one on screen. */
export interface Window {
  order: string[];
  open: string | null;
}

/** Where the browser keeps the open diagrams. */
export interface Storage {
  load(): Promise<{ diagrams: Diagram[]; window: Window }>;
  keep(diagram: Diagram): Promise<void>;
  forget(id: string): Promise<void>;
  keepWindow(window: Window): Promise<void>;
}

const DIAGRAMS = "diagrams";
const WINDOW = "window";

const done = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB failed"));
  });

/**
 * IndexedDB rather than local storage: a diagram with pictures in it is larger than local storage
 * takes, and only IndexedDB remembers a file on the computer.
 */
export function browserStorage(name = "figure"): Storage {
  let opened: Promise<IDBDatabase> | null = null;
  const database = () =>
    (opened ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(DIAGRAMS, { keyPath: "id" });
        request.result.createObjectStore(WINDOW);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("No IndexedDB"));
    }));
  /** Resolves when it is on the disk, not when it is asked for. */
  const write = async (store: string, change: (store: IDBObjectStore) => void) => {
    const transaction = (await database()).transaction(store, "readwrite");
    change(transaction.objectStore(store));
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error("Not kept"));
    });
  };
  return {
    load: async () => {
      const transaction = (await database()).transaction([DIAGRAMS, WINDOW]);
      const [diagrams, window] = await Promise.all([
        done(transaction.objectStore(DIAGRAMS).getAll() as IDBRequest<Diagram[]>),
        done(
          transaction.objectStore(WINDOW).get(WINDOW) as IDBRequest<Window | undefined>,
        ),
      ]);
      return { diagrams, window: window ?? { order: [], open: null } };
    },
    keep: (diagram) => write(DIAGRAMS, (store) => store.put(diagram)),
    forget: (id) => write(DIAGRAMS, (store) => store.delete(id)),
    keepWindow: (window) => write(WINDOW, (store) => store.put(window, WINDOW)),
  };
}
