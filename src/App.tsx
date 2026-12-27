import { UpgradeProvider } from "@scholarkit/account-menu";
import { accountPage, signInPage } from "@scholarkit/account-menu/addresses";
import type { EditorSession } from "@scholarkit/diagrams";
import { ConfirmDialog } from "@scholarkit/editor/components/ConfirmDialog";
import { messageOf } from "@scholarkit/editor/components/Dialog";
import { ServerError } from "@scholarkit/editor/lib/account";
import { t } from "@scholarkit/i18n";
import { OpenWork, useAccount } from "@scholarkit/project-files";
import { useCallback, useEffect, useRef, useState } from "react";
import { Editors } from "./components/Editors";
import { Header } from "./components/Header";
import { PagesDialog } from "./components/PagesDialog";
import { Saving } from "./components/Projects";
import { StartView } from "./components/StartView";
import { Tabs } from "./components/Tabs";
import { Toaster } from "./components/Toaster";
import { usePagesQuestion } from "./lib/ask-pages";
import type { ComputerPlace } from "./lib/diagram";
import { isSave } from "./lib/keys";
import { openDropped } from "./lib/open-file";
import { openWork, server } from "./lib/projects";
import { downloadPicture, saveToComputer } from "./lib/save";
import { currentShelf, diagramWith, useShelf } from "./lib/shelf";
import { toast } from "./lib/toast";

/** Someone else's change to a file is in the way of saving. */
interface Question {
  place: ComputerPlace;
  answer: (replace: boolean) => void;
}

/** Saving to a project, which can ask to sign in and for a project first. */
interface Going {
  id: string;
  /** As a new file, though it may be in a project already. */
  anew: boolean;
}

/** Someone who signed in to save comes back to go on with that. */
function goingOn(): Going | null {
  if (!new URLSearchParams(window.location.search).has("save")) return null;
  const { open } = currentShelf();
  const place = open && diagramWith(open)?.place;
  return open ? { id: open, anew: !place || place.kind !== "project" } : null;
}

/** Opens the diagram a project's page or item leads to: `?project=<id>&file=<path>`. */
async function openAddressed() {
  const url = new URL(window.location.href);
  const project = url.searchParams.get("project");
  const file = url.searchParams.get("file");
  if (project && file) {
    try {
      openWork(await server.openWork("diagram", project, file));
    } catch (error) {
      if (error instanceof ServerError && error.status === 401)
        return window.location.assign(signInPage(url.href));
      toast({ text: messageOf(error) });
    }
  }
  if (url.search) window.history.replaceState(null, "", url.pathname);
}

export function App() {
  const shelf = useShelf();
  const diagram = shelf.diagrams.find(({ id }) => id === shelf.open);
  const [sessions, setSessions] = useState<Record<string, EditorSession | null>>({});
  const [going, setGoing] = useState(goingOn);
  const [opening, setOpening] = useState(false);
  const { account, signOut } = useAccount(server);
  const pages = usePagesQuestion();
  const [question, setQuestion] = useState<Question | null>(null);
  const onSession = useCallback(
    (id: string, session: EditorSession | null) =>
      setSessions((all) => ({ ...all, [id]: session })),
    [],
  );

  const session = diagram && sessions[diagram.id];
  // The editor answers one question at a time.
  const busy = useRef(false);
  const work = async (job: (own: EditorSession) => Promise<void>) => {
    if (busy.current || !session || !diagram || diagram.empty) return;
    busy.current = true;
    try {
      await job(session);
    } finally {
      busy.current = false;
    }
  };
  const replace = (place: ComputerPlace) =>
    new Promise<boolean>((resolve) =>
      setQuestion({
        place,
        answer: (yes) => {
          setQuestion(null);
          resolve(yes);
        },
      }),
    );
  const toComputer = (anew: boolean) =>
    void work((own) => saveToComputer(diagram!.id, own, replace, { anew }));
  const toProject = (anew: boolean) => {
    if (session && diagram && !diagram.empty && !busy.current)
      setGoing((now) => now ?? { id: diagram.id, anew });
  };
  /** To where it is already, else to the computer. */
  const save = () =>
    diagram?.place?.kind === "project" ? toProject(false) : toComputer(false);
  const target = going && diagramWith(going.id);
  const editor = going && sessions[going.id];

  const addressed = useRef(false);
  useEffect(() => {
    if (addressed.current) return;
    addressed.current = true;
    void openAddressed();
  }, []);

  useEffect(() => {
    document.title = diagram?.name ? `${diagram.name} | Figure` : "Figure";
  }, [diagram?.name]);

  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isSave(event)) return;
      event.preventDefault();
      if (!document.querySelector("dialog[open]")) latest.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="app"
      // A diagram that is dropped opens in a tab, a picture goes on the sheet.
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        const at = { clientX: event.clientX, clientY: event.clientY };
        void openDropped(
          event.dataTransfer,
          session ? (pictures) => session.addPictures(pictures, at) : undefined,
        );
      }}
    >
      <Header
        diagram={diagram}
        ready={Boolean(session) && !diagram?.empty}
        account={account}
        signOut={signOut}
        onSave={save}
        onSaveToComputer={toComputer}
        onSaveToProject={toProject}
        onOpenFromProject={() => setOpening(true)}
        onDownload={(kind) => void work((own) => downloadPicture(diagram!, own, kind))}
      />
      <Tabs diagrams={shelf.diagrams} open={diagram?.id ?? null} />
      {!diagram && (
        <StartView
          first={shelf.diagrams.length === 0}
          signedIn={Boolean(account)}
          onOpenFromProject={() => setOpening(true)}
        />
      )}
      <UpgradeProvider
        onUpgrade={account ? (path) => window.location.assign(accountPage(path)) : null}
        plan={account?.plan}
      >
        <Editors shelf={shelf} account={account} onSession={onSession} />
      </UpgradeProvider>
      {going && target && editor && (
        <Saving
          diagram={target}
          session={editor}
          account={account}
          anew={going.anew}
          onClose={() => setGoing(null)}
        />
      )}
      {opening && (
        <OpenWork
          server={server}
          kind="diagram"
          onOpen={openWork}
          onClose={() => setOpening(false)}
        />
      )}
      {pages && <PagesDialog key={pages.file} question={pages} />}
      {question && (
        <ConfirmDialog
          title={t("Replace “{file}”?", { file: question.place.file })}
          body={t(
            "Another program changed this file after you opened it. Saving replaces those changes with your diagram.",
          )}
          confirmLabel={t("Replace")}
          onConfirm={() => question.answer(true)}
          onCancel={() => question.answer(false)}
        />
      )}
      <Toaster />
    </div>
  );
}
