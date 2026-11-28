import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { copy } from "../../../helpers/fixtures";

import { moviesService } from "@/features/movies/services/moviesService";

import { useMovieCopies } from "@/features/movies/hooks/useMovieCopies";

it("consulta cópias apenas com papel definido", async () => {
  const spy = vi.spyOn(moviesService, "copies").mockResolvedValue([copy]);
  const { result, rerender } = renderHook(
    ({ enabled }) => useMovieCopies("m1", enabled ? "CUSTOMER" : undefined),
    { ...testProviders(), initialProps: { enabled: false } },
  );
  expect(spy).not.toHaveBeenCalled();
  rerender({ enabled: true });
  await waitFor(() => expect(result.current.data).toEqual([copy]));
  expect(spy).toHaveBeenCalledWith("m1");
});
