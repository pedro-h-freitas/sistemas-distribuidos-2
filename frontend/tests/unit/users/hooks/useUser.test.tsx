import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";
import { customer } from "../../../helpers/fixtures";

import { usersService } from "@/features/users/services/usersService";

import { useUser } from "@/features/users/hooks/useUser";

it("consulta usuário", async () => {
  const spy = vi.spyOn(usersService, "get").mockResolvedValue(customer);
  const { result } = renderHook(() => useUser("u1"), testProviders());
  await waitFor(() => expect(result.current.data).toEqual(customer));
  expect(spy).toHaveBeenCalledWith("u1");
});
