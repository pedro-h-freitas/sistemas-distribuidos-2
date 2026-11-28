import { expect, test } from "@playwright/test";
import { apiUrl, employeeEmail, employeePassword } from "./config";

test("API, banco migrado e funcionário de teste disponíveis", async ({
  request,
}) => {
  const catalog = await request.get(`${apiUrl}/movies/`);
  expect(
    catalog.ok(),
    `API indisponível ou banco sem migrations: ${catalog.status()}`,
  ).toBeTruthy();
  const auth = await request.post(`${apiUrl}/auth/login`, {
    data: { email: employeeEmail, password: employeePassword },
  });
  expect(
    auth.ok(),
    "Funcionário E2E indisponível: confira a infraestrutura e credenciais",
  ).toBeTruthy();
  const token = (await auth.json()).accessToken;
  const headers = { Authorization: `Bearer ${token}` };
  try {
    const me = await request.get(`${apiUrl}/users/me`, { headers });
    expect(me.ok()).toBeTruthy();
    expect(await me.json()).toMatchObject({ role: "EMPLOYEE" });
  } finally {
    await request.post(`${apiUrl}/auth/logout`, { headers });
  }
});
