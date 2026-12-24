import { AccountMenu, AppIcon } from "@scholarkit/account-menu";
import {
  accountPage,
  projectPage,
  signInPage,
} from "@scholarkit/account-menu/addresses";
import { inDark, useDark, type EditorSession } from "@scholarkit/diagrams";
import { messageOf } from "@scholarkit/editor/components/Dialog";
import type { Account } from "@scholarkit/editor/lib/account";
import { t } from "@scholarkit/i18n";
import {
  addressOf,
  APP_NAMES,
  SaveWork,
  type AccountState,
  type ListedWork,
} from "@scholarkit/project-files";
import { useEffect, useMemo, useState } from "react";
import type { Diagram, ProjectPlace } from "@/lib/diagram";
import { openWork, server, workOf } from "@/lib/projects";
import { toast } from "@/lib/toast";

/** The app's address, with Save to go on with after signing in. */
const backToSave = () => `${window.location.origin}${window.location.pathname}?save=1`;

/** Saves a diagram to a project; `anew` for a new file, though it may have a place already. */
export function Saving({
  diagram,
  session,
  account,
  anew,
  onClose,
}: {
  diagram: Diagram;
  session: EditorSession;
  account: Account | null | undefined;
  anew: boolean;
  onClose: () => void;
}) {
  const [{ work, saved }] = useState(() => workOf(diagram, session));
  const [place] = useState(() =>
    !anew && diagram.place?.kind === "project" ? diagram.place : null,
  );
  return (
    <SaveWork
      server={server}
      account={account}
      work={work}
      place={place}
      back={backToSave()}
      onClose={onClose}
      onSaved={(answer, over) => {
        saved(answer, over);
        const { app, name } = answer.project;
        // The dialog itself goes on with the code for the paper.
        if (app === "polemic" && !over) return;
        toast({
          text: t("Saved in {project}", { project: name }),
          action: {
            label: t("Open {app}", { app: APP_NAMES[app] }),
            run: () => void window.open(addressOf(answer), "_blank", "noopener"),
          },
        });
      }}
    />
  );
}

/** Which project the diagram is in, and whether it has changes that aren't there yet. */
export function SavedIn({ place, saved }: { place: ProjectPlace; saved: boolean }) {
  const { app, id, name } = place.project;
  return (
    <a
      className="bar-state bar-project"
      href={projectPage(app, id)}
      target="_blank"
      rel="noopener"
      title={t("Open {project} in {app}", { project: name, app: APP_NAMES[app] })}
    >
      <AppIcon app={app} />
      <span role="status">
        {saved
          ? t("Saved in {project}", { project: name })
          : t("Changes not in {project} yet", { project: name })}
      </span>
    </a>
  );
}

/** The account at the end of the header, or a way to sign in. */
export function Avatar({ account, signOut }: AccountState) {
  if (account === undefined) return null;
  const go = (path: string) => window.location.assign(accountPage(path));
  return account ? (
    <AccountMenu
      account={{ ...account, photo: account.image }}
      plan={account.plan}
      loadUsage={() => server.usage()}
      onManage={() => go("/account")}
      onUpgrade={go}
      external={false}
      onSignOut={signOut}
    />
  ) : (
    <button
      type="button"
      className="button is-quiet bar-sign-in"
      onClick={() => window.location.assign(signInPage(window.location.href))}
    >
      {t("Sign in")}
    </button>
  );
}

/** More are in "Open from a project". */
const SHOWN = 6;

/** The diagrams in the account's projects, the project changed last first. */
export function InProjects() {
  const [files, setFiles] = useState<ListedWork[]>([]);
  useEffect(() => {
    let gone = false;
    server.work("diagram").then(
      (found) => !gone && setFiles(found.slice(0, SHOWN)),
      // The start page works without them, and "Open from a project" says what is wrong.
      () => {},
    );
    return () => {
      gone = true;
    };
  }, []);
  if (!files.length) return null;
  return (
    <>
      <h2>{t("In your projects")}</h2>
      <ul className="start-files">
        {files.map((file) => (
          <li key={`${file.project.id}/${file.path}`}>
            <File file={file} />
          </li>
        ))}
      </ul>
    </>
  );
}

const read = ({ project, path }: ListedWork) =>
  server.openWork("diagram", project.id, path);

/** The pictures by the version of their file, for coming back to the start page. */
const pictures = new Map<string, string>();

function File({ file }: { file: ListedWork }) {
  const dark = useDark();
  const { version, project } = file;
  const [picture, setPicture] = useState(pictures.get(version));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (pictures.has(version)) return;
    let gone = false;
    read(file).then(
      ({ text }) => {
        pictures.set(version, text);
        if (!gone) setPicture(text);
      },
      // Without its picture it still opens, or says why not.
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [file, version]);

  const open = async () => {
    if (busy) return;
    setBusy(true);
    try {
      openWork(await read(file));
    } catch (error) {
      toast({ text: messageOf(error) });
    }
    setBusy(false);
  };
  // As an image, so nothing in a drawing from someone else runs or loads.
  const address = useMemo(() => {
    const shown = picture && ((dark && inDark(picture)) || picture);
    return shown && `data:image/svg+xml;charset=utf-8,${encodeURIComponent(shown)}`;
  }, [picture, dark]);
  return (
    <button type="button" onClick={() => void open()}>
      <span className="start-picture">{address && <img src={address} alt="" />}</span>
      <b>{file.name}</b>
      <small>
        <AppIcon app={project.app} />
        <span>{project.name}</span>
      </small>
    </button>
  );
}
