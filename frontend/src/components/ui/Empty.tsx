import type { PropsWithChildren } from "react";

export function Empty({ children }: PropsWithChildren) {
  return <div className="empty">{children}</div>;
}
