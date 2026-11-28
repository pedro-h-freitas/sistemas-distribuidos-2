import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { rental } from "../../../helpers/fixtures";

import { rentalsService } from "@/features/rentals/services/rentalsService";

import { useRental } from "@/features/rentals/hooks/useRental";

it("consulta aluguel por ID", async () => {
  const spy = vi.spyOn(rentalsService, "get").mockResolvedValue(rental);
  const { result } = renderHook(() => useRental("r1"), testProviders());
  await waitFor(() => expect(result.current.data).toEqual(rental));
  expect(spy).toHaveBeenCalledWith("r1");
});
