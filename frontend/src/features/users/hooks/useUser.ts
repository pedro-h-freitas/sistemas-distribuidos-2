import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { usersService } from "../services/usersService";

export function useUser(id: string) {
  return useQuery({
    queryKey: [...queryKeys.users, "detail", id],
    queryFn: () => usersService.get(id),
    retry: false,
  });
}
