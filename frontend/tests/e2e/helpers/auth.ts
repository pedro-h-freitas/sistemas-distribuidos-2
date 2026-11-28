import { expect, type Page } from "@playwright/test";
import { apiUrl } from "../config";
export const matches =
  (path: string, method: string) =>
  (response: import("@playwright/test").Response) => {
    const expectedPath = new URL(
      `${apiUrl}/${path.replace(/^\//, "")}`,
    ).pathname.replace(/\/$/, "");

    const actualPath = new URL(response.url()).pathname.replace(/\/$/, "");

    return (
      new URL(response.url()).origin === new URL(apiUrl).origin &&
      actualPath === expectedPath &&
      response.request().method() === method
    );
  };
export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  const pending = page.waitForResponse(matches("/auth/login", "POST"));
  await page.getByRole("button", { name: "Entrar" }).click();
  expect((await pending).ok()).toBeTruthy();
  await expect(page.getByRole("link", { name: "Meu perfil" })).toBeVisible();
}
