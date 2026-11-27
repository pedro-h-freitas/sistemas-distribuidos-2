import { api } from "@/lib/api/client";
import type { Page } from "@/lib/api/types";

import type { Rental } from "../types";

export const rentalsService = {
  list: (employee: boolean, page: number, status: string) =>
    api
      .get<Page<Rental>>(employee ? "/rentals/" : "/rentals/me", {
        params: {
          page,
          page_size: 20,
          status: employee && status ? status : undefined,
        },
      })
      .then((r) => r.data),

  active: () =>
    api.get<Rental | null>("/rentals/me/active").then((r) => r.data),

  get: (id: string) => api.get<Rental>(`/rentals/${id}`).then((r) => r.data),

  create: (copyIds: string[]) =>
    api.post<Rental>("/rentals/", { copyIds }).then((r) => r.data),

  return: (id: string) =>
    api.post<Rental>(`/rentals/${id}/return`).then((r) => r.data),
};
