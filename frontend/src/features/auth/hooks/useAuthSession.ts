import { useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { session } from "@/lib/api/session";

import { useCurrentUser } from "./useCurrentUser";
import { useLogin } from "./useLogin";
import { useLogout } from "./useLogout";

export function useAuthSession() {
  const tokens = useSyncExternalStore(session.subscribe, session.get);
  const client = useQueryClient();
  const me = useCurrentUser(!!tokens);
  const loginMutation = useLogin();
  const logoutMutation = useLogout();
  async function login(email: string, password: string) {
    const next = await loginMutation.mutateAsync({ email, password });
    client.clear();
    session.set(next);
  }
  async function logout() {
    try {
      await logoutMutation.mutateAsync();
    } finally {
      session.set(null);
      client.clear();
    }
  }
  return {
    user: tokens ? me.data : undefined,
    signedIn: !!tokens,
    loading: !!tokens && me.isPending,
    error: me.error,
    retry: () => {
      void me.refetch();
    },
    login,
    logout,
  };
}
