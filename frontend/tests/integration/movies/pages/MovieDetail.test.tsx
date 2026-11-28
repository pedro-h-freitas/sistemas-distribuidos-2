import {
  start as renderAsActor,
  button,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";
import { screen, within, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import {
  customer,
  employee,
  movie,
  copy,
  rental,
  paged,
} from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import { start as renderApp } from "../../helpers/renderApp";

it("bloqueia novo aluguel quando já existe ativo", async () => {
  renderApp(
    "/movies/m1",
    (_, path) => {
      if (path === "/users/me") return customer;
      if (path === "/movies/m1") return movie;
      if (path === "/movies/m1/copies") return [copy];
      if (path === "/rentals/me/active") return rental;
      throw new Error(path);
    },
    true,
  );
  expect(
    await screen.findByText(/Você já possui um aluguel ativo/),
  ).toBeVisible();
  expect(
    await screen.findByRole("button", { name: "Adicionar ao carrinho" }),
  ).toBeDisabled();
});

it("visitante visualiza filme sem solicitar cópias protegidas", async () => {
  const spy = renderAsActor("/movies/m1", (m, p) =>
    p === "/movies/m1"
      ? {
          ...movie,
          description: null,
          genre: null,
          releaseDate: null,
          durationMinutes: null,
        }
      : unexpected(m, p),
  );
  expect(await screen.findByText("Sem sinopse cadastrada.")).toBeVisible();
  expect(screen.getByText("Detalhes do filme")).toBeVisible();
  expect(
    screen.getByRole("link", { name: /Entre para selecionar/ }),
  ).toHaveAttribute("href", "/login");
  expect(calls(spy, "/movies/m1/copies")).toHaveLength(0);
});

it("detalhe de filme inexistente apresenta erro", async () => {
  renderAsActor("/movies/m1", () => {
    throw httpError(404, { detail: "Filme inexistente" });
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Filme inexistente",
  );
});

it("funcionário edita todos os campos, cancela edição e valida título em branco", async () => {
  const user = userEvent.setup();
  let current = movie;
  const spy = renderAsActor(
    "/movies/m1",
    (m, p, b) => {
      if (p === "/movies/m1/copies") return [];
      if (p === "/movies/m1") {
        if (m === "patch") current = { ...current, ...(b as typeof movie) };
        return current;
      }
      return unexpected(m, p);
    },
    employee,
  );
  await user.click(await screen.findByRole("button", { name: "Editar" }));
  await user.click(button("Cancelar"));
  await user.click(button("Editar"));
  const title = screen.getByLabelText("Título", { exact: true });
  await user.clear(title);
  await user.type(title, "   ");
  await user.click(button("Salvar filme"));
  expect(await screen.findByText("Informe um título.")).toBeVisible();
  expect(calls(spy, "/movies/m1", "patch")).toHaveLength(0);
  await user.clear(title);
  await user.type(title, " Matrix revisitado ");
  fireEvent.change(screen.getByLabelText("Descrição"), {
    target: { value: " Nova sinopse " },
  });
  fireEvent.change(screen.getByLabelText("Gênero"), {
    target: { value: " Ação " },
  });
  fireEvent.change(screen.getByLabelText("Data de lançamento"), {
    target: { value: "2025-01-02" },
  });
  fireEvent.change(screen.getByLabelText("Duração (minutos)"), {
    target: { value: "120" },
  });
  await user.click(button("Salvar filme"));
  expect(
    await screen.findByRole("heading", { name: "Matrix revisitado" }),
  ).toBeVisible();
  expect(current).toMatchObject({
    title: "Matrix revisitado",
    description: "Nova sinopse",
    genre: "Ação",
    releaseDate: "2025-01-02",
    durationMinutes: 120,
  });
});

it("funcionário cria, altera e exclui cópia; cópia alugada fica bloqueada", async () => {
  const user = userEvent.setup();
  const rentedCopy = { ...copy, id: "c-rented", status: "rented" as const };
  let items = [copy, rentedCopy];
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const spy = renderAsActor(
    "/movies/m1",
    (m, p, b) => {
      if (p === "/movies/m1") return movie;
      if (p === "/movies/m1/copies") {
        if (m === "post") {
          expect(b).toEqual({ quantity: 2, status: "maintenance" });
          const added = ["c2", "c3"].map((id) => ({
            ...copy,
            id,
            status: "maintenance" as const,
          }));
          items = [...items, ...added];
          return added;
        }
        return [...items];
      }
      if (p === "/copies/c1" && m === "patch") {
        items = items.map((c) =>
          c.id === "c1" ? { ...c, ...(b as typeof copy) } : c,
        );
        return items[0];
      }
      if (p === "/copies/c1" && m === "delete") {
        items = items.filter((c) => c.id !== "c1");
        return null;
      }
      return unexpected(m, p);
    },
    employee,
  );
  const row = await screen.findByRole("row", { name: /c-rented/ });
  expect(
    within(row).getByRole("button", { name: "Disponibilizar" }),
  ).toBeDisabled();
  expect(within(row).getByRole("button", { name: "Excluir" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Quantidade"), {
    target: { value: "2" },
  });
  await user.selectOptions(screen.getByLabelText("Status"), "maintenance");
  await user.click(button("Adicionar cópias"));
  expect(await screen.findByText("c3")).toBeVisible();
  const available = () => within(screen.getByRole("row", { name: /\bc1\b/ }));
  await user.click(available().getByRole("button", { name: "Manutenção" }));
  await waitFor(() =>
    expect(
      available().getByRole("button", { name: "Disponibilizar" }),
    ).toBeEnabled(),
  );
  await user.click(available().getByRole("button", { name: "Disponibilizar" }));
  await waitFor(() =>
    expect(
      available().getByRole("button", { name: "Manutenção" }),
    ).toBeEnabled(),
  );
  await user.click(available().getByRole("button", { name: "Excluir" }));
  expect(calls(spy, "/copies/c1", "delete")).toHaveLength(0);
  confirm.mockReturnValue(true);
  await user.click(available().getByRole("button", { name: "Excluir" }));
  await waitFor(() =>
    expect(screen.queryByText("c1", { exact: true })).not.toBeInTheDocument(),
  );
});

it("exclusão de filme respeita cancelamento e retorna ao gerenciamento", async () => {
  const user = userEvent.setup();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const spy = renderAsActor(
    "/movies/m1",
    (m, p) => {
      if (p === "/movies/m1") return m === "delete" ? null : movie;
      if (p === "/movies/m1/copies") return [];
      if (p === "/movies/") return paged([]);
      return unexpected(m, p);
    },
    employee,
  );
  await user.click(await screen.findByRole("button", { name: "Excluir" }));
  expect(calls(spy, "/movies/m1", "delete")).toHaveLength(0);
  confirm.mockReturnValue(true);
  await user.click(button("Excluir"));
  expect(
    await screen.findByRole("heading", { name: "Gerenciar filmes" }),
  ).toBeVisible();
  expect(calls(spy, "/movies/m1", "delete")).toHaveLength(1);
});

it("falha ao consultar aluguel ativo impede seleção de cópia", async () => {
  renderAsActor(
    "/movies/m1",
    (m, p) => {
      if (p === "/movies/m1") return movie;
      if (p === "/movies/m1/copies") return [copy];
      if (p === "/rentals/me/active")
        throw httpError(503, { detail: "Falha ao consultar aluguel" });
      return unexpected(m, p);
    },
    customer,
  );
  expect(await screen.findByText("Falha ao consultar aluguel")).toBeVisible();
  expect(button("Adicionar ao carrinho")).toBeDisabled();
});
