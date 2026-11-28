import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { queryClient } from "@/lib/api/query-client";
import { customer, employee, rental, paged } from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import {
  start as renderAsActor,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";

it("funcionário filtra histórico e consulta nome do cliente", async () => {
  const user = userEvent.setup();
  const spy = renderAsActor(
    "/rentals",
    (m, p) => {
      if (p === "/rentals/") return paged([rental]);
      if (p === "/users/u1") return customer;
      if (p === "/rentals/r1") return rental;
      return unexpected(m, p);
    },
    employee,
  );
  await screen.findByTitle(customer.id);
  await waitFor(() =>
    expect(screen.getByTitle(customer.id)).toHaveTextContent(customer.name),
  );
  await user.selectOptions(screen.getByLabelText("Status"), "active");
  await waitFor(() =>
    expect(calls(spy, "/rentals/").at(-1)?.params).toMatchObject({
      status: "active",
      page: 1,
    }),
  );
  await user.click(await screen.findByRole("link", { name: "Ver detalhes" }));
  expect(
    await screen.findByRole("heading", { name: "Detalhes do aluguel" }),
  ).toBeVisible();
  await waitFor(() =>
    expect(screen.getByTitle(customer.id)).toHaveTextContent(customer.name),
  );
});

it("histórico mantém identificador quando cliente não pode ser consultado", async () => {
  renderAsActor(
    "/rentals",
    (m, p) => {
      if (p === "/rentals/") return paged([rental]);
      if (p === "/users/u1")
        throw httpError(404, { detail: "Usuário não encontrado" });
      return unexpected(m, p);
    },
    employee,
  );
  await screen.findByTitle(customer.id);
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  expect(screen.getByTitle(customer.id)).toHaveTextContent(customer.id);
});

it("histórico vazio apresenta estado vazio", async () => {
  renderAsActor(
    "/rentals",
    (m, p) => (p === "/rentals/me" ? paged([]) : unexpected(m, p)),
    customer,
  );
  expect(await screen.findByText("Nenhum aluguel encontrado.")).toBeVisible();
});
