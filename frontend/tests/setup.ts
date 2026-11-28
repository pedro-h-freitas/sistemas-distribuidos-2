import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { session } from "@/lib/api/session";
import { queryClient } from "@/lib/api/query-client";

beforeEach(() => {
  session.set(null);
  queryClient.clear();
});
afterEach(() => {
  cleanup();
  queryClient.clear();
  session.set(null);
  vi.restoreAllMocks();
});
