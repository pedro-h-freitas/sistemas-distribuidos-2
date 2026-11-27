import type { PropsWithChildren } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";

import { CartState } from "./CartState";

export function CartProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();

  return <CartState key={user?.id ?? "guest"}>{children}</CartState>;
}
