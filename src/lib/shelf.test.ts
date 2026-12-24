// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { newDiagram, type Diagram } from "./diagram";
import type { Storage, Window } from "./storage";

function memory(diagrams: Diagram[] = [], window: Window = { order: [], open: null }) {
  const kept = new Map(diagrams.map((diagram) => [diagram.id, diagram]));
  const state = { window };
  const storage: Storage = {
    load: async () => ({ diagrams: [...kept.values()], window: state.window }),
    keep: async (diagram) => void kept.set(diagram.id, diagram),
    forget: async (id) => void kept.delete(id),
    keepWindow: async (next) => void (state.window = next),
  };
  return { kept, state, storage };
}

let shelf: typeof import("./shelf");
beforeEach(async () => {
  vi.resetModules();
  shelf = await import("./shelf");
});

describe("the open diagrams", () => {
  it("come back in their order, with the same one on screen", async () => {
    const [a, b, c] = ["a", "b", "c"].map(newDiagram);
    const { storage } = memory([a, b, c], { order: [c.id, a.id, b.id], open: a.id });
    await shelf.startKeeping(() => {}, storage);
    expect(shelf.currentShelf().diagrams.map(({ name }) => name)).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(shelf.currentShelf().open).toBe(a.id);
  });

  it("are kept with every change", async () => {
    const { kept, state, storage } = memory();
    await shelf.startKeeping(() => {}, storage);
    const [a, b] = ["a", "b"].map(newDiagram);
    shelf.add(a);
    shelf.add(b);
    shelf.change(a.id, { source: "{}", empty: false });
    expect(kept.get(a.id)).toMatchObject({ source: "{}", empty: false });
    expect(state.window).toEqual({ order: [a.id, b.id], open: b.id });
    const back = shelf.close(b.id);
    expect(kept.has(b.id)).toBe(false);
    expect(shelf.currentShelf().open).toBe(a.id);
    back();
    expect(kept.has(b.id)).toBe(true);
    expect(state.window).toEqual({ order: [a.id, b.id], open: b.id });
  });

  it("work without storage, and say so", async () => {
    const failed = vi.fn();
    const { storage } = memory();
    await shelf.startKeeping(failed, {
      ...storage,
      load: () => Promise.reject(new Error("off")),
    });
    expect(failed).toHaveBeenCalledOnce();
    shelf.add(newDiagram("a"));
    expect(shelf.currentShelf().diagrams).toHaveLength(1);
  });

  it("say so when the browser is full", async () => {
    const failed = vi.fn();
    const { storage } = memory();
    await shelf.startKeeping(failed, {
      ...storage,
      keep: () => Promise.reject(new DOMException("", "QuotaExceededError")),
    });
    shelf.add(newDiagram("a"));
    await vi.waitFor(() => expect(failed).toHaveBeenCalled());
  });
});
