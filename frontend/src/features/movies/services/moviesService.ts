import { api } from "@/lib/api/client";
import type { Page } from "@/lib/api/types";

import type { Copy, CopyStatus, Movie, MovieInput } from "../types";

export const moviesService = {
  list: (page: number, search: string, genre: string, available?: boolean) =>
    api
      .get<Page<Movie>>("/movies/", {
        params: {
          page,
          page_size: 20,
          search: search || undefined,
          genre: genre || undefined,
          available,
        },
      })
      .then((r) => r.data),

  get: (id: string) => api.get<Movie>(`/movies/${id}`).then((r) => r.data),

  create: (data: MovieInput) =>
    api.post<Movie>("/movies/", data).then((r) => r.data),

  update: (id: string, data: MovieInput) =>
    api.patch<Movie>(`/movies/${id}`, data).then((r) => r.data),

  remove: (id: string) => api.delete(`/movies/${id}`),

  copies: (id: string) =>
    api.get<Copy[]>(`/movies/${id}/copies`).then((r) => r.data),

  createCopies: (
    id: string,
    quantity: number,
    status: Exclude<CopyStatus, "rented">,
  ) =>
    api
      .post<Copy[]>(`/movies/${id}/copies`, { quantity, status })
      .then((r) => r.data),

  updateCopy: (id: string, status: Exclude<CopyStatus, "rented">) =>
    api.patch<Copy>(`/copies/${id}`, { status }).then((r) => r.data),

  removeCopy: (id: string) => api.delete(`/copies/${id}`),
};
