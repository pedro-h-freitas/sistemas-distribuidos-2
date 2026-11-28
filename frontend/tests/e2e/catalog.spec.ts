import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(15_000);
});

test("consulta catálogo vazio pela API real com filtro único", async ({
  page,
}) => {
  await page.goto("/");
  const search = `e2e-inexistente-${randomUUID()}`;
  const pending = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname.endsWith("/movies/") &&
      url.searchParams.get("search") === search &&
      response.request().method() === "GET"
    );
  });
  await page.getByLabel("Buscar título").fill(search);
  const response = await pending;
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ items: [], total: 0 });
  await expect(page.getByText("Nenhum filme encontrado.")).toBeVisible();
});
