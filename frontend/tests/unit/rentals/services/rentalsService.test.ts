import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { rentalsService } from "@/features/rentals/services/rentalsService";
describe("rentalsService", () => {
  it("list: contrato HTTP 1", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await rentalsService.list(true, 2, "active")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/rentals/", {
      params: { page: 2, page_size: 20, status: "active" },
    });
  });
  it("list: contrato HTTP 2", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await rentalsService.list(false, 1, "active")).toEqual(
      response.data,
    );
    expect(spy).toHaveBeenCalledExactlyOnceWith("/rentals/me", {
      params: { page: 1, page_size: 20, status: undefined },
    });
  });
  it("active: contrato HTTP 3", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await rentalsService.active()).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/rentals/me/active");
  });
  it("get: contrato HTTP 4", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await rentalsService.get("r1")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/rentals/r1");
  });
  it("create: contrato HTTP 5", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await rentalsService.create(["c1"])).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/rentals/", {
      copyIds: ["c1"],
    });
  });
  it("return: contrato HTTP 6", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await rentalsService.return("r1")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/rentals/r1/return");
  });
});
