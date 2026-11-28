import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { authService } from "../services/authService";

export function useCurrentUser(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: authService.me,
    enabled,
    retry: false,
  });
}
