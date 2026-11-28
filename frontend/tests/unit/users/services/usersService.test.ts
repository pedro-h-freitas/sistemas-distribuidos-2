import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { usersService } from "@/features/users/services/usersService";
const update = { name: "Ana", email: "ana@example.com" };
const input = { ...update, password: "password123" };
describe("usersService", () => {
  it("list: contrato HTTP 1", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await usersService.list(1)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/", {
      params: { page: 1, page_size: 20 },
    });
  });
  it("get: contrato HTTP 2", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await usersService.get("u1")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/u1");
  });
  it("create: contrato HTTP 3", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await usersService.create(input)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/employees", input);
  });
  it("update: contrato HTTP 4", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "patch").mockResolvedValue(response);
    expect(await usersService.update("u1", update)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/u1", update);
  });
  it("remove: contrato HTTP 5", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "delete").mockResolvedValue(response);
    expect(await usersService.remove("u1")).toEqual(response);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/users/u1");
  });
});
