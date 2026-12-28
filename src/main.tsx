import React from "react";
import ReactDOM from "react-dom/client";
import { startFeatures } from "@scholarkit/features";
import { startLanguage, t } from "@scholarkit/i18n";
import { ContextMenuHost, TooltipHost } from "@scholarkit/menu";
import { guardStartUp } from "@scholarkit/updates/web/start-up";
import { catalogs } from "./lib/languages";
import { toast } from "./lib/toast";
import "./index.css";
// Light, Dark or the system's, before the first paint.
import "./lib/theme";

// After a deploy, an open page can ask for a code file that only the other version has. Reload
// once to get the version now served, and say so if the app still can't start.
const startUp = guardStartUp({ app: "Figure" });

void start().catch(startUp.failed);

/**
 * The language and the features come first: the modules translate their text and look at the
 * features as they load.
 */
async function start() {
  await Promise.all([
    startLanguage({ loaders: catalogs, dev: import.meta.env.DEV }),
    startFeatures({ dev: import.meta.env.DEV }),
  ]);
  const [{ App }, { startKeeping }, { NewVersionCard }, { watchNewVersion }] =
    await Promise.all([
      import("./App"),
      import("./lib/shelf"),
      import("@scholarkit/updates/web/NewVersionCard"),
      import("@scholarkit/updates/web/new-version"),
    ]);
  // The diagrams of last time are there at the first paint.
  await startKeeping(() =>
    toast({
      text: t(
        "This browser couldn’t keep your diagrams. Save them to your computer before you leave.",
      ),
    }),
  );
  const newVersion = import.meta.env.PROD
    ? watchNewVersion(import.meta.env.BASE_URL)
    : null;
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
      <ContextMenuHost />
      <TooltipHost />
      {newVersion && <NewVersionCard watcher={newVersion} />}
    </React.StrictMode>,
  );
}
