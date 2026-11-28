import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { usersService } from "../services/usersService";

export function useUsers(page: number) {
  return useQuery({
    queryKey: [...queryKeys.users, "list", page],
    queryFn: () => usersService.list(page),
  });
}
