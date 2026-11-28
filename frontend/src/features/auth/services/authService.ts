import { api } from "@/lib/api/client";
import type { Tokens } from "@/lib/api/session";

import type { User, UserCreate, UserUpdate } from "@/features/users/types";

export const authService = {
  login: (email: string, password: string) =>
    api.post<Tokens>("/auth/login", { email, password }).then((r) => r.data),

  register: (data: UserCreate) =>
    api.post<User>("/auth/register", data).then((r) => r.data),

  logout: () => api.post("/auth/logout"),

  me: () => api.get<User>("/users/me").then((r) => r.data),

  update: (data: UserUpdate) =>
    api.patch<User>("/users/me", data).then((r) => r.data),
};
