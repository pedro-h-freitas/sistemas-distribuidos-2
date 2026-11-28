import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { MovieCard } from "@/features/movies/components/MovieCard";
import { CopyStatusBadge } from "@/features/movies/components/CopyStatusBadge";
import type { CopyStatus } from "@/features/movies/types";
import { movie } from "../../../helpers/fixtures";
it("exibe metadados e link de detalhes", () => {
  render(
    <MemoryRouter>
      <MovieCard movie={movie} manage={false} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("heading", { name: movie.title })).toBeVisible();
  expect(screen.getByText("Ficção · 1999 · 136 min")).toBeVisible();
  expect(screen.getByRole("link", { name: "Ver detalhes" })).toHaveAttribute(
    "href",
    "/movies/m1",
  );
});
it("exibe fallback e link de gerenciamento", () => {
  render(
    <MemoryRouter>
      <MovieCard
        movie={{
          ...movie,
          genre: null,
          releaseDate: null,
          durationMinutes: null,
          description: null,
        }}
        manage
      />
    </MemoryRouter>,
  );
  expect(screen.getByText("Sem sinopse.")).toBeVisible();
  expect(screen.getByText("Sem informações adicionais")).toBeVisible();
  expect(
    screen.getByRole("link", { name: "Gerenciar / detalhes" }),
  ).toBeVisible();
});
it.each<[CopyStatus, string]>([
  ["available", "Disponível"],
  ["rented", "Alugada"],
  ["maintenance", "Manutenção"],
])("status %s", (status, label) => {
  render(<CopyStatusBadge status={status} />);
  expect(screen.getByText(label)).toHaveClass(status);
});
