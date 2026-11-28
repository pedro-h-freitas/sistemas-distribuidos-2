import { screen } from "@testing-library/react";

import { expect, it } from "vitest";

import { customer } from "../../../helpers/fixtures";

import { start as renderApp } from "../../helpers/renderApp";

it("redireciona visitante de rota protegida", async () => {
  renderApp("/profile", () => {
    throw new Error("Requisição inesperada");
  });
  expect(
    await screen.findByRole("heading", { name: "Bem-vindo de volta" }),
  ).toBeVisible();
});

it("impede cliente de gerenciar usuários", async () => {
  renderApp(
    "/users",
    (_, path) => {
      if (path === "/users/me") return customer;
      throw new Error(path);
    },
    true,
  );
  expect(await screen.findByText(/Acesso não autorizado/)).toBeVisible();
});
