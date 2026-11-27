import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { rentalsService } from "../services/rentalsService";

export function useRentals(
  employee: boolean,
  userId: string | undefined,
  page: number,
  status: string,
) {
  return useQuery({
    queryKey: [...queryKeys.rentals, "list", userId, page, status],
    queryFn: () => rentalsService.list(employee, page, status),
  });
}
