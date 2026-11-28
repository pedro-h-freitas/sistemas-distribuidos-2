import {
  start as renderAsActor,
  button,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";
import { screen, within, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { customer, employee, paged } from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import { start as renderApp } from "../../helpers/renderApp";

it("funcionário cadastra outro funcionário pela página de usuários", async () => {
  const user = userEvent.setup();
  const createdEmployee = {
    ...employee,
    id: "u3",
    email: "novo@example.com",
    name: "Novo Funcionário",
  };
  const items = [employee];
  renderApp(
    "/users",
    (method, path, body) => {
      if (path === "/users/me") return employee;
      if (path === "/users/" && method === "get") return paged([...items]);
      if (path === "/users/employees" && method === "post") {
        expect(body).toEqual({
          name: createdEmployee.name,
          email: createdEmployee.email,
          password: "password123",
        });
        items.push(createdEmployee);
        return createdEmployee;
      }
      throw new Error(`${method} ${path}`);
    },
    true,
  );
  await user.click(
    await screen.findByRole("button", { name: /Novo funcionário/ }),
  );
  await user.type(screen.getByLabelText("Nome"), createdEmployee.name);
  await user.type(screen.getByLabelText("E-mail"), createdEmployee.email);
  await user.type(screen.getByLabelText("Senha"), "password123");
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText(createdEmployee.email)).toBeVisible();
});

it("funcionário edita usuário, cancela e desativa; protege a própria conta", async () => {
  const user = userEvent.setup();
  const inactive = {
    ...customer,
    id: "u3",
    email: "inactive@example.com",
    deletedAt: customer.createdAt,
  };
  let items = [
    { ...employee, email: "employee@example.com" },
    customer,
    inactive,
  ];
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const spy = renderAsActor(
    "/users",
    (m, p, b) => {
      if (p === "/users/") return paged([...items]);
      if (p === "/users/u1" && m === "patch") {
        items = items.map((x) =>
          x.id === customer.id ? { ...x, ...(b as typeof customer) } : x,
        );
        return items[1];
      }
      if (p === "/users/u1" && m === "delete") {
        items = items.filter((x) => x.id !== customer.id);
        return null;
      }
      return unexpected(m, p);
    },
    { ...employee, email: "employee@example.com" },
  );
  const own = within(
    await screen.findByRole("row", { name: /Funcionário Ativo/ }),
  );
  expect(own.getByRole("button", { name: "Desativar" })).toBeDisabled();
  const disabled = within(
    screen.getByRole("row", { name: /inactive@example.com/ }),
  );
  expect(disabled.getByRole("button", { name: "Editar" })).toBeDisabled();
  expect(disabled.getByRole("button", { name: "Desativar" })).toBeDisabled();
  const target = () =>
    within(screen.getByRole("row", { name: /Cliente Ativo/ }));
  await user.click(target().getByRole("button", { name: "Editar" }));
  await user.click(button("Cancelar"));
  await user.click(target().getByRole("button", { name: "Editar" }));
  fireEvent.change(screen.getByLabelText("Nome"), {
    target: { value: "Cliente revisado" },
  });
  await user.click(button("Salvar"));
  expect(await screen.findByText("Cliente revisado")).toBeVisible();
  await waitFor(() =>
    expect(target().getByRole("button", { name: "Desativar" })).toBeEnabled(),
  );
  await user.click(target().getByRole("button", { name: "Desativar" }));
  expect(calls(spy, "/users/u1", "delete")).toHaveLength(0);
  confirm.mockReturnValue(true);
  await user.click(target().getByRole("button", { name: "Desativar" }));
  await waitFor(() =>
    expect(screen.queryByText("Cliente revisado")).not.toBeInTheDocument(),
  );
});

it("lista de usuários vazia apresenta estado vazio", async () => {
  renderAsActor(
    "/users",
    (m, p) => (p === "/users/" ? paged([]) : unexpected(m, p)),
    employee,
  );
  expect(await screen.findByText("Nenhum usuário encontrado.")).toBeVisible();
});

it("falha ao consultar usuários apresenta erro", async () => {
  renderAsActor(
    "/users",
    (m, p) => {
      if (p === "/users/")
        throw httpError(503, { detail: "Usuários indisponíveis" });
      return unexpected(m, p);
    },
    employee,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Usuários indisponíveis",
  );
});
