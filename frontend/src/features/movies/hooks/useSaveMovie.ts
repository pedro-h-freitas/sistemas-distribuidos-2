import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { moviesService } from "../services/moviesService";
import type { MovieInput } from "../types";

export function useSaveMovie(movieId?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: MovieInput) =>
      movieId
        ? moviesService.update(movieId, data)
        : moviesService.create(data),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.movies });
    },
  });
}
