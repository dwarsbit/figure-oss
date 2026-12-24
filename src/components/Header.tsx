import { AppSwitcher } from "@scholarkit/account-menu";
import { t } from "@scholarkit/i18n";
import { showMenu, type MenuItem } from "@scholarkit/menu";
import { Avatar, type AccountState } from "@scholarkit/project-files";
import { useTheme } from "@scholarkit/settings";
import { ChevronDown, Ellipsis, FolderOpen } from "lucide-react";
import type { MouseEvent } from "react";
import type { Diagram } from "@/lib/diagram";
import { MOD } from "@/lib/keys";
import { openFiles } from "@/lib/open-file";
import type { PictureKind } from "@/lib/save";
import { server } from "@/lib/projects";
import { change } from "@/lib/shelf";
import { theme } from "@/lib/theme";
import { Logo } from "./Logo";
import { SavedIn } from "./Projects";

/** The same in every language. */
const NAME = "Figure";

const SOURCE = "https://github.com/dwarsbit/figure-oss";
const SCHOLARKIT = "https://scholarkit.app/?ref=figure";
const DOCS = "https://scholarkit.app/docs/figure/";

const PICTURES: PictureKind[] = ["png", "svg", "pdf"];

/** Opens a menu under the right corner of the button that was clicked. */
const menuUnder = (event: MouseEvent<HTMLButtonElement>, entries: MenuItem[]) => {
  const { right, bottom } = event.currentTarget.getBoundingClientRect();
  showMenu({ x: right, y: bottom + 4, end: true, entries });
};

const open = (url: string) => () => void window.open(url, "_blank", "noopener");

interface HeaderProps extends AccountState {
  diagram: Diagram | undefined;
  /** The diagram is on screen and has something in it. */
  ready: boolean;
  /** Saves to where the diagram is already, else to the computer. */
  onSave: () => void;
  onSaveToComputer: (anew: boolean) => void;
  onSaveToProject: (anew: boolean) => void;
  onOpenFromProject: () => void;
  onDownload: (kind: PictureKind) => void;
}

export function Header({
  diagram,
  ready,
  account,
  signOut,
  onSave,
  onSaveToComputer,
  onSaveToProject,
  onOpenFromProject,
  onDownload,
}: HeaderProps) {
  const chosen = useTheme(theme);
  const place = diagram?.place;
  const more: MenuItem[] = [
    {
      label: t("Theme"),
      items: (
        [
          ["light", t("Light")],
          ["dark", t("Dark")],
          ["system", t("Same as system")],
        ] as const
      ).map(([choice, label]) => ({
        label,
        checked: chosen === choice,
        onSelect: () => theme.set(choice),
      })),
    },
    "separator",
    { label: t("Read the docs"), onSelect: open(DOCS) },
    { label: t("Source code on GitHub"), onSelect: open(SOURCE) },
    { label: t("Go to Scholarkit"), onSelect: open(SCHOLARKIT) },
  ];
  const saves: MenuItem[] =
    place?.kind === "project"
      ? [
          {
            label: t("Save to {project}", { project: place.project.name }),
            shortcut: `${MOD}S`,
            onSelect: onSave,
          },
          {
            label: t("Save to another project…"),
            onSelect: () => onSaveToProject(true),
          },
          {
            label: t("Save to your computer"),
            onSelect: () => onSaveToComputer(true),
          },
        ]
      : [
          ...(place?.handle
            ? [
                {
                  label: t("Save to “{file}”", { file: place.file }),
                  shortcut: `${MOD}S`,
                  onSelect: onSave,
                },
                {
                  label: t("Save as a new file…"),
                  onSelect: () => onSaveToComputer(true),
                },
              ]
            : [
                {
                  label: t("Save to your computer"),
                  shortcut: `${MOD}S`,
                  onSelect: onSave,
                },
              ]),
          { label: t("Save to a project…"), onSelect: () => onSaveToProject(true) },
        ];
  const openings: MenuItem[] = [
    { label: t("From a project…"), onSelect: onOpenFromProject },
    { label: t("From your computer…"), onSelect: () => void openFiles() },
  ];
  const ways: MenuItem[] = [
    ...saves,
    "separator",
    ...PICTURES.map((kind) => ({
      label: t("Download as {kind}", { kind: kind.toUpperCase() }),
      onSelect: () => onDownload(kind),
    })),
  ];

  return (
    <header className="bar">
      <AppSwitcher app="figure" place="header">
        <Logo />
      </AppSwitcher>
      <span className="bar-name">{NAME}</span>
      {diagram && (
        <>
          <span className="bar-slash" aria-hidden>
            /
          </span>
          <span className="bar-title" data-value={diagram.name || " "}>
            <input
              aria-label={t("Name")}
              value={diagram.name}
              maxLength={120}
              size={1}
              onChange={(event) => change(diagram.id, { name: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "Escape")
                  event.currentTarget.blur();
              }}
            />
          </span>
          {place?.kind === "project" ? (
            <SavedIn place={place} saved={diagram.saved} />
          ) : (
            <span className="bar-state" role="status">
              {!place
                ? t("Kept in this browser")
                : diagram.saved
                  ? t("Saved in “{file}”", { file: place.file })
                  : t("Changes kept in this browser")}
            </span>
          )}
        </>
      )}
      <span className="flex-1" />
      <button
        type="button"
        className="button bar-open"
        onClick={(event) => (account ? menuUnder(event, openings) : void openFiles())}
        aria-haspopup={account ? "menu" : undefined}
        aria-label={t("Open…")}
      >
        <FolderOpen aria-hidden />
        <span>{t("Open…")}</span>
      </button>
      {diagram && (
        <span className="split">
          <button
            type="button"
            className="button is-primary"
            disabled={!ready}
            title={`${t("Save")} (${MOD}S)`}
            onClick={onSave}
          >
            {t("Save")}
          </button>
          <button
            type="button"
            className="button is-primary"
            disabled={!ready}
            aria-label={t("More ways to save")}
            aria-haspopup="menu"
            title={t("More ways to save")}
            onClick={(event) => menuUnder(event, ways)}
          >
            <ChevronDown aria-hidden />
          </button>
        </span>
      )}
      <button
        type="button"
        className="icon-button"
        aria-label={t("More")}
        aria-haspopup="menu"
        title={t("More")}
        onClick={(event) => menuUnder(event, more)}
      >
        <Ellipsis aria-hidden />
      </button>
      <Avatar server={server} account={account} signOut={signOut} />
    </header>
  );
}
