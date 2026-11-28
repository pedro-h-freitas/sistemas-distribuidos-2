import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { employee, movie } from "../../../helpers/fixtures";

import { start as renderApp } from "../../helpers/renderApp";

it("funcionário cria filme e abre detalhe", async () => {
  const user = userEvent.setup();
  renderApp(
    "/movies/new",
    (method, path, body) => {
      if (path === "/users/me") return employee;
      if (path === "/movies/" && method === "post") {
        expect(body).toEqual({
          title: "Matrix",
          description: null,
          genre: null,
          releaseDate: null,
          durationMinutes: null,
        });
        return movie;
      }
      if (path === "/movies/m1") return movie;
      if (path === "/movies/m1/copies") return [];
      throw new Error(path);
    },
    true,
  );
  await user.type(await screen.findByLabelText("Título"), "Matrix");
  await user.click(screen.getByRole("button", { name: "Salvar filme" }));
  expect(await screen.findByRole("heading", { name: "Matrix" })).toBeVisible();
});
