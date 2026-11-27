import { api } from "@/lib/api/client";
import type { Page } from "@/lib/api/types";

import type { User, UserCreate, UserUpdate } from "../types";

export const usersService = {
  list: (page: number) =>
    api
      .get<Page<User>>("/users/", { params: { page, page_size: 20 } })
      .then((r) => r.data),

  get: (id: string) => api.get<User>(`/users/${id}`).then((r) => r.data),

  create: (data: UserCreate) =>
    api.post<User>("/users/employees", data).then((r) => r.data),

  update: (id: string, data: UserUpdate) =>
    api.patch<User>(`/users/${id}`, data).then((r) => r.data),

  remove: (id: string) => api.delete(`/users/${id}`),
};
