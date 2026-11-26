import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "../services/api";
import { useImagemProtegida } from "./useImagemProtegida";

vi.mock("../services/api", () => ({ default: { get: vi.fn() } }));

describe("useImagemProtegida", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:foto");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.resetAllMocks());

  it("sem caminho não faz requisição", () => {
    const { result } = renderHook(() => useImagemProtegida(null));
    expect(result.current).toEqual({ url: null, erro: null });
    expect(api.get).not.toHaveBeenCalled();
  });

  it("baixa o caminho como blob e expõe a URL", async () => {
    api.get.mockResolvedValue({ data: new Blob(["x"]) });
    const { result } = renderHook(() => useImagemProtegida("/usuarios/me/foto?v=1"));
    await waitFor(() => expect(result.current.url).toBe("blob:foto"));
    expect(api.get).toHaveBeenCalledWith("/usuarios/me/foto?v=1", { responseType: "blob" });
  });
});
