import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { customer, tokens } from "../../../helpers/fixtures";
import { authService } from "@/features/auth/services/authService";

import { useLogin } from "@/features/auth/hooks/useLogin";

const input = { name: "Ana", email: customer.email, password: "password123" };

it("login envia credenciais", async () => {
  const spy = vi.spyOn(authService, "login").mockResolvedValue(tokens);
  const { result } = renderHook(useLogin, testProviders());
  await act(async () => {
    expect(await result.current.mutateAsync(input)).toEqual(tokens);
  });
  expect(spy).toHaveBeenCalledWith(input.email, input.password);
});
