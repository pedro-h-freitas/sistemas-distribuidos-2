import type { PropsWithChildren } from "react";

import { AuthContext } from "../contexts/AuthContext";
import { useAuthSession } from "../hooks/useAuthSession";

export function AuthProvider({ children }: PropsWithChildren) {
  const auth = useAuthSession();
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}
