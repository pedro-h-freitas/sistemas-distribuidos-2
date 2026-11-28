import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { rentalsService } from "../services/rentalsService";

export function useCreateRental() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: rentalsService.create,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.rentals }),
        client.invalidateQueries({ queryKey: queryKeys.movies }),
        client.invalidateQueries({ queryKey: queryKeys.copies }),
      ]);
    },
  });
}
