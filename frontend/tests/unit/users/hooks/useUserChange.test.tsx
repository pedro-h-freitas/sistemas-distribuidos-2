import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { customer } from "../../../helpers/fixtures";

import { usersService } from "@/features/users/services/usersService";

import { useUserChange } from "@/features/users/hooks/useUserChange";

const input = { name: "Ana", email: customer.email, password: "password123" };

it("despacha CRUD de usuários", async () => {
  const create = vi.spyOn(usersService, "create").mockResolvedValue(customer);
  const update = vi.spyOn(usersService, "update").mockResolvedValue(customer);
  const remove = vi.spyOn(usersService, "remove").mockResolvedValue({
    data: undefined,
    status: 204,
    statusText: "No Content",
    headers: {},
    config: undefined!,
  });
  const { result } = renderHook(useUserChange, testProviders());
  await act(async () => {
    await result.current.mutateAsync({ kind: "create", data: input });
    await result.current.mutateAsync({ kind: "update", id: "u1", data: input });
    await result.current.mutateAsync({ kind: "remove", id: "u1" });
  });
  expect(create).toHaveBeenCalledWith(input);
  expect(update).toHaveBeenCalledWith("u1", input);
  expect(remove).toHaveBeenCalledWith("u1");
});
