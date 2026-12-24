import { t } from "@scholarkit/i18n";
import { FolderOpen, Laptop } from "lucide-react";
import { newDiagram } from "@/lib/diagram";
import { openFiles } from "@/lib/open-file";
import { add } from "@/lib/shelf";
import { DiagramIcon } from "./Logo";
import { InProjects } from "./Projects";

/** The page to start something new, and the first thing a new reader sees. */
export function StartView({
  first,
  signedIn,
  onOpenFromProject,
}: {
  first: boolean;
  signedIn: boolean;
  onOpenFromProject: () => void;
}) {
  return (
    <main className="start">
      <div>
        <h1>
          {first ? t("Diagrams for your paper, slides and notes") : t("New diagram")}
        </h1>
        {first && (
          <p className="start-lead">
            {t(
              "Draw a study design, a model or a flow chart. Save it as one file: a picture everywhere, and a drawing you can change when you open it here.",
            )}
          </p>
        )}
        <div className="start-ways">
          <button type="button" onClick={() => add(newDiagram(t("Diagram")))}>
            <DiagramIcon />
            <span>
              <b>{t("Empty diagram")}</b>
              <small>{t("Start with a blank sheet")}</small>
            </span>
          </button>
          <button type="button" onClick={() => void openFiles()}>
            <Laptop aria-hidden />
            <span>
              <b>{t("Open from your computer")}</b>
              <small>{t("A .figure.svg file")}</small>
            </span>
          </button>
          {signedIn && (
            <button type="button" onClick={onOpenFromProject}>
              <FolderOpen aria-hidden />
              <span>
                <b>{t("Open from a project")}</b>
                <small>{t("Saving puts it back where it was")}</small>
              </span>
            </button>
          )}
        </div>
        {signedIn && <InProjects />}
      </div>
    </main>
  );
}
