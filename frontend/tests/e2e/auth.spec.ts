import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(15_000);
});

test("redireciona visitante e impede envio de login vazio", async ({
  page,
}) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByLabel("E-mail")).toBeFocused();
  await expect(page).toHaveURL(/\/login$/);
});

test("login inválido recebe erro da API e não autentica", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(`invalid-${randomUUID()}@example.com`);
  await page.getByLabel("Senha").fill("InvalidPassword123!");
  const pending = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname.endsWith("/auth/login") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Entrar" }).click();
  expect((await pending).status()).toBe(401);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("link", { name: "Meu perfil" })).toHaveCount(0);
});
