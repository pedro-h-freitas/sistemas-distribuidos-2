import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { movie, paged } from "../../../helpers/fixtures";

import { moviesService } from "@/features/movies/services/moviesService";

import { useMovies } from "@/features/movies/hooks/useMovies";

it("filtra e normaliza consulta de filmes", async () => {
  const spy = vi.spyOn(moviesService, "list").mockResolvedValue(paged([movie]));
  const { result } = renderHook(
    () => useMovies(2, " Matrix ", " Ficção ", false),
    testProviders(),
  );
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual(paged([movie]));
  expect(spy).toHaveBeenCalledWith(2, "Matrix", "Ficção", undefined);
});
