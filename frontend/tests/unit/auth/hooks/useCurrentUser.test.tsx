import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { customer } from "../../../helpers/fixtures";
import { authService } from "@/features/auth/services/authService";

import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";

it("consulta perfil somente quando habilitado", async () => {
  const spy = vi.spyOn(authService, "me").mockResolvedValue(customer);
  const { result, rerender } = renderHook(
    ({ enabled }) => useCurrentUser(enabled),
    { ...testProviders(), initialProps: { enabled: false } },
  );
  expect(spy).not.toHaveBeenCalled();
  rerender({ enabled: true });
  await waitFor(() => expect(result.current.data).toEqual(customer));
});
