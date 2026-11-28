import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { moviesService } from "../services/moviesService";
import type { MovieChange } from "../types";

export function useMovieChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (action: MovieChange): Promise<unknown> => {
      switch (action.kind) {
        case "removeMovie":
          return moviesService.remove(action.id);
        case "createCopies":
          return moviesService.createCopies(
            action.id,
            action.quantity,
            action.status,
          );
        case "updateCopy":
          return moviesService.updateCopy(action.id, action.status);
        case "removeCopy":
          return moviesService.removeCopy(action.id);
      }
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.copies }),
        client.invalidateQueries({ queryKey: queryKeys.movies }),
      ]);
    },
  });
}
