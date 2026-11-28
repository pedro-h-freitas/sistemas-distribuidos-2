import { expect, it } from "vitest";
import { api } from "@/lib/api/client";
import { session } from "@/lib/api/session";
import { tokens } from "../../../helpers/fixtures";
import { mockHttp, httpError } from "../../../helpers/http";
it("injeta Bearer exceto em login e cadastro", async () => {
  session.set(tokens);
  const mock = mockHttp(() => ({}));
  try {
    await api.get("/users/me");
    await api.post("/auth/login");
    await api.post("/auth/register");
    expect(mock.spy.mock.calls[0][0].headers.get("Authorization")).toBe(
      "Bearer access",
    );
    expect(mock.spy.mock.calls[1][0].headers.has("Authorization")).toBe(false);
    expect(mock.spy.mock.calls[2][0].headers.has("Authorization")).toBe(false);
  } finally {
    mock.restore();
  }
});
it("normaliza falha HTTP sem renovar em 403", async () => {
  const mock = mockHttp(() => {
    throw httpError(403, { detail: "Negado" });
  });
  try {
    await expect(api.get("/users/me")).rejects.toMatchObject({
      status: 403,
      message: "Negado",
    });
  } finally {
    mock.restore();
  }
});
