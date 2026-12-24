import { NewerFormat, openDrawing } from "@scholarkit/diagrams";
import type { Difference } from "@scholarkit/diagrams/drawio";
import type { Place as InProject } from "@scholarkit/project-files";

/** A file on the computer. */
export interface ComputerPlace {
  kind: "computer";
  /** The file's name. */
  file: string;
  /** The file itself, where the browser lets us write to it. Without it, saving is a download. */
  handle?: FileSystemFileHandle;
  /** When the file last changed, as far as we know: a later time is someone else's change. */
  seen?: number;
}

/** A file in a project of Cursive, Polemic or Binder. */
export interface ProjectPlace extends InProject {
  kind: "project";
}

/** Where a diagram is saved, next to the copy this browser keeps. */
export type Place = ComputerPlace | ProjectPlace;

/** An open diagram. */
export interface Diagram {
  id: string;
  name: string;
  /** The drawing as JSON, or the picture (SVG) it was opened from. Null when it is new. */
  source: string | null;
  /** Nothing is drawn yet. */
  empty: boolean;
  place: Place | null;
  /** The place has everything that is drawn. */
  saved: boolean;
  /** What looks different than in the .drawio file it came from, until the reader closes the list. */
  differences?: readonly Difference[];
}

export const newDiagram = (name: string): Diagram => ({
  id: crypto.randomUUID(),
  name,
  source: null,
  empty: true,
  place: null,
  saved: false,
});

/** What the browser's window offers, by kind. Any name may hold a diagram: we look inside. */
export const FILE_TYPES: Record<string, string[]> = {
  "image/svg+xml": [".svg"],
  "application/xml": [".drawio", ".dio", ".xml"],
  // draw.io saves pictures with the diagram inside. Any other picture starts a new diagram.
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};

/** "Study design" for `Study design.figure.svg` and `Study design.drawio`. */
export const nameOf = (file: string): string =>
  file.replace(
    /(?:\.(?:figure|drawio|dio))?(?:\.(?:svg|png|jpe?g|webp|gif|xml))?$/i,
    "",
  );

/** A name as a file name every system takes. */
export const fileName = (name: string): string =>
  name
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "") || "diagram";

export type Found = "diagram" | "newer" | "picture" | "other";

/**
 * What a file holds: a diagram, one from a later version than this page knows, a picture nobody can
 * take apart, or something else.
 */
export function findIn(text: string): Found {
  try {
    if (openDrawing(text)) return "diagram";
  } catch (error) {
    if (error instanceof NewerFormat) return "newer";
    throw error;
  }
  return /^\ufffdPNG|<svg\b/i.test(text.slice(0, 4096)) ? "picture" : "other";
}

/** Whether it is worth loading the reader of .drawio files for a file, which may be a picture. */
export const maybeDrawio = (text: string): boolean => /mxfile|mxGraphModel/.test(text);
