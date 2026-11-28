import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { testProviders } from "../../../helpers/render";

import { usersService } from "@/features/users/services/usersService";

import { useUsers } from "@/features/users/hooks/useUsers";

it("lista usuários e propaga erro", async () => {
  const spy = vi
    .spyOn(usersService, "list")
    .mockRejectedValue(new Error("Falha"));
  const { result } = renderHook(() => useUsers(2), testProviders());
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(spy).toHaveBeenCalledWith(2);
  expect(result.current.error?.message).toBe("Falha");
});
