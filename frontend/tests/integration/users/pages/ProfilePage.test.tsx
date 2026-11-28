import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { customer, paged, tokens } from "../../../helpers/fixtures";

import { start as renderApp } from "../../helpers/renderApp";

it("login e atualização de perfil atravessam serviços reais", async () => {
  let profile = customer;
  const user = userEvent.setup();
  renderApp("/login", (method, path, body) => {
    if (path === "/auth/login" && method === "post") {
      expect(body).toEqual({ email: customer.email, password: "password123" });
      return tokens;
    }
    if (path === "/users/me") {
      if (method === "patch")
        profile = {
          ...profile,
          ...(body as Pick<typeof customer, "name" | "email">),
        };
      return profile;
    }
    if (path === "/movies/") return paged([]);
    throw new Error(`Unexpected ${method} ${path}`);
  });
  await user.type(screen.getByLabelText("E-mail"), customer.email);
  await user.type(screen.getByLabelText("Senha"), "password123");
  await user.click(
    within(screen.getByRole("main")).getByRole("button", { name: "Entrar" }),
  );
  await user.click(await screen.findByRole("link", { name: "Meu perfil" }));
  const name = await screen.findByLabelText("Nome");
  await user.clear(name);
  await user.type(name, "Ana Atualizada");
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(
    await screen.findByText("Perfil atualizado com sucesso."),
  ).toBeVisible();
  expect(profile.name).toBe("Ana Atualizada");
});
