import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { apiUrl, employeeEmail, employeePassword } from "./config";
import { login, matches } from "./helpers/auth";
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(15_000);
});

test("cadastro e edição de perfil persistem após reload, sem mock", async ({
  page,
  request,
}) => {
  test.setTimeout(60_000);
  const email = `e2e-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const name = "Cliente E2E";
  let id: string | undefined;
  try {
    await page.goto("/register");
    await page.getByLabel("Nome").fill(name);
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    const registration = page.waitForResponse(
      matches("/auth/register", "POST"),
    );
    await page.getByRole("button", { name: "Cadastrar" }).click();
    const registered = await registration;
    expect(registered.ok()).toBeTruthy();
    id = (await registered.json()).id;
    await page.getByRole("link", { name: "Meu perfil" }).click();
    await expect(page.getByLabel("Nome")).toHaveValue(name);
    await page.getByLabel("Nome").fill("Cliente Atualizado E2E");
    const patch = page.waitForResponse(matches("/users/me", "PATCH"));
    await page.getByRole("button", { name: "Salvar" }).click();
    expect((await patch).ok()).toBeTruthy();
    await expect(
      page.getByText("Perfil atualizado com sucesso."),
    ).toBeVisible();
    const read = page.waitForResponse(matches("/users/me", "GET"));
    await page.reload();
    const response = await read;
    expect(response.ok()).toBeTruthy();
    expect(await response.json()).toMatchObject({
      id,
      email,
      name: "Cliente Atualizado E2E",
    });
    await expect(page.getByLabel("Nome")).toHaveValue("Cliente Atualizado E2E");
    // Simula access token inválido, mantendo o refresh token real emitido pela API.
    const oldRefresh = await page.evaluate(() => {
      const tokens = JSON.parse(sessionStorage.getItem("locadora.session")!);
      sessionStorage.setItem(
        "locadora.session",
        JSON.stringify({ ...tokens, accessToken: "invalid-e2e-token" }),
      );
      return tokens.refreshToken as string;
    });
    const renewal = page.waitForResponse(matches("/auth/refresh", "POST"));
    await page.reload();
    const refreshed = await renewal;
    expect(refreshed.ok()).toBeTruthy();
    expect((await refreshed.json()).refreshToken).not.toBe(oldRefresh);
    await expect(page.getByLabel("Nome")).toHaveValue("Cliente Atualizado E2E");
    const logout = page.waitForResponse(matches("/auth/logout", "POST"));
    await page.getByRole("button", { name: "Sair" }).click();
    expect((await logout).ok()).toBeTruthy();
    await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
    await login(page, email, password);
    await page.getByRole("link", { name: "Meu perfil" }).click();
    await expect(page.getByLabel("Nome")).toHaveValue("Cliente Atualizado E2E");
  } finally {
    if (id) {
      const auth = await request.post(`${apiUrl}/auth/login`, {
        data: { email: employeeEmail, password: employeePassword },
      });
      expect(auth.ok()).toBeTruthy();
      const accessToken = (await auth.json()).accessToken;
      const deleted = await request.delete(`${apiUrl}/users/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      expect(deleted.ok()).toBeTruthy();
    }
  }
});
