import { signInPage } from "@scholarkit/account-menu/addresses";
import { serverTurn, usePlusNeeded } from "@scholarkit/assistant";
import type { DiagramAssistant } from "@scholarkit/diagrams";
import { t } from "@scholarkit/i18n";
import type { AccountState } from "@scholarkit/project-files";
import { diagramWith } from "./shelf";

/** The project a diagram is in, for what its team allows. */
const projectOf = (id: string) => {
  const place = diagramWith(id)?.place;
  return place?.kind === "project" ? place.project.id : null;
};

/** The assistant for one diagram: on our model, with Plus and Pro. */
export function useAssistant(
  id: string,
  account: AccountState["account"],
): DiagramAssistant {
  const plusNeeded = usePlusNeeded();
  return {
    send: () => serverTurn({ app: "figure", project: () => projectOf(id) }),
    plan: account?.plan ?? null,
    blocked: blockedFor(account, plusNeeded),
  };
}

export function blockedFor(
  account: AccountState["account"],
  plusNeeded: DiagramAssistant["blocked"],
): DiagramAssistant["blocked"] {
  if (account === undefined) return { words: t("Looking up your account…") };
  if (account === null)
    return {
      words: t("Sign in to ask, with Plus or Pro"),
      action: {
        label: t("Sign in"),
        onClick: () => window.location.assign(signInPage(window.location.href)),
      },
    };
  return account.plan === "free" ? plusNeeded : null;
}
