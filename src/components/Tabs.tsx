import { t } from "@scholarkit/i18n";
import { openContextMenu } from "@scholarkit/menu";
import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Diagram } from "@/lib/diagram";
import { add, close, show } from "@/lib/shelf";
import { toast } from "@/lib/toast";
import { DiagramIcon } from "./Logo";

export function Tabs({
  diagrams,
  open,
}: {
  diagrams: readonly Diagram[];
  open: string | null;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelector("[data-open]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open]);
  const shut = ({ id, name, empty }: Diagram) => {
    const back = close(id);
    if (empty) return;
    toast({
      text: t("Closed “{name}”", { name }),
      action: { label: t("Undo"), run: back },
    });
  };
  return (
    <nav className="tabs" ref={ref} aria-label={t("Open diagrams")}>
      {diagrams.map((diagram) => (
        <div
          key={diagram.id}
          className="tab"
          data-open={diagram.id === open || undefined}
          onAuxClick={(event) => {
            if (event.button === 1) shut(diagram);
          }}
          onContextMenu={(event) =>
            openContextMenu(event, [
              {
                label: t("Duplicate"),
                onSelect: () => {
                  show(diagram.id);
                  add({
                    ...diagram,
                    id: crypto.randomUUID(),
                    name: t("{name}, copy", { name: diagram.name }),
                    place: null,
                    saved: false,
                  });
                },
              },
              { label: t("Close"), onSelect: () => shut(diagram) },
            ])
          }
        >
          <button
            type="button"
            aria-current={diagram.id === open ? "page" : undefined}
            onClick={() => show(diagram.id)}
          >
            <DiagramIcon />
            <span>{diagram.name || t("Untitled")}</span>
          </button>
          <button
            type="button"
            className="tab-close"
            aria-label={t("Close {name}", { name: diagram.name })}
            title={t("Close")}
            onClick={() => shut(diagram)}
          >
            <X aria-hidden />
          </button>
        </div>
      ))}
      <div className="tab" data-open={open === null || undefined}>
        <button
          type="button"
          aria-current={open === null ? "page" : undefined}
          onClick={() => show(null)}
        >
          <Plus aria-hidden />
          <span>{t("New")}</span>
        </button>
      </div>
    </nav>
  );
}
