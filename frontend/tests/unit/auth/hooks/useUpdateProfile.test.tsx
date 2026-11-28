import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { customer } from "../../../helpers/fixtures";
import { authService } from "@/features/auth/services/authService";

import { useUpdateProfile } from "@/features/auth/hooks/useUpdateProfile";

import { queryKeys } from "@/lib/api/query-keys";
const input = { name: "Ana", email: customer.email, password: "password123" };

it("atualiza perfil no cache", async () => {
  vi.spyOn(authService, "update").mockResolvedValue(customer);
  const providers = testProviders();
  const invalidate = vi.spyOn(providers.client, "invalidateQueries");
  const { result } = renderHook(useUpdateProfile, providers);
  await act(async () => {
    await result.current.mutateAsync(input);
  });
  expect(providers.client.getQueryData(queryKeys.me)).toEqual(customer);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.users });
});
