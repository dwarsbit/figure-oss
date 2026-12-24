import { drawingWith, isPictureFile, toJson } from "@scholarkit/diagrams";
import type { DrawioFile, Page } from "@scholarkit/diagrams/drawio";
import { t, tn } from "@scholarkit/i18n";
import { askPages } from "./ask-pages";
import { droppedFiles, pickFiles, type Picked } from "./computer";
import { FILE_TYPES, findIn, maybeDrawio, nameOf, newDiagram } from "./diagram";
import { add, currentShelf, show } from "./shelf";
import { toast } from "./toast";

/** Far more than any diagram, also with photos in it. */
const MOST_BYTES = 30_000_000;

/** Most people never open a .drawio file: the reader comes when it is needed. */
const reader = () => import("@scholarkit/diagrams/drawio");

/** Asks for files and opens each in a tab. */
export async function openFiles() {
  await openAll(await pickFiles(FILE_TYPES, t("Diagram")));
}

/** Opens the diagrams in a drop, each in a tab. The other pictures are for the one on screen. */
export async function openDropped(
  transfer: DataTransfer,
  onSheet?: (pictures: File[]) => Promise<void>,
) {
  await openAll(await droppedFiles(transfer), onSheet);
}

async function openAll(files: Picked[], onSheet = startWith) {
  const pictures: File[] = [];
  for (const picked of files) if (await open(picked)) pictures.push(picked.file);
  if (pictures.length) await onSheet(pictures);
}

/** Starts a new diagram with each picture. */
async function startWith(pictures: File[]) {
  for (const file of pictures)
    try {
      const drawing = await drawingWith(file);
      add({ ...newDiagram(nameOf(file.name)), source: toJson(drawing), empty: false });
    } catch {
      toast({
        text: t("“{name}” couldn’t be read. Save it as PNG or JPEG and try again.", {
          name: file.name,
        }),
      });
    }
}

/** The tab a file is already open in. */
async function tabOf(handle: FileSystemFileHandle): Promise<string | null> {
  for (const { id, place } of currentShelf().diagrams)
    if (
      place?.kind === "computer" &&
      place.handle &&
      (await place.handle.isSameEntry(handle))
    )
      return id;
  return null;
}

/** Opens a diagram. True for a picture without one. */
async function open({ file, handle }: Picked): Promise<boolean> {
  const { name } = file;
  const say = (text: string) => {
    toast({ text });
    return false;
  };
  const already = handle && (await tabOf(handle));
  if (already) {
    show(already);
    return false;
  }
  // A photo has no diagram in it, however large it is.
  if (isPictureFile(file) && !/svg|png/.test(file.type)) return true;
  if (file.size > MOST_BYTES) return say(t("“{name}” is too large to open.", { name }));
  let source: string;
  let drawio: DrawioFile | null = null;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    source = new TextDecoder().decode(bytes);
    if (findIn(source) !== "diagram" && maybeDrawio(source))
      drawio = (await reader()).readDrawio(bytes);
  } catch {
    return say(t("“{name}” couldn’t be read. Try again.", { name }));
  }
  if (drawio) {
    await openPages(name, drawio);
    return false;
  }
  const found = findIn(source);
  if (found === "newer")
    return say(
      t(
        "“{name}” was saved with a newer version of Figure. Reload the page to open it.",
        { name },
      ),
    );
  if (found === "picture") return true;
  if (found === "other")
    return say(
      t("“{name}” isn’t a diagram or a picture. Pick a .figure.svg or .drawio file.", {
        name,
      }),
    );
  add({
    ...newDiagram(nameOf(name)),
    source,
    empty: false,
    place: {
      kind: "computer",
      file: name,
      ...(handle ? { handle, seen: file.lastModified } : {}),
    },
    saved: true,
  });
  return false;
}

/**
 * Opens the pages of a .drawio file, each in a tab. The diagrams are new ones: saving one never
 * changes the file it came from.
 */
async function openPages(file: string, { pages, damaged }: DrawioFile) {
  if (!pages.length)
    return toast({
      text: t(
        "“{name}” couldn’t be read. Open it in the program it came from, save it again and try once more.",
        { name: file },
      ),
    });
  const drawn = pages.filter(({ drawing }) => drawing.items.length > 0);
  const offered = drawn.length ? drawn : pages.slice(0, 1);
  const chosen = offered.length > 1 ? await askPages(file, offered) : offered;
  const alone = pages.length + damaged === 1;
  const { withPictures } = await reader();
  for (const page of chosen) {
    const { drawing, differences } = await withPictures(page);
    add({
      ...newDiagram(alone ? nameOf(file) : nameOfPage(file, page, pages.indexOf(page))),
      source: toJson(drawing),
      empty: drawing.items.length === 0,
      ...(differences.length ? { differences } : {}),
    });
  }
  if (damaged && chosen.length)
    toast({
      text: tn(
        damaged,
        "{count} page of “{name}” couldn’t be read.",
        "{count} pages of “{name}” couldn’t be read.",
        { name: file },
      ),
    });
}

/** The page's own name, unless it only has the one every new page gets. */
const nameOfPage = (file: string, { name }: Page, index: number): string =>
  name && !/^Page-\d+$/.test(name)
    ? name
    : t("{file}, page {number}", { file: nameOf(file), number: index + 1 });
