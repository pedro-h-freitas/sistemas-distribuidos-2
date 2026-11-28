import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { rental } from "../../../helpers/fixtures";

import { rentalsService } from "@/features/rentals/services/rentalsService";

import { useCreateRental } from "@/features/rentals/hooks/useCreateRental";

import { queryKeys } from "@/lib/api/query-keys";

it("cria aluguel e invalida dados relacionados", async () => {
  const spy = vi.spyOn(rentalsService, "create").mockResolvedValue(rental);
  const providers = testProviders();
  const invalidate = vi.spyOn(providers.client, "invalidateQueries");
  const { result } = renderHook(useCreateRental, providers);
  await act(async () => {
    await result.current.mutateAsync(["c1"]);
  });
  expect(spy).toHaveBeenCalledExactlyOnceWith(
    ["c1"],
    expect.objectContaining({
      client: providers.client,
    }),
  );
  for (const queryKey of [
    queryKeys.rentals,
    queryKeys.movies,
    queryKeys.copies,
  ])
    expect(invalidate).toHaveBeenCalledWith({ queryKey });
});
