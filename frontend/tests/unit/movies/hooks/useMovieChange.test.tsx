import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { copy } from "../../../helpers/fixtures";

import { moviesService } from "@/features/movies/services/moviesService";

import { useMovieChange } from "@/features/movies/hooks/useMovieChange";

it("despacha alterações de filme e cópias", async () => {
  const remove = vi.spyOn(moviesService, "remove").mockResolvedValue({
    data: undefined,
    status: 204,
    statusText: "No Content",
    headers: {},
    config: undefined!,
  });
  const create = vi
    .spyOn(moviesService, "createCopies")
    .mockResolvedValue([copy]);
  const update = vi.spyOn(moviesService, "updateCopy").mockResolvedValue(copy);
  const removeCopy = vi.spyOn(moviesService, "removeCopy").mockResolvedValue({
    data: undefined,
    status: 204,
    statusText: "No Content",
    headers: {},
    config: undefined!,
  });
  const { result } = renderHook(useMovieChange, testProviders());
  await act(async () => {
    await result.current.mutateAsync({
      kind: "createCopies",
      id: "m1",
      quantity: 2,
      status: "available",
    });
    await result.current.mutateAsync({
      kind: "updateCopy",
      id: "c1",
      status: "maintenance",
    });
    await result.current.mutateAsync({ kind: "removeCopy", id: "c1" });
    await result.current.mutateAsync({ kind: "removeMovie", id: "m1" });
  });
  expect(create).toHaveBeenCalledWith("m1", 2, "available");
  expect(update).toHaveBeenCalledWith("c1", "maintenance");
  expect(removeCopy).toHaveBeenCalledWith("c1");
  expect(remove).toHaveBeenCalledWith("m1");
});
