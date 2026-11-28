import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { apiUrl, employeeEmail, employeePassword } from "./config";
import { login, matches } from "./helpers/auth";
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(15_000);
});

test("funcionário cadastra, edita e desativa outro funcionário", async ({
  page,
  request,
}) => {
  test.setTimeout(60_000);
  const email = `employee-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const auth = await request.post(`${apiUrl}/auth/login`, {
    data: { email: employeeEmail, password: employeePassword },
  });
  expect(auth.ok()).toBeTruthy();
  const headers = {
    Authorization: `Bearer ${(await auth.json()).accessToken}`,
  };
  let id: string | undefined;
  try {
    await login(page, employeeEmail, employeePassword);
    await page.getByRole("link", { name: "Usuários" }).click();
    await page.getByRole("button", { name: /Novo funcionário/ }).click();
    await page.getByLabel("Nome").fill("Funcionário criado E2E");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    const pending = page.waitForResponse(matches("/users/employees", "POST"));
    await page.getByRole("button", { name: "Salvar" }).click();
    const created = await pending;
    expect(created.status()).toBe(201);
    const data = await created.json();
    id = data.id;
    expect(data.role).toBe("EMPLOYEE");
    const row = page.getByRole("row").filter({ hasText: email });
    await row.getByRole("button", { name: "Editar" }).click();
    await page.getByLabel("Nome").fill("Funcionário editado E2E");
    const patch = page.waitForResponse(matches(`/users/${id}`, "PATCH"));
    await page.getByRole("button", { name: "Salvar" }).click();
    expect((await patch).ok()).toBeTruthy();
    await expect(row).toContainText("Funcionário editado E2E");
    await page.reload();
    await expect(row).toContainText("Funcionário editado E2E");
    page.once("dialog", (dialog) => dialog.accept());
    const deletion = page.waitForResponse(matches(`/users/${id}`, "DELETE"));
    await row.getByRole("button", { name: "Desativar" }).click();
    expect((await deletion).status()).toBe(204);
    await expect(row).toHaveCount(0);
    const disabled = await request.get(`${apiUrl}/users/${id}`, { headers });
    expect(disabled.status()).toBe(404);
    const loginDisabled = await request.post(`${apiUrl}/auth/login`, {
      data: { email, password },
    });
    expect(loginDisabled.status()).toBe(401);
    id = undefined;
  } finally {
    if (id) await request.delete(`${apiUrl}/users/${id}`, { headers });
    await request.post(`${apiUrl}/auth/logout`, { headers });
  }
});
