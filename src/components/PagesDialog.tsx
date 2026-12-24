import { inDark, toSvg, useDark } from "@scholarkit/diagrams";
import type { Page } from "@scholarkit/diagrams/drawio";
import { BUTTON, Dialog, PRIMARY_BUTTON } from "@scholarkit/editor/components/Dialog";
import { t, tn } from "@scholarkit/i18n";
import { useEffect, useState } from "react";
import type { PagesQuestion } from "@/lib/ask-pages";

/** Which pages of a .drawio file to open. */
export function PagesDialog({ question }: { question: PagesQuestion }) {
  const { file, pages, answer } = question;
  const [chosen, setChosen] = useState<ReadonlySet<Page>>(() => new Set(pages));
  const flip = (page: Page) => {
    const next = new Set(chosen);
    if (!next.delete(page)) next.add(page);
    setChosen(next);
  };
  return (
    <Dialog
      title={t("Open pages from “{file}”", { file })}
      onClose={() => answer([])}
      className="pages-dialog"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          answer(pages.filter((page) => chosen.has(page)));
        }}
      >
        <p>{t("Each page opens in a tab of its own.")}</p>
        <div className="pages">
          {pages.map((page, i) => (
            <label key={i} data-chosen={chosen.has(page) || undefined}>
              <PagePicture page={page} />
              <span className="page-name">
                <input
                  type="checkbox"
                  checked={chosen.has(page)}
                  onChange={() => flip(page)}
                />
                <span>{page.name || t("Page {number}", { number: i + 1 })}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="pages-foot">
          <span>
            {t("{chosen} of {count} pages", {
              chosen: chosen.size,
              count: pages.length,
            })}
          </span>
          <button type="button" className={BUTTON} onClick={() => answer([])}>
            {t("Cancel")}
          </button>
          <button type="submit" className={PRIMARY_BUTTON} disabled={!chosen.size}>
            {chosen.size
              ? tn(chosen.size, "Open {count} page", "Open {count} pages")
              : t("Open")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function PagePicture({ page }: { page: Page }) {
  const dark = useDark();
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => {
    let made: string | null = null;
    let gone = false;
    const drawn = async () => {
      const svg = await toSvg(page.drawing);
      return (dark && (await inDark(svg))) || svg;
    };
    drawn().then(
      (shown) => {
        if (gone) return;
        made = URL.createObjectURL(new Blob([shown], { type: "image/svg+xml" }));
        setAddress(made);
      },
      // Without its picture, a page still has its name.
      () => {},
    );
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [page, dark]);
  return (
    <span className="page-picture">{address && <img src={address} alt="" />}</span>
  );
}
