import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { movie } from "../../../helpers/fixtures";

import { moviesService } from "@/features/movies/services/moviesService";

import { useMovie } from "@/features/movies/hooks/useMovie";

it("consulta detalhes de filme", async () => {
  const spy = vi.spyOn(moviesService, "get").mockResolvedValue(movie);
  const { result } = renderHook(() => useMovie("m1"), testProviders());
  await waitFor(() => expect(result.current.data).toEqual(movie));
  expect(spy).toHaveBeenCalledWith("m1");
});
