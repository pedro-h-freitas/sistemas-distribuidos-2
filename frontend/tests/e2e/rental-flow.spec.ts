import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { apiUrl, employeeEmail, employeePassword } from "./config";
import { login, matches } from "./helpers/auth";
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(15_000);
});

test("funcionário cria filme e cópias, cliente aluga e devolve com persistência", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  const email = `e2e-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const title = `Filme E2E ${randomUUID()}`;
  const auth = await request.post(`${apiUrl}/auth/login`, {
    data: { email: employeeEmail, password: employeePassword },
  });
  expect(auth.ok()).toBeTruthy();
  const headers = {
    Authorization: `Bearer ${(await auth.json()).accessToken}`,
  };
  let movieId: string | undefined;
  const copyIds: string[] = [];
  let copyId: string | undefined;
  let userId: string | undefined;
  let rentalId: string | undefined;
  let customerHeaders: Record<string, string> | undefined;
  try {
    await login(page, employeeEmail, employeePassword);
    await page.getByRole("link", { name: "Gerenciar filmes" }).click();
    await page.getByRole("link", { name: /Novo filme/ }).click();
    await expect(page).toHaveURL(/\/movies\/new$/);
    await expect(
      page.getByRole("heading", {
        name: "Cadastrar filme",
        exact: true,
      }),
    ).toBeVisible();
    const titleInput = page.getByLabel("Título", { exact: true });
    await titleInput.fill(title);
    await expect(titleInput).toHaveValue(title);
    const [created] = await Promise.all([
      page.waitForResponse(matches("/movies", "POST"), {
        timeout: 15_000,
      }),
      page
        .getByRole("button", {
          name: "Salvar filme",
          exact: true,
        })
        .click(),
    ]);
    expect(created.ok()).toBeTruthy();
    movieId = (await created.json()).id;
    expect(movieId).toBeTruthy();
    await expect(page).toHaveURL(new RegExp(`/movies/${movieId}$`));
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    const editedTitle = `${title} editado`;
    await expect(
      page.getByRole("heading", { name: "Editar filme", exact: true }),
    ).toBeVisible();
    await page.getByLabel("Título", { exact: true }).fill(editedTitle);
    const moviePatch = page.waitForResponse(
      matches(`/movies/${movieId}`, "PATCH"),
    );
    await page.getByRole("button", { name: "Salvar filme" }).click();
    expect((await moviePatch).ok()).toBeTruthy();
    await expect(
      page.getByRole("heading", { name: editedTitle, exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: editedTitle, exact: true }),
    ).toBeVisible();
    await page.getByLabel("Quantidade").fill("3");
    const copies = page.waitForResponse(
      matches(`/movies/${movieId}/copies`, "POST"),
    );
    await page.getByRole("button", { name: "Adicionar cópias" }).click();
    const added = await copies;
    expect(added.ok()).toBeTruthy();
    copyIds.push(
      ...(await added.json()).map((copy: { id: string }) => copy.id),
    );
    expect(copyIds).toHaveLength(3);
    copyId = copyIds[0];
    await expect(page.getByText(copyId!)).toBeVisible();
    const copyRow = page.getByRole("row").filter({ hasText: copyId! });
    const copyPatch = page.waitForResponse(
      matches(`/copies/${copyId}`, "PATCH"),
    );
    await copyRow.getByRole("button", { name: "Manutenção" }).click();
    expect((await copyPatch).ok()).toBeTruthy();
    await expect(
      copyRow.getByRole("button", { name: "Disponibilizar" }),
    ).toBeVisible();
    const restore = page.waitForResponse(matches(`/copies/${copyId}`, "PATCH"));
    await copyRow.getByRole("button", { name: "Disponibilizar" }).click();
    expect((await restore).ok()).toBeTruthy();
    await expect(
      copyRow.getByRole("button", { name: "Manutenção" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
    const registered = await request.post(`${apiUrl}/auth/register`, {
      data: { name: "Cliente E2E", email, password },
    });
    expect(registered.ok()).toBeTruthy();
    userId = (await registered.json()).id;
    await login(page, email, password);
    customerHeaders = {
      Authorization: `Bearer ${await page.evaluate(() => JSON.parse(sessionStorage.getItem("locadora.session")!).accessToken)}`,
    };
    await page.goto("/users");
    await expect(page.getByText(/Acesso não autorizado/)).toBeVisible();
    expect(
      (
        await request.get(`${apiUrl}/users/`, { headers: customerHeaders })
      ).status(),
    ).toBe(403);
    await page.goto(`/movies/${movieId}`);
    for (const selected of copyIds.slice(0, 2)) {
      await page
        .getByRole("row")
        .filter({ hasText: selected })
        .getByRole("button", { name: "Adicionar ao carrinho" })
        .click();
    }
    await page.getByRole("link", { name: "Ver carrinho (2)" }).click();
    const rent = page.waitForResponse(matches("/rentals", "POST"));
    await page.getByRole("button", { name: /Confirmar aluguel/ }).click();
    const rented = await rent;
    expect(rented.ok()).toBeTruthy();
    rentalId = (await rented.json()).id;
    await expect(
      page.getByRole("heading", { name: "Detalhes do aluguel" }),
    ).toBeVisible();
    const read = page.waitForResponse(matches(`/rentals/${rentalId}`, "GET"));
    await page.reload();
    expect(await (await read).json()).toMatchObject({
      id: rentalId,
      returnedAt: null,
      items: expect.arrayContaining(
        copyIds
          .slice(0, 2)
          .map((id) => expect.objectContaining({ copyId: id })),
      ),
    });
    for (const selected of copyIds.slice(0, 2)) {
      const rentedCopy = await request.get(`${apiUrl}/copies/${selected}`, {
        headers,
      });
      expect(rentedCopy.ok()).toBeTruthy();
      expect(await rentedCopy.json()).toMatchObject({ status: "rented" });
    }
    const duplicate = await request.post(`${apiUrl}/rentals/`, {
      headers: customerHeaders,
      data: { copyIds: [copyIds[2]] },
    });
    expect(duplicate.status()).toBe(409);
    expect(await duplicate.json()).toMatchObject({
      error: { code: "active_rental_exists" },
    });
    await page.goto(`/movies/${movieId}`);
    await expect(
      page.getByText(/Você já possui um aluguel ativo/),
    ).toBeVisible();
    await expect(
      page
        .getByRole("row")
        .filter({ hasText: copyIds[2] })
        .getByRole("button", { name: "Adicionar ao carrinho" }),
    ).toBeDisabled();
    await page.goto(`/rentals/${rentalId}`);
    page.once("dialog", (dialog) => dialog.accept());
    const returned = page.waitForResponse(
      matches(`/rentals/${rentalId}/return`, "POST"),
    );
    await page.getByRole("button", { name: "Registrar devolução" }).click();
    expect((await returned).ok()).toBeTruthy();
    await expect(page.getByText("Devolvido", { exact: true })).toBeVisible();
    const finalRead = await request.get(`${apiUrl}/rentals/${rentalId}`, {
      headers: customerHeaders,
    });
    expect(finalRead.ok()).toBeTruthy();
    expect((await finalRead.json()).returnedAt).toBeTruthy();
    for (const selected of copyIds) {
      const availableCopy = await request.get(`${apiUrl}/copies/${selected}`, {
        headers,
      });
      expect(availableCopy.ok()).toBeTruthy();
      expect(await availableCopy.json()).toMatchObject({ status: "available" });
    }
    const active = await request.get(`${apiUrl}/rentals/me/active`, {
      headers: customerHeaders,
    });
    expect(active.ok()).toBeTruthy();
    expect(await active.json()).toBeNull();
    await page.reload();
    await expect(page.getByText("Devolvido", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Registrar devolução" }),
    ).toHaveCount(0);
    // Confirma que a devolução também aparece no histórico do funcionário.
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
    await login(page, employeeEmail, employeePassword);
    await page.getByRole("link", { name: "Aluguéis", exact: true }).click();
    await page.getByLabel("Status").selectOption("returned");
    const rentalRow = page
      .getByRole("row")
      .filter({ hasText: rentalId!.slice(0, 8) });
    await expect(rentalRow).toContainText("Devolvido");
    await rentalRow.getByRole("link", { name: "Ver detalhes" }).click();
    await expect(
      page.getByRole("heading", { name: "Detalhes do aluguel" }),
    ).toBeVisible();
    await page.goto(`/movies/${movieId}`);
    for (const id of [...copyIds]) {
      const row = page.getByRole("row").filter({ hasText: id });
      page.once("dialog", (dialog) => dialog.accept());
      const deleted = page.waitForResponse(matches(`/copies/${id}`, "DELETE"));
      await row.getByRole("button", { name: "Excluir" }).click();
      expect((await deleted).status()).toBe(204);
      await expect(row).toHaveCount(0);
      expect(
        (await request.get(`${apiUrl}/copies/${id}`, { headers })).status(),
      ).toBe(404);
      copyIds.splice(copyIds.indexOf(id), 1);
    }
    page.once("dialog", (dialog) => dialog.accept());
    const deletedMovie = page.waitForResponse(
      matches(`/movies/${movieId}`, "DELETE"),
    );
    await page.getByRole("button", { name: "Excluir", exact: true }).click();
    expect((await deletedMovie).status()).toBe(204);
    await expect(page).toHaveURL(/\/movies\/manage$/);
    expect((await request.get(`${apiUrl}/movies/${movieId}`)).status()).toBe(
      404,
    );
    movieId = undefined;
  } finally {
    // A stack isolada também descarta o banco ao final da execução.
    if (rentalId && customerHeaders) {
      const response = await request.get(`${apiUrl}/rentals/${rentalId}`, {
        headers: customerHeaders,
      });
      if (response.ok() && !(await response.json()).returnedAt)
        await request.post(`${apiUrl}/rentals/${rentalId}/return`, {
          headers,
        });
    }
    for (const id of copyIds)
      await request.delete(`${apiUrl}/copies/${id}`, { headers });
    if (movieId)
      await request.delete(`${apiUrl}/movies/${movieId}`, { headers });
    if (userId) await request.delete(`${apiUrl}/users/${userId}`, { headers });
  }
});
