import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { customer, rental } from "../../../helpers/fixtures";
import { httpError } from "../../../helpers/http";
import {
  start as renderAsActor,
  button,
  calls,
  unexpected,
} from "../../helpers/renderAsActor";

it("cancelamento de devolução não chama API; erro de devolução permanece visível", async () => {
  const user = userEvent.setup();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const spy = renderAsActor(
    "/rentals/r1",
    (m, p) => {
      if (p === "/rentals/r1") return rental;
      if (p === "/rentals/r1/return")
        throw httpError(409, { detail: "Não foi possível devolver" });
      return unexpected(m, p);
    },
    customer,
  );
  await user.click(
    await screen.findByRole("button", { name: "Registrar devolução" }),
  );
  expect(calls(spy, "/rentals/r1/return", "post")).toHaveLength(0);
  confirm.mockReturnValue(true);
  await user.click(button("Registrar devolução"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Não foi possível devolver",
  );
  await waitFor(() => expect(button("Registrar devolução")).toBeEnabled());
});

it("falha de consulta de aluguel apresenta erro", async () => {
  renderAsActor(
    "/rentals/r1",
    (m, p) => {
      if (p === "/rentals/r1")
        throw httpError(404, { detail: "Aluguel inexistente" });
      return unexpected(m, p);
    },
    customer,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Aluguel inexistente",
  );
});
