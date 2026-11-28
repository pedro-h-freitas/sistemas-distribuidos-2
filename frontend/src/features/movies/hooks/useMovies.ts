import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { moviesService } from "../services/moviesService";

export function useMovies(
  page: number,
  search: string,
  genre: string,
  onlyAvailable: boolean,
) {
  return useQuery({
    queryKey: [...queryKeys.movies, page, search, genre, onlyAvailable],
    queryFn: () =>
      moviesService.list(
        page,
        search.trim(),
        genre.trim(),
        onlyAvailable || undefined,
      ),
  });
}
