import { screen } from "@testing-library/react";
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

it("logout limpa sessão mesmo quando API retorna erro", async () => {
  const user = userEvent.setup();
  const spy = renderAsActor(
    "/",
    (m, p) => {
      if (p === "/movies/") return paged([]);
      if (p === "/auth/logout")
        throw httpError(503, { detail: "Falha ao encerrar sessão" });
      return unexpected(m, p);
    },
    customer,
  );
  await user.click(await screen.findByRole("button", { name: "Sair" }));
  expect(await screen.findByRole("link", { name: "Entrar" })).toBeVisible();
  expect(calls(spy, "/auth/logout", "post")).toHaveLength(1);
  expect(session.get()).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Sair" }),
  ).not.toBeInTheDocument();
});

it("falha de perfil permite tentar novamente e recuperar sessão", async () => {
  const user = userEvent.setup();
  let attempts = 0;
  session.set(tokens);
  renderAsActor("/profile", (m, p) => {
    if (p === "/users/me") {
      if (++attempts === 1)
        throw httpError(503, { detail: "Perfil indisponível" });
      return customer;
    }
    return unexpected(m, p);
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Perfil indisponível",
  );
  await user.click(button("Tentar novamente"));
  expect(await screen.findByLabelText("Nome")).toHaveValue(customer.name);
  expect(attempts).toBe(2);
});

it("sessão com perfil indisponível pode ser encerrada", async () => {
  const user = userEvent.setup();
  session.set(tokens);
  renderAsActor("/", (m, p) => {
    if (p === "/users/me")
      throw httpError(503, { detail: "Perfil indisponível" });
    if (p === "/auth/logout") return null;
    if (p === "/movies/") return paged([]);
    return unexpected(m, p);
  });
  await user.click(
    await screen.findByRole("button", { name: "Encerrar sessão" }),
  );
  expect(
    await screen.findByRole("heading", { name: "Catálogo de filmes" }),
  ).toBeVisible();
  expect(session.get()).toBeNull();
});
