import { t } from "@scholarkit/i18n";
import { toPdf, toPng, toSvg, type EditorSession } from "@scholarkit/diagrams";
import {
  canWriteFiles,
  changedOutside,
  download,
  mayWrite,
  pickPlace,
  writeTo,
} from "./computer";
import { diagramWith, change } from "./shelf";
import { fileName, nameOf, type ComputerPlace, type Diagram } from "./diagram";
import { toast } from "./toast";

const SVG = "image/svg+xml";

/**
 * Saves a diagram as a file: where it was opened or saved before, or where the person says.
 * `replace` asks before someone else's change to the file is lost.
 */
export async function saveToComputer(
  id: string,
  session: EditorSession,
  replace: (place: ComputerPlace) => Promise<boolean>,
  { anew = false } = {},
): Promise<void> {
  const diagram = diagramWith(id);
  if (!diagram || diagram.empty) return;
  const suggested = `${fileName(diagram.name)}.figure.svg`;
  try {
    let place = !anew && diagram.place?.kind === "computer" ? diagram.place : null;
    if (!canWriteFiles()) {
      // Every save is a new download, so it goes by the name the diagram has now.
      const { content, written } = await fileOf(id, session);
      download(suggested, content, SVG);
      return saved(id, written, { kind: "computer", file: suggested });
    }
    if (place?.handle) {
      if (!(await mayWrite(place.handle))) return;
      if ((await changedOutside(place)) && !(await replace(place))) return;
    } else {
      const handle = await pickPlace(suggested, t("Diagram"));
      if (!handle) return;
      place = { kind: "computer", file: handle.name, handle };
      change(id, { name: nameOf(handle.name) });
    }
    if (!place.handle) return;
    const { content, written } = await fileOf(id, session);
    const seen = await writeTo(place.handle, content);
    saved(id, written, { ...place, seen });
  } catch {
    toast({ text: t("The diagram couldn’t be saved there. Try another place.") });
  }
}

/** The file as the diagram is now, and the drawing that is in it. */
async function fileOf(id: string, session: EditorSession) {
  const making = session.file();
  // What was being typed is in the diagram now too.
  const written = diagramWith(id)?.source;
  return { content: await making, written };
}

function saved(id: string, written: string | null | undefined, place: ComputerPlace) {
  change(id, {
    place,
    // Someone who kept drawing meanwhile has more than the file.
    saved: diagramWith(id)?.source === written,
  });
  toast({ text: t("Saved “{file}”", { file: place.file }) });
}

export type PictureKind = "png" | "svg" | "pdf";

/** Downloads the picture alone, which doesn't open here again. */
export async function downloadPicture(
  { name }: Diagram,
  session: EditorSession,
  kind: PictureKind,
): Promise<void> {
  const file = `${fileName(name)}.${kind}`;
  try {
    const drawing = session.drawing();
    if (kind === "svg") download(file, await toSvg(drawing, { source: false }), SVG);
    else if (kind === "png") download(file, await toPng(drawing), "image/png");
    else download(file, new Uint8Array(await toPdf(drawing)), "application/pdf");
  } catch {
    toast({
      text: t("The {kind} couldn’t be made. Try again.", { kind: kind.toUpperCase() }),
    });
  }
}
