import { statusLabels } from "../constants";
import type { CopyStatus } from "../types";

export function CopyStatusBadge({ status }: { status: CopyStatus }) {
  return <span className={`status ${status}`}>{statusLabels[status]}</span>;
}
