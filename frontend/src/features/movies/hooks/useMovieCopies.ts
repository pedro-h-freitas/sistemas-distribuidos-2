import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";

import { moviesService } from "../services/moviesService";
import type { Role } from "../../users/types";

export function useMovieCopies(movieId: string, role: Role | undefined) {
  return useQuery({
    queryKey: [...queryKeys.copies, movieId, role],
    queryFn: () => moviesService.copies(movieId),
    enabled: !!role,
  });
}
