import { screen } from "@testing-library/react";

import { expect, it } from "vitest";

import { start as renderApp } from "../helpers/renderApp";

it("exibe rota desconhecida", async () => {
  renderApp("/rota-inexistente", () => {
    throw new Error("Unexpected request");
  });
  expect(await screen.findByText(/Página não encontrada/)).toBeVisible();
});
