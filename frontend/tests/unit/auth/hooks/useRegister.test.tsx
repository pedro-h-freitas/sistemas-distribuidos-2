import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { customer } from "../../../helpers/fixtures";
import { authService } from "@/features/auth/services/authService";

import { useRegister } from "@/features/auth/hooks/useRegister";

const input = { name: "Ana", email: customer.email, password: "password123" };

it("cadastro envia dados", async () => {
  const spy = vi.spyOn(authService, "register").mockResolvedValue(customer);
  const { result } = renderHook(useRegister, testProviders());
  await act(async () => {
    await result.current.mutateAsync(input);
  });
  expect(spy.mock.calls[0][0]).toEqual(input);
});
