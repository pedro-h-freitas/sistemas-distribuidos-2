import { render } from "@testing-library/react";

import { afterEach } from "vitest";
import App from "@/app/App";
import { session } from "@/lib/api/session";
import { queryClient } from "@/lib/api/query-client";
import { tokens } from "../../helpers/fixtures";
import { mockHttp } from "../../helpers/http";
const originalOptions = queryClient.getDefaultOptions();
let transport: ReturnType<typeof mockHttp> | undefined;
afterEach(() => {
  transport?.restore();
  transport = undefined;
  queryClient.setDefaultOptions(originalOptions);
  window.history.replaceState({}, "", "/");
});
export function start(
  path: string,
  handler: Parameters<typeof mockHttp>[0],
  signedIn = false,
) {
  queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 0 } });
  window.history.replaceState({}, "", path);
  if (signedIn) session.set(tokens);
  transport = mockHttp(handler);
  return render(<App />);
}
