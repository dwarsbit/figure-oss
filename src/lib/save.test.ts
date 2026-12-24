// @vitest-environment happy-dom
import { EMPTY, type EditorSession } from "@scholarkit/diagrams";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as computer from "./computer";
import { newDiagram, type Diagram } from "./diagram";
import { saveToComputer } from "./save";
import { add, currentShelf, diagramWith } from "./shelf";

const PICTURE = "<svg data-figure='x'/>";
const session: EditorSession = {
  file: async () => PICTURE,
  drawing: () => EMPTY,
  focus: () => {},
  select: () => {},
  addPictures: async () => {},
};

/** A file on the computer, which another program can change. */
function onDisk(name: string, { allowed = true } = {}) {
  const disk = { text: "", time: 1 };
  const handle = {
    kind: "file",
    name,
    queryPermission: async () => "prompt",
    requestPermission: async () => (allowed ? "granted" : "denied"),
    getFile: async () => ({ lastModified: disk.time }),
    createWritable: async () => ({
      write: async (text: string) => void (disk.text = text),
      close: async () => void disk.time++,
      abort: async () => {},
    }),
  } as unknown as FileSystemFileHandle;
  return { disk, handle };
}
const drawn = (more: Partial<Diagram> = {}) => {
  const diagram = {
    ...newDiagram("Study: design"),
    source: '{"version":1,"items":[]}',
    empty: false,
    ...more,
  };
  add(diagram);
  return diagram.id;
};
const never = () => Promise.reject(new Error("asked"));

beforeEach(() => {
  window.showSaveFilePicker = vi.fn();
});
afterEach(() => {
  delete window.showSaveFilePicker;
  vi.restoreAllMocks();
});

describe("saving to the computer", () => {
  it("asks where once, and then writes to the same file", async () => {
    const { disk, handle } = onDisk("Design.figure.svg");
    const pick = vi.mocked(window.showSaveFilePicker!).mockResolvedValue(handle);
    const id = drawn();
    await saveToComputer(id, session, never);
    expect(pick.mock.calls[0][0].suggestedName).toBe("Study design.figure.svg");
    expect(disk.text).toBe(PICTURE);
    expect(diagramWith(id)).toMatchObject({ name: "Design", saved: true });
    await saveToComputer(id, session, never);
    expect(pick).toHaveBeenCalledOnce();
    expect(disk.time).toBe(3);
  });

  it("asks before it replaces what another program wrote", async () => {
    const { disk, handle } = onDisk("a.figure.svg");
    const id = drawn({
      place: { kind: "computer", file: "a.figure.svg", handle, seen: 1 },
    });
    disk.time = 7;
    await saveToComputer(id, session, async () => false);
    expect(disk.text).toBe("");
    expect(diagramWith(id)!.saved).toBe(false);
    await saveToComputer(id, session, async () => true);
    expect(disk.text).toBe(PICTURE);
    expect(diagramWith(id)).toMatchObject({ saved: true, place: { seen: 8 } });
  });

  it("changes nothing when the person says no", async () => {
    vi.mocked(window.showSaveFilePicker!).mockRejectedValue(
      new DOMException("", "AbortError"),
    );
    const id = drawn();
    await saveToComputer(id, session, never);
    expect(diagramWith(id)!.place).toBeNull();

    const { disk, handle } = onDisk("a.figure.svg", { allowed: false });
    const other = drawn({ place: { kind: "computer", file: "a", handle, seen: 1 } });
    await saveToComputer(other, session, never);
    expect(disk.text).toBe("");
  });

  it("downloads the file where the browser can't write to it", async () => {
    delete window.showSaveFilePicker;
    const download = vi.spyOn(computer, "download").mockImplementation(() => {});
    const id = drawn();
    await saveToComputer(id, session, never);
    expect(download).toHaveBeenCalledWith(
      "Study design.figure.svg",
      PICTURE,
      "image/svg+xml",
    );
    expect(currentShelf().diagrams.find((each) => each.id === id)!.saved).toBe(true);
  });
});
