import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { moviesService } from "../services/moviesService";

export function useMovie(movieId: string) {
  return useQuery({
    queryKey: [...queryKeys.movies, "detail", movieId],
    queryFn: () => moviesService.get(movieId),
  });
}
