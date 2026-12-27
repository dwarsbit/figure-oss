import { describe, expect, it } from "vitest";
import { blockedFor } from "./assistant";

const account = (plan?: string) => ({
  id: "1",
  name: "Sam",
  email: "sam@example.org",
  plan,
});

describe("who can ask in Figure", () => {
  const plus = { words: "Comes with Plus and Pro" };

  it("Plus and Pro can, and accounts of a server without plans", () => {
    for (const plan of ["plus", "pro", undefined])
      expect(blockedFor(account(plan), plus)).toBeNull();
  });

  it("Free sees the plans, and someone signed out can sign in", () => {
    expect(blockedFor(account("free"), plus)).toBe(plus);
    expect(blockedFor(null, plus)?.action?.label).toBe("Sign in");
    expect(blockedFor(undefined, plus)).toMatchObject({ words: expect.any(String) });
  });
});
