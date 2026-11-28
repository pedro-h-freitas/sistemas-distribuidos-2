import {
  start as renderAsActor,
  button,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { movie, paged } from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import { start as renderApp } from "../../helpers/renderApp";

it("exibe carregamento e catálogo retornado pela API", async () => {
  let resolve!: (value: unknown) => void;
  const pending = new Promise((r) => {
    resolve = r;
  });
  renderApp("/", () => pending);
  expect(screen.getByRole("status")).toHaveTextContent("Carregando");
  resolve(paged([movie]));
  expect(
    await screen.findByRole("heading", { name: movie.title }),
  ).toBeVisible();
});

it("exibe catálogo vazio", async () => {
  renderApp("/", () => paged([]));
  expect(await screen.findByText("Nenhum filme encontrado.")).toBeVisible();
});

it("exibe erro HTTP", async () => {
  renderApp("/", () => {
    throw httpError(503, { detail: "Serviço indisponível" });
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Serviço indisponível",
  );
});

it("catálogo aplica filtros e reinicia paginação", async () => {
  const user = userEvent.setup();
  const spy = renderAsActor("/", (m, p) =>
    p === "/movies/" ? { ...paged([movie]), total: 41 } : unexpected(m, p),
  );
  await screen.findByRole("heading", { name: movie.title });
  await waitFor(() => expect(button("Próxima")).toBeEnabled());
  await user.click(button("Próxima"));
  await waitFor(() =>
    expect(calls(spy, "/movies/").at(-1)?.params).toMatchObject({
      page: 2,
      available: true,
    }),
  );
  await user.type(screen.getByLabelText("Buscar título"), "Matrix");
  await user.type(screen.getByLabelText("Gênero"), "Ficção");
  const available = screen.getByRole("checkbox", {
    name: "Somente disponíveis",
  });
  expect(available).toBeChecked();
  await user.click(available);
  expect(available).not.toBeChecked();
  await waitFor(() =>
    expect(calls(spy, "/movies/").at(-1)?.params).toMatchObject({
      page: 1,
      search: "Matrix",
      genre: "Ficção",
      available: undefined,
    }),
  );
  await waitFor(() => expect(button("Próxima")).toBeEnabled());
  await user.click(button("Próxima"));
  await waitFor(() => expect(button("Anterior")).toBeEnabled());
  await waitFor(() =>
    expect(calls(spy, "/movies/").at(-1)?.params).toMatchObject({
      page: 2,
      search: "Matrix",
      genre: "Ficção",
      available: undefined,
    }),
  );
  await user.click(button("Anterior"));
  await waitFor(() => expect(button("Anterior")).toBeDisabled());
});
