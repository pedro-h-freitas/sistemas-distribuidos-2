import {
  start as renderAsActor,
  button,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { customer, movie, copy, paged } from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import { start as renderApp } from "../../helpers/renderApp";

it("exibe carrinho vazio e permite retornar ao catálogo", async () => {
  const user = userEvent.setup();
  renderApp(
    "/cart",
    (_, path) => {
      if (path === "/users/me") return customer;
      if (path === "/rentals/me/active") return null;
      if (path === "/movies/") return paged([]);
      throw new Error(path);
    },
    true,
  );
  await user.click(
    await screen.findByRole("link", { name: "Explorar catálogo" }),
  );
  expect(
    await screen.findByRole("heading", { name: "Catálogo de filmes" }),
  ).toBeVisible();
});

it("cliente remove seleção pelo detalhe e pelo carrinho", async () => {
  const user = userEvent.setup();
  renderAsActor(
    "/movies/m1",
    (m, p) => {
      if (p === "/movies/m1") return movie;
      if (p === "/movies/m1/copies") return [copy];
      if (p === "/rentals/me/active") return null;
      return unexpected(m, p);
    },
    customer,
  );
  const add = await screen.findByRole("button", {
    name: "Adicionar ao carrinho",
  });
  await waitFor(() => expect(add).toBeEnabled());
  await user.click(add);
  await user.click(button("Remover do carrinho"));
  await user.click(button("Adicionar ao carrinho"));
  await user.click(screen.getByRole("link", { name: "Ver carrinho (1)" }));
  await user.click(await screen.findByRole("button", { name: "Remover" }));
  expect(await screen.findByText(/Seu carrinho está vazio/)).toBeVisible();
});

it("carrinho conserva seleção quando criação do aluguel falha e permite limpar", async () => {
  const user = userEvent.setup();
  const spy = renderAsActor(
    "/movies/m1",
    (m, p) => {
      if (p === "/movies/m1") return movie;
      if (p === "/movies/m1/copies") return [copy];
      if (p === "/rentals/me/active") return null;
      if (p === "/rentals/" && m === "post")
        throw httpError(409, { detail: "Cópia indisponível" });
      return unexpected(m, p);
    },
    customer,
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
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cópia indisponível",
  );
  expect(screen.getByText(copy.id, { exact: true })).toBeVisible();
  expect(calls(spy, "/rentals/", "post")).toHaveLength(1);
  await waitFor(() => expect(button("Limpar carrinho")).toBeEnabled());
  await user.click(button("Limpar carrinho"));
  expect(await screen.findByText(/Seu carrinho está vazio/)).toBeVisible();
});
