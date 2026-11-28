import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";

import { authService } from "@/features/auth/services/authService";

import { useLogout } from "@/features/auth/hooks/useLogout";

it("logout chama serviço", async () => {
  const spy = vi.spyOn(authService, "logout").mockResolvedValue({
    data: undefined,
    status: 204,
    statusText: "No Content",
    headers: {},
    config: undefined!,
  });
  const { result } = renderHook(useLogout, testProviders());
  await act(async () => {
    await result.current.mutateAsync();
  });
  expect(spy).toHaveBeenCalledOnce();
});
