// @vitest-environment happy-dom
import { EMPTY, openDrawing, toJson } from "@scholarkit/diagrams";
import { beforeEach, describe, expect, it, vi } from "vitest";

const BOX = `<mxCell id="a" value="One" style="shape=cloud;" vertex="1" parent="1"><mxGeometry width="90" height="50" as="geometry"/></mxCell>`;
const page = (name: string, cells = BOX) =>
  `<diagram name="${name}"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel></diagram>`;
const drawio = (...pages: string[]) => `<mxfile>${pages.join("")}</mxfile>`;

let lib: {
  open: (name: string, content: string) => Promise<void>;
  shelf: typeof import("./shelf");
  toast: ReturnType<typeof vi.fn>;
  ask: ReturnType<typeof vi.fn>;
};
beforeEach(async () => {
  vi.resetModules();
  const [toast, ask] = [vi.fn(), vi.fn()];
  vi.doMock("./toast", () => ({ toast }));
  vi.doMock("./ask-pages", () => ({ askPages: ask }));
  const { openDropped } = await import("./open-file");
  const shelf = await import("./shelf");
  const open = (name: string, content: string) => {
    const file = new File([content], name);
    const item = { kind: "file", getAsFile: () => file };
    return openDropped({ items: [item] } as unknown as DataTransfer);
  };
  lib = { open, shelf, toast, ask };
});
const opened = () => lib.shelf.currentShelf().diagrams;

describe("opening a file", () => {
  it("of our own ties the diagram to it", async () => {
    await lib.open("A.figure.svg", `<svg data-figure='${toJson(EMPTY)}'/>`);
    expect(opened()).toMatchObject([
      { name: "A", saved: true, place: { kind: "computer", file: "A.figure.svg" } },
    ]);
    expect(opened()[0]).not.toHaveProperty("differences");
  });

  it("of draw.io makes a new diagram, and says what is different", async () => {
    await lib.open("Study design.drawio", drawio(page("Page-1")));
    const [diagram] = opened();
    expect(diagram).toMatchObject({
      name: "Study design",
      place: null,
      saved: false,
      empty: false,
      differences: [{ what: "shape", count: 1 }],
    });
    expect(openDrawing(diagram!.source!)?.items).toHaveLength(1);
    expect(lib.ask).not.toHaveBeenCalled();
  });

  it("with several pages asks which ones", async () => {
    lib.ask.mockImplementation((_, pages: unknown[]) =>
      Promise.resolve(pages.slice(1)),
    );
    await lib.open(
      "Thesis.drawio",
      drawio(page("Model"), page("Empty", ""), page("Timeline"), page("Page-4")),
    );
    expect(lib.ask.mock.lastCall).toMatchObject([
      "Thesis.drawio",
      [{ name: "Model" }, { name: "Timeline" }, { name: "Page-4" }],
    ]);
    expect(opened().map(({ name }) => name)).toEqual(["Timeline", "Thesis, page 4"]);
  });

  it("says when pages can't be read", async () => {
    const bad = `<diagram name="Bad">%%%</diagram>`;
    await lib.open("Bad.drawio", drawio(bad));
    expect(opened()).toEqual([]);
    expect(lib.toast.mock.lastCall![0].text).toMatch(/save it again/);
    await lib.open("Half.drawio", drawio(page("Good"), bad));
    expect(opened().map(({ name }) => name)).toEqual(["Good"]);
    expect(lib.toast.mock.lastCall![0].text).toBe(
      "1 page of “Half.drawio” couldn’t be read.",
    );
  });

  it("without a diagram in it says so", async () => {
    await lib.open("cat.svg", "<svg/>");
    expect(lib.toast.mock.lastCall![0].text).toMatch(/only a picture/);
    await lib.open("words.txt", "About mxfile");
    expect(lib.toast.mock.lastCall![0].text).toMatch(/isn’t a diagram/);
    expect(opened()).toEqual([]);
  });
});
