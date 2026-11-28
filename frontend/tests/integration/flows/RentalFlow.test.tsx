import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { customer, movie, copy, rental, paged } from "../../helpers/fixtures";

import { start as renderApp } from "../helpers/renderApp";

it("cliente seleciona cópia, confirma aluguel e visualiza detalhe", async () => {
  const user = userEvent.setup();
  let created = false;
  renderApp(
    "/movies/m1",
    (method, path, body) => {
      if (path === "/users/me") return customer;
      if (path === "/movies/m1") return movie;
      if (path === "/movies/m1/copies") return [copy];
      if (path === "/rentals/me/active") return created ? rental : null;
      if (path === "/rentals/" && method === "post") {
        expect(body).toEqual({ copyIds: [copy.id] });
        created = true;
        return rental;
      }
      if (path === "/rentals/r1") return rental;
      throw new Error(path);
    },
    true,
  );
  const add = await screen.findByRole("button", {
    name: "Adicionar ao carrinho",
  });
  await waitFor(() => expect(add).toBeEnabled());
  await user.click(add);
  await user.click(screen.getByRole("link", { name: "Ver carrinho (1)" }));
  const confirm = await screen.findByRole("button", {
    name: /Confirmar aluguel/,
  });
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(
    await screen.findByRole("heading", { name: "Detalhes do aluguel" }),
  ).toBeVisible();
  expect(created).toBe(true);
});

it("exibe histórico do cliente e registra devolução", async () => {
  const user = userEvent.setup();
  let current = rental;
  const confirmation = vi.spyOn(window, "confirm").mockReturnValue(true);
  renderApp(
    "/rentals",
    (method, path) => {
      if (path === "/users/me") return customer;
      if (path === "/rentals/me") return paged([current]);
      if (path === "/rentals/r1") return current;
      if (path === "/rentals/r1/return" && method === "post") {
        current = { ...current, returnedAt: current.rentedAt };
        return current;
      }
      throw new Error(path);
    },
    true,
  );
  await user.click(await screen.findByRole("link", { name: "Ver detalhes" }));
  await user.click(
    await screen.findByRole("button", { name: "Registrar devolução" }),
  );
  expect(confirmation).toHaveBeenCalledOnce();
  expect(await screen.findByText("Devolvido", { exact: true })).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Registrar devolução" }),
  ).not.toBeInTheDocument();
});
