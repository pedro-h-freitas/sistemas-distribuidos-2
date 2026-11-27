import { useMutation } from "@tanstack/react-query";

import { authService } from "../services/authService";
import type { Credentials } from "../types";

export function useLogin() {
  return useMutation({
    mutationFn: ({ email, password }: Credentials) =>
      authService.login(email, password),
  });
}
