import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { moviesService } from "@/features/movies/services/moviesService";
import { movie } from "../../../helpers/fixtures";
describe("moviesService", () => {
  it("list: contrato HTTP 1", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await moviesService.list(2, "Matrix", "Ficção", true)).toEqual(
      response.data,
    );
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/", {
      params: {
        page: 2,
        page_size: 20,
        search: "Matrix",
        genre: "Ficção",
        available: true,
      },
    });
  });
  it("get: contrato HTTP 2", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await moviesService.get("m1")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/m1");
  });
  it("create: contrato HTTP 3", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await moviesService.create(movie)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/", movie);
  });
  it("update: contrato HTTP 4", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "patch").mockResolvedValue(response);
    expect(await moviesService.update("m1", movie)).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/m1", movie);
  });
  it("remove: contrato HTTP 5", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "delete").mockResolvedValue(response);
    expect(await moviesService.remove("m1")).toEqual(response);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/m1");
  });
  it("copies: contrato HTTP 6", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "get").mockResolvedValue(response);
    expect(await moviesService.copies("m1")).toEqual(response.data);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/m1/copies");
  });
  it("createCopies: contrato HTTP 7", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "post").mockResolvedValue(response);
    expect(await moviesService.createCopies("m1", 2, "available")).toEqual(
      response.data,
    );
    expect(spy).toHaveBeenCalledExactlyOnceWith("/movies/m1/copies", {
      quantity: 2,
      status: "available",
    });
  });
  it("updateCopy: contrato HTTP 8", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "patch").mockResolvedValue(response);
    expect(await moviesService.updateCopy("c1", "maintenance")).toEqual(
      response.data,
    );
    expect(spy).toHaveBeenCalledExactlyOnceWith("/copies/c1", {
      status: "maintenance",
    });
  });
  it("removeCopy: contrato HTTP 9", async () => {
    const response = { data: { id: "result" } };
    const spy = vi.spyOn(api, "delete").mockResolvedValue(response);
    expect(await moviesService.removeCopy("c1")).toEqual(response);
    expect(spy).toHaveBeenCalledExactlyOnceWith("/copies/c1");
  });
});
