import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { rental, paged } from "../../../helpers/fixtures";

import { rentalsService } from "@/features/rentals/services/rentalsService";

import { useRentals } from "@/features/rentals/hooks/useRentals";

it("lista aluguéis do funcionário", async () => {
  const spy = vi
    .spyOn(rentalsService, "list")
    .mockResolvedValue(paged([rental]));
  const { result } = renderHook(
    () => useRentals(true, "u2", 2, "active"),
    testProviders(),
  );
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(spy).toHaveBeenCalledWith(true, 2, "active");
});
