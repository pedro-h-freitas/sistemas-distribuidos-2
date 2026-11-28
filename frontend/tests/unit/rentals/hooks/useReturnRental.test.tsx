import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { rental } from "../../../helpers/fixtures";

import { rentalsService } from "@/features/rentals/services/rentalsService";

import { useReturnRental } from "@/features/rentals/hooks/useReturnRental";

import { queryKeys } from "@/lib/api/query-keys";

it("devolve aluguel e atualiza detalhe", async () => {
  const returned = { ...rental, returnedAt: rental.rentedAt };
  const spy = vi.spyOn(rentalsService, "return").mockResolvedValue(returned);
  const providers = testProviders();
  const { result } = renderHook(() => useReturnRental("r1"), providers);
  await act(async () => {
    await result.current.mutateAsync();
  });
  expect(spy).toHaveBeenCalledWith("r1");
  expect(
    providers.client.getQueryData([...queryKeys.rentals, "detail", "r1"]),
  ).toEqual(returned);
});
