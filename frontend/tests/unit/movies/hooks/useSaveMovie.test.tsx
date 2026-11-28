import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { movie } from "../../../helpers/fixtures";

import { moviesService } from "@/features/movies/services/moviesService";

import { useSaveMovie } from "@/features/movies/hooks/useSaveMovie";

import { queryKeys } from "@/lib/api/query-keys";

it("cria ou edita filme e invalida catálogo", async () => {
  const create = vi.spyOn(moviesService, "create").mockResolvedValue(movie);
  const update = vi.spyOn(moviesService, "update").mockResolvedValue(movie);
  const providers = testProviders();
  const invalidate = vi.spyOn(providers.client, "invalidateQueries");
  const { result, rerender } = renderHook(
    ({ id }) => useSaveMovie(id || undefined),
    { ...providers, initialProps: { id: "" } },
  );
  await act(async () => {
    await result.current.mutateAsync(movie);
  });
  expect(create).toHaveBeenCalledWith(movie);
  rerender({ id: "m1" });
  await act(async () => {
    await result.current.mutateAsync(movie);
  });
  expect(update).toHaveBeenCalledWith("m1", movie);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.movies });
});
