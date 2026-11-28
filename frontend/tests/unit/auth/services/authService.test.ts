import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { authService } from "@/features/auth/services/authService";
const update = { name: "Ana", email: "ana@example.com" };
const input = { ...update, password: "password123" };
describe("authService", () => {
  it("login: contrato HTTP 1", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await authService.login("a@b.com", "secret")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/auth/login", {
      email: "a@b.com",
      password: "secret",
    });
  });
  it("register: contrato HTTP 2", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await authService.register(input)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/auth/register", input);
  });
  it("logout: contrato HTTP 3", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await authService.logout()).toEqual(response);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/auth/logout");
  });
  it("me: contrato HTTP 4", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await authService.me()).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/me");
  });
  it("update: contrato HTTP 5", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "patch").mockResolvedValue(response);
    expect(await authService.update(update)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/me", update);
  });
});
