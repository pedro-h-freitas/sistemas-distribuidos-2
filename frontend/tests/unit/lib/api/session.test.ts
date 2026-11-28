import { expect, it, vi } from "vitest";
import { session } from "@/lib/api/session";
import { tokens } from "../../../helpers/fixtures";
it("persiste, renova e remove tokens, notificando assinantes", () => {
  const before = session.generation();
  const listener = vi.fn();
  const unsubscribe = session.subscribe(listener);
  try {
    session.set(tokens);
    expect(session.get()).toEqual(tokens);
    expect(JSON.parse(sessionStorage.getItem("locadora.session")!)).toEqual(
      tokens,
    );
    expect(session.generation()).toBe(before + 1);
    session.set({ ...tokens, accessToken: "new" }, true);
    expect(session.generation()).toBe(before + 1);
    session.set(null);
    expect(sessionStorage.getItem("locadora.session")).toBeNull();
    expect(listener).toHaveBeenCalledTimes(3);
  } finally {
    unsubscribe();
  }
  session.set(tokens);
  expect(listener).toHaveBeenCalledTimes(3);
});
