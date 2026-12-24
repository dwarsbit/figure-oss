// @vitest-environment happy-dom
import type { EditorSession } from "@scholarkit/diagrams";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Differences } from "./Differences";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("says how much is different, and shows where", () => {
  const select = vi.fn();
  const onClose = vi.fn();
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  act(() =>
    root.render(
      <Differences
        differences={[
          { what: "picture", count: 2, items: ["a", "b"] },
          { what: "hidden", count: 1, items: [] },
        ]}
        session={{ select } as unknown as EditorSession}
        onClose={onClose}
      />,
    ),
  );
  const button = (text: string) =>
    [...container.querySelectorAll("button")].find((one) =>
      (one.getAttribute("aria-label") ?? one.textContent).includes(text),
    );
  expect(container.textContent).toContain("3 things are different here");
  act(() => button("Show")!.click());
  expect(container.textContent).toContain("1 hidden item is left out");
  expect(button("hidden")).toBeUndefined();
  act(() => button("2 pictures are left out")!.click());
  expect(select).toHaveBeenCalledWith(["a", "b"], expect.any(Number));
  act(() => button("Close")!.click());
  expect(onClose).toHaveBeenCalledOnce();
  act(() => root.unmount());
});
