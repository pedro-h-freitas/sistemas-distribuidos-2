import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { usersService } from "../services/usersService";
import type { UserChange } from "../types";

export function useUserChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (action: UserChange): Promise<unknown> => {
      switch (action.kind) {
        case "create":
          return usersService.create(action.data);
        case "update":
          return usersService.update(action.id, action.data);
        case "remove":
          return usersService.remove(action.id);
      }
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.users }),
        client.invalidateQueries({ queryKey: queryKeys.me }),
      ]);
    },
  });
}
