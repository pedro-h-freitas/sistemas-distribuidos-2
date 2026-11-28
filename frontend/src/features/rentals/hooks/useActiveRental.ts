import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { rentalsService } from "../services/rentalsService";

export function useActiveRental(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.rentals, "active", userId],
    queryFn: rentalsService.active,
    enabled: enabled && !!userId,
  });
}
