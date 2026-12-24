// @vitest-environment happy-dom
import { EMPTY, type EditorSession } from "@scholarkit/diagrams";
import type { OpenedWork, SaveAnswer } from "@scholarkit/project-files";
import { beforeEach, describe, expect, it } from "vitest";
import { newDiagram, type Diagram } from "./diagram";
import { figureOf, openWork, workOf } from "./projects";
import { add, change, close, currentShelf, diagramWith } from "./shelf";

const JSON_OF = '{"version":1,"items":[]}';
const PICTURE = `<svg width="500" height="200" data-figure='${JSON_OF}'/>`;
const session = (file = async () => PICTURE): EditorSession => ({
  drawing: () => EMPTY,
  file,
  focus: () => {},
  select: () => {},
  addPictures: async () => {},
});
const project = { id: "p", name: "Essay", app: "polemic" as const };
const answer: SaveAnswer = {
  project,
  path: "figures/study.figure.svg",
  name: "Study",
  version: "1".repeat(64),
};
const opened: OpenedWork = { ...answer, text: PICTURE, writable: true };
const drawn = (): Diagram => {
  const diagram = { ...newDiagram("50% & up"), source: JSON_OF, empty: false };
  add(diagram);
  return diagram;
};

beforeEach(() => {
  for (const { id } of currentShelf().diagrams) close(id);
});

describe("saving to a project", () => {
  it("sends the picture, and to Polemic a PDF with it", async () => {
    const { work } = workOf(drawn(), session());
    const endings = async (app: "cursive" | "polemic" | "binder") =>
      (await work.files(app)).map(({ ending }) => ending);
    expect(await endings("cursive")).toEqual([".figure.svg"]);
    expect(await endings("binder")).toEqual([".figure.svg"]);
    expect(await endings("polemic")).toEqual([".figure.svg", ".pdf"]);
    // Wider than the text of a paper.
    expect(work.figure("figures/up").code).toContain(
      "\\includegraphics[width=\\linewidth]{figures/up}",
    );
  });

  it("keeps the place, and knows about changes made meanwhile", async () => {
    const diagram = drawn();
    const { work, saved } = workOf(diagram, session());
    await work.files("cursive");
    saved(answer, false);
    expect(diagramWith(diagram.id)).toMatchObject({
      name: "Study",
      saved: true,
      place: { kind: "project", project, path: answer.path, version: answer.version },
    });
    const again = workOf(diagramWith(diagram.id)!, session());
    await again.work.files("cursive");
    change(diagram.id, { source: `${JSON_OF} `, saved: false });
    again.saved({ ...answer, version: "2".repeat(64) }, true);
    expect(diagramWith(diagram.id)!.saved).toBe(false);
  });

  it("writes a figure LaTeX takes as it is", () => {
    const code = figureOf("50% & up_1", "figures/up", 200);
    expect(code).toContain("\\includegraphics{figures/up}");
    expect(code).toContain("\\caption{50\\% \\& up\\_1}");
    expect(code).toContain("\\label{fig:up}");
  });
});

describe("opening from a project", () => {
  it("opens once, and takes over a newer version", () => {
    openWork(opened);
    openWork(opened);
    expect(currentShelf().diagrams).toHaveLength(1);
    const { id } = currentShelf().diagrams[0]!;
    const newer = PICTURE.replace("500", "600");
    openWork({ ...opened, text: newer, version: "2".repeat(64) });
    expect(currentShelf().diagrams).toHaveLength(1);
    expect(diagramWith(id)!.source).toBe(newer);
    expect(currentShelf().editions[id]).toBe(1);
  });

  it("keeps changes that aren't saved yet", () => {
    openWork(opened);
    const { id } = currentShelf().diagrams[0]!;
    change(id, { source: JSON_OF, saved: false });
    openWork({ ...opened, version: "2".repeat(64) });
    expect(diagramWith(id)!.source).toBe(JSON_OF);
  });

  it("asks for another place when the project can only be read", () => {
    openWork({ ...opened, writable: false });
    expect(currentShelf().diagrams[0]).toMatchObject({ place: null, saved: false });
  });

  it("leaves a picture without a drawing alone", () => {
    openWork({ ...opened, text: "<svg/>" });
    expect(currentShelf().diagrams).toHaveLength(0);
  });
});
