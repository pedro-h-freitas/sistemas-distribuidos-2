import { describe, expect, it } from "vitest";
import { AxiosError } from "axios";
import {
  ApiError,
  normalizeApiError,
  parseApiError,
  isUnauthorizedError,
  getErrorMessage,
} from "@/lib/api/errors";
import { httpError } from "../../../helpers/http";
describe("API errors", () => {
  it("interpreta erros de validação aninhados", () => {
    expect(
      parseApiError(
        httpError(422, {
          error: {
            code: "INVALID",
            message: "Inválido",
            details: [
              { path: ["body", "email"], message: "Obrigatório" },
              null,
              {},
            ],
          },
        }),
      ),
    ).toEqual({
      status: 422,
      code: "INVALID",
      message: "Inválido",
      issues: [{ location: "email", message: "Obrigatório" }],
    });
  });
  it("interpreta detail e formato plano", () => {
    expect(parseApiError(httpError(401, { detail: "Negado" })).message).toBe(
      "Negado",
    );
    expect(
      parseApiError(
        httpError(400, {
          code: "BAD",
          message: "Falha",
          errors: [{ location: "name", message: "Inválido" }],
        }),
      ).issues,
    ).toEqual([{ location: "name", message: "Inválido" }]);
  });
  it("trata rede, erros genéricos e fallback", () => {
    expect(normalizeApiError(new AxiosError()).message).toBe(
      "Não foi possível conectar ao servidor.",
    );
    expect(getErrorMessage(new Error("Falha"))).toBe("Falha");
    expect(parseApiError(null, "fallback").message).toBe("fallback");
  });
  it("preserva ApiError e identifica 401", () => {
    const error = new ApiError("Negado", 401);
    expect(normalizeApiError(error)).toBe(error);
    expect(isUnauthorizedError(error)).toBe(true);
    expect(isUnauthorizedError(httpError(401, {}))).toBe(true);
    expect(isUnauthorizedError(new Error())).toBe(false);
  });
});
