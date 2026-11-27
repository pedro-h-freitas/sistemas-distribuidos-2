import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { rentalsService } from "../services/rentalsService";

export function useReturnRental(rentalId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => rentalsService.return(rentalId),
    onSuccess: async (data) => {
      client.setQueryData([...queryKeys.rentals, "detail", rentalId], data);
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.rentals }),
        client.invalidateQueries({ queryKey: queryKeys.movies }),
        client.invalidateQueries({ queryKey: queryKeys.copies }),
      ]);
    },
  });
}
