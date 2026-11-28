import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { session } from "@/lib/api/session";

import { customer, paged, tokens } from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import {
  start as renderAsActor,
  button,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";

it("cadastro normaliza nome e autentica após criar conta", async () => {
  const user = userEvent.setup();
  const spy = renderAsActor("/register", (m, p, b) => {
    if (p === "/auth/register") {
      expect(b).toEqual({
        name: customer.name,
        email: customer.email,
        password: "password123",
      });
      return customer;
    }
    if (p === "/auth/login") {
      expect(b).toEqual({ email: customer.email, password: "password123" });
      return tokens;
    }
    if (p === "/users/me") return customer;
    if (p === "/movies/") return paged([]);
    return unexpected(m, p);
  });
  await user.type(screen.getByLabelText("Nome"), ` ${customer.name} `);
  await user.type(screen.getByLabelText("E-mail"), customer.email);
  await user.type(screen.getByLabelText("Senha"), "password123");
  await user.click(button("Cadastrar"));
  expect(await screen.findByRole("link", { name: "Meu perfil" })).toBeVisible();
  expect(calls(spy, "/auth/register", "post")).toHaveLength(1);
  expect(calls(spy, "/auth/login", "post")).toHaveLength(1);
});

it("login rejeitado apresenta erro e permite nova tentativa", async () => {
  const user = userEvent.setup();
  renderAsActor("/login", (m, p) => {
    if (p === "/auth/login")
      throw httpError(401, { detail: "Credenciais inválidas" });
    return unexpected(m, p);
  });
  await user.type(screen.getByLabelText("E-mail"), customer.email);
  await user.type(screen.getByLabelText("Senha"), "wrongpassword");
  await user.click(button("Entrar"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Credenciais inválidas",
  );
  await waitFor(() => expect(button("Entrar")).toBeEnabled());
  expect(session.get()).toBeNull();
});

it("cadastro rejeitado não tenta autenticar", async () => {
  const user = userEvent.setup();
  const spy = renderAsActor("/register", (m, p) => {
    if (p === "/auth/register")
      throw httpError(409, { detail: "E-mail já cadastrado" });
    return unexpected(m, p);
  });
  await user.type(screen.getByLabelText("Nome"), customer.name);
  await user.type(screen.getByLabelText("E-mail"), customer.email);
  await user.type(screen.getByLabelText("Senha"), "password123");
  await user.click(button("Cadastrar"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "E-mail já cadastrado",
  );
  expect(calls(spy, "/auth/login", "post")).toHaveLength(0);
  expect(session.get()).toBeNull();
});
