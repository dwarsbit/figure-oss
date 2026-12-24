import type { EditorSession } from "@scholarkit/diagrams";
import type { Difference } from "@scholarkit/diagrams/drawio";
import { t, tn } from "@scholarkit/i18n";
import { rich } from "@scholarkit/i18n/react";
import {
  ArrowRight,
  EyeOff,
  Image,
  Link,
  RotateCw,
  Shapes,
  Sparkles,
  Tag,
  Type,
  Unlink,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";

const ICONS: Record<Difference["what"], LucideIcon> = {
  picture: Image,
  shape: Shapes,
  turned: RotateCw,
  arrowhead: ArrowRight,
  text: Type,
  effect: Sparkles,
  label: Tag,
  link: Link,
  hidden: EyeOff,
  loose: Unlink,
};

/** What happened to how many, and what that means. */
function wordsFor({ what, count }: Difference): [title: string, about: string] {
  switch (what) {
    case "picture":
      return [
        tn(count, "{count} picture is left out", "{count} pictures are left out"),
        tn(count, "A dashed box keeps its place", "Dashed boxes keep their places"),
      ];
    case "shape":
      return [
        tn(
          count,
          "{count} shape became a rectangle",
          "{count} shapes became rectangles",
        ),
        tn(count, "Figure doesn’t have this shape", "Figure doesn’t have these shapes"),
      ];
    case "turned":
      return [
        tn(count, "{count} item stands upright", "{count} items stand upright"),
        tn(count, "It was turned or mirrored", "They were turned or mirrored"),
      ];
    case "arrowhead":
      return [
        tn(
          count,
          "{count} arrow has another arrowhead",
          "{count} arrows have other arrowheads",
        ),
        t("The closest one Figure has"),
      ];
    case "text":
      return [
        tn(count, "{count} text looks plainer", "{count} texts look plainer"),
        t("The words are the same, without colors, sizes or small letters"),
      ];
    case "effect":
      return [
        tn(count, "{count} item lost an effect", "{count} items lost an effect"),
        t("Such as a shadow, a gradient or a see-through color"),
      ];
    case "label":
      return [
        tn(
          count,
          "{count} label is a text beside its arrow",
          "{count} labels are texts beside their arrows",
        ),
        tn(
          count,
          "It stays where it is when you move the arrow",
          "They stay where they are when you move the arrow",
        ),
      ];
    case "link":
      return [
        tn(count, "{count} link is left out", "{count} links are left out"),
        tn(count, "What it was on is still there", "What they were on is still there"),
      ];
    case "hidden":
      return [
        tn(
          count,
          "{count} hidden item is left out",
          "{count} hidden items are left out",
        ),
        t("To bring it along, show it in your file first"),
      ];
    case "loose":
      return [
        tn(count, "{count} arrow is left out", "{count} arrows are left out"),
        t("It has no place to start or end"),
      ];
  }
}

/** As in index.css: from here on, the list would cover what it points at. */
const NARROW = "(max-width: 820px)";

/** What looks different than in the .drawio file a diagram came from, and where. */
export function Differences({
  differences,
  session,
  onClose,
}: {
  differences: readonly Difference[];
  session: EditorSession;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Difference["what"] | null>(null);
  const ref = useRef<HTMLElement>(null);
  const total = differences.reduce((sum, { count }) => sum + count, 0);
  const title = tn(
    total,
    "{count} thing is different here",
    "{count} things are different here",
  );
  const close = (
    <button
      type="button"
      className="differences-close"
      aria-label={t("Close")}
      title={t("Close")}
      onClick={onClose}
    >
      <X aria-hidden />
    </button>
  );
  if (!open)
    return (
      <aside className="differences is-closed" role="status">
        <span>{title}</span>
        <button type="button" className="button" onClick={() => setOpen(true)}>
          {t("Show")}
        </button>
        {close}
      </aside>
    );

  const select = ({ what, items }: Difference) => {
    const narrow = window.matchMedia(NARROW).matches;
    if (narrow) setOpen(false);
    setShown(what);
    session.select(items, narrow ? 0 : ref.current!.offsetWidth + 30);
  };
  return (
    <aside className="differences" ref={ref} aria-label={title}>
      <h2>{title}</h2>
      {close}
      <p>
        {rich(
          "Select one to see where. The file you opened stays as it is: <0>Save</0> makes a new one.",
          [(children) => <b>{children}</b>],
        )}
      </p>
      <ul>
        {differences.map((difference) => {
          const { what, items } = difference;
          const Icon = ICONS[what];
          const [happened, about] = wordsFor(difference);
          const row = (
            <>
              <Icon aria-hidden />
              <span>
                <b>{happened}</b>
                <small>{about}</small>
              </span>
            </>
          );
          return (
            <li key={what}>
              {items.length ? (
                <button
                  type="button"
                  aria-pressed={shown === what}
                  onClick={() => select(difference)}
                >
                  {row}
                </button>
              ) : (
                <div>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
