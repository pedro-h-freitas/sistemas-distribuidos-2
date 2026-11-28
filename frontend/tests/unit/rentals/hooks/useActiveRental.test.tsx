import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";

import { rentalsService } from "@/features/rentals/services/rentalsService";

import { useActiveRental } from "@/features/rentals/hooks/useActiveRental";

it("consulta aluguel ativo somente com usuário", async () => {
  const spy = vi.spyOn(rentalsService, "active").mockResolvedValue(null);
  const { result, rerender } = renderHook(
    ({ id }) => useActiveRental(id || undefined),
    { ...testProviders(), initialProps: { id: "" } },
  );
  expect(spy).not.toHaveBeenCalled();
  rerender({ id: "u1" });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toBeNull();
});
