import { diagramSize, toPdf, type EditorSession } from "@scholarkit/diagrams";
import { t } from "@scholarkit/i18n";
import {
  ProjectFilesServer,
  type OpenedWork,
  type SaveAnswer,
  type Work,
} from "@scholarkit/project-files";
import { findIn, newDiagram, type Diagram, type ProjectPlace } from "./diagram";
import { add, change, currentShelf, diagramWith, reload, show } from "./shelf";
import { toast } from "./toast";

/** Projects are on the Scholarkit server. Only someone who signs in uses it. */
export const server = new ProjectFilesServer();

const LATEX: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};
const escapeLatex = (text: string) =>
  text.replace(/[\\{}$&%#_^~]/g, (char) => LATEX[char] ?? `\\${char}`);

/** The text column of an article on A4 or Letter, in CSS pixels (345 pt). */
const COLUMN = 460;

/** The same figure Polemic writes for a diagram: as wide as the text when it is wider. */
export function figureOf(name: string, stem: string, width: number): string {
  return [
    "\\begin{figure}[htbp]",
    "  \\centering",
    `  \\includegraphics${width > COLUMN ? "[width=\\linewidth]" : ""}{${stem}}`,
    `  \\caption{${escapeLatex(name)}}`,
    `  \\label{fig:${stem.slice(stem.lastIndexOf("/") + 1)}}`,
    "\\end{figure}",
  ].join("\n");
}

/** A diagram as `SaveWork` takes it, and what to do once it is in the project. */
export function workOf({ id, name }: Diagram, session: EditorSession) {
  let width = 0;
  let written: string | null = null;
  const work: Work = {
    kind: "diagram",
    appName: "Figure",
    name: name.trim() || t("Untitled"),
    files: async (app) => {
      const making = session.file();
      // What was being typed is in the diagram now too.
      written = diagramWith(id)?.source ?? null;
      const drawing = session.drawing();
      const svg = await making;
      width = diagramSize(svg)?.width ?? 0;
      const picture = {
        ending: ".figure.svg",
        bytes: new TextEncoder().encode(svg),
        type: "image/svg+xml",
      };
      if (app !== "polemic") return [picture];
      // LaTeX shows the PDF beside it.
      const pdf = { bytes: await toPdf(drawing), type: "application/pdf" };
      return [picture, { ending: ".pdf", ...pdf }];
    },
    figure: (stem) => ({
      code: figureOf(work.name, stem, width),
      preamble: "\\usepackage{graphicx}",
    }),
  };
  const saved = ({ project, path, version, name: named }: SaveAnswer, over: boolean) =>
    change(id, {
      ...(over ? {} : { name: named }),
      place: { kind: "project", project, path, version },
      // Someone who kept drawing meanwhile has more than the project.
      saved: diagramWith(id)?.source === written,
    });
  return { work, saved };
}

const isAt = ({ project, path }: OpenedWork, { place }: Diagram) =>
  place?.kind === "project" && place.project.id === project.id && place.path === path;

/** Shows a diagram from a project, in its own tab. */
export function openWork(work: OpenedWork) {
  const found = findIn(work.text);
  if (found === "newer")
    return toast({
      text: t(
        "“{name}” was saved with a newer version of Figure. Reload the page to open it.",
        { name: work.name },
      ),
    });
  if (found !== "diagram")
    return toast({
      text: t("“{name}” is only a picture now, without the drawing in it.", {
        name: work.name,
      }),
    });
  const { project, path, version } = work;
  const old = currentShelf().diagrams.find((diagram) => isAt(work, diagram));
  if (old) {
    show(old.id);
    if (!old.saved)
      return toast({
        text: t("This was open already, with changes that aren’t saved yet."),
      });
    if ((old.place as ProjectPlace).version === version) return;
  }
  const opened = {
    source: work.text,
    empty: false,
    place: work.writable ? { kind: "project" as const, project, path, version } : null,
    saved: work.writable,
  };
  if (old) reload(old.id, opened);
  else add({ ...newDiagram(work.name), ...opened });
  if (!work.writable)
    toast({
      text: t("You can read this project. Save your changes to one of your own."),
    });
}
