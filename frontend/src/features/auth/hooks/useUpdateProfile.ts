import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { authService } from "../services/authService";

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: authService.update,
    onSuccess: async (data) => {
      client.setQueryData(queryKeys.me, data);
      await client.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
}
