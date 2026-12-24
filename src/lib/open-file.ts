import { t } from "@scholarkit/i18n";
import { droppedFiles, pickFiles, type Picked } from "./computer";
import { FILE_ENDINGS, findIn, nameOf, newDiagram } from "./diagram";
import { add, currentShelf, show } from "./shelf";
import { toast } from "./toast";

/** Far more than any diagram, also with photos in it. */
const MOST_BYTES = 30_000_000;

/** Asks for files and opens each in a tab. */
export async function openFiles() {
  await openAll(await pickFiles(FILE_ENDINGS, t("Diagram")));
}

export async function openDropped(transfer: DataTransfer) {
  await openAll(await droppedFiles(transfer));
}

async function openAll(files: Picked[]) {
  for (const picked of files) await open(picked);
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

async function open({ file, handle }: Picked) {
  const { name } = file;
  const already = handle && (await tabOf(handle));
  if (already) return show(already);
  if (file.size > MOST_BYTES)
    return toast({ text: t("“{name}” is too large to open.", { name }) });
  let source: string;
  try {
    source = await file.text();
  } catch {
    return toast({ text: t("“{name}” couldn’t be read. Try again.", { name }) });
  }
  const found = findIn(source);
  if (found === "newer")
    return toast({
      text: t(
        "“{name}” was saved with a newer version of Figure. Reload the page to open it.",
        { name },
      ),
    });
  if (found === "picture")
    return toast({
      text: t(
        "“{name}” is only a picture, without the drawing in it. Pick the .figure.svg file.",
        { name },
      ),
    });
  if (found === "other")
    return toast({
      text: t("“{name}” isn’t a diagram. Pick a .figure.svg file.", {
        name,
      }),
    });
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
}
