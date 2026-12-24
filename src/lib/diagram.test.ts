import { EMPTY, toJson } from "@scholarkit/diagrams";
import { describe, expect, it } from "vitest";
import { fileName, findIn, nameOf } from "./diagram";

describe("a diagram's file", () => {
  it("gives the diagram its name, and the other way around", () => {
    for (const file of ["a b.figure.svg", "a b.svg", "a b.Figure.SVG"])
      expect(nameOf(file)).toBe("a b");
    expect(nameOf("v1.2.figure.svg")).toBe("v1.2");
    expect(fileName(' Theory: "A/B"  test ')).toBe("Theory A B test");
    expect(fileName("..")).toBe("diagram");
  });

  it("is told apart from other files", () => {
    const drawing = toJson(EMPTY);
    expect(findIn(drawing)).toBe("diagram");
    expect(
      findIn(`<?xml version="1.0"?>\n<svg width="1" data-figure='${drawing}'/>`),
    ).toBe("diagram");
    expect(findIn(`<svg data-figure='{"version":99,"items":[]}'/>`)).toBe("newer");
    expect(findIn('<svg width="1"/>')).toBe("picture");
    expect(findIn("<svg data-figure='broken'/>")).toBe("picture");
    expect(findIn("<html>svg</html>")).toBe("other");
  });
});
