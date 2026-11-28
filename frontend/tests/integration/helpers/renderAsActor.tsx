import { render, screen } from "@testing-library/react";

import { afterEach } from "vitest";
import App from "@/app/App";
import { session } from "@/lib/api/session";
import { queryClient } from "@/lib/api/query-client";
import { customer, tokens } from "../../helpers/fixtures";
import { mockHttp } from "../../helpers/http";
let transport: ReturnType<typeof mockHttp> | undefined;
const originalOptions = queryClient.getDefaultOptions();
afterEach(() => {
  transport?.restore();
  transport = undefined;
  queryClient.setDefaultOptions(originalOptions);
  window.history.replaceState({}, "", "/");
});
export function start(
  path: string,
  handler: Parameters<typeof mockHttp>[0],
  actor?: typeof customer,
) {
  queryClient.setDefaultOptions({
    queries: { retry: false, staleTime: 0, refetchOnWindowFocus: false },
  });
  window.history.replaceState({}, "", path);
  if (actor) session.set(tokens);
  transport = mockHttp((method, url, body) => {
    if (actor && url === "/users/me" && method === "get") return actor;
    return handler(method, url, body);
  });
  render(<App />);
  return transport.spy;
}
export const button = (name: string) => screen.getByRole("button", { name });
export const calls = (
  spy: ReturnType<typeof mockHttp>["spy"],
  url: string,
  method = "get",
) =>
  spy.mock.calls
    .map(([config]) => config)
    .filter((c) => c.url === url && c.method === method);
export const unexpected = (method: string, path: string): never => {
  throw new Error(`Unexpected ${method} ${path}`);
};
