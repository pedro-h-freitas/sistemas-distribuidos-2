import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { rentalsService } from "../services/rentalsService";

export function useRental(rentalId: string) {
  return useQuery({
    queryKey: [...queryKeys.rentals, "detail", rentalId],
    queryFn: () => rentalsService.get(rentalId),
  });
}
