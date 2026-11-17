import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarOcorrenciasDoDashboard } from "../services/dashboardService";
import { useOcorrenciasDoDashboard } from "./useOcorrenciasDoDashboard";

vi.mock("../services/dashboardService", () => ({ buscarOcorrenciasDoDashboard: vi.fn() }));

afterEach(() => vi.resetAllMocks());

function pagina(ids, total) {
  return { itens: ids.map((id) => ({ id })), total, pagina: 0, tamanho: 10 };
}

describe("useOcorrenciasDoDashboard", () => {
  it("carrega a primeira página e soma a próxima ao carregar mais", async () => {
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 3))
      .mockResolvedValueOnce(pagina(["c"], 3));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));
    await waitFor(() => expect(result.current.itens).toHaveLength(2));
    expect(result.current.temMais).toBe(true);

    await act(async () => {
      result.current.carregarMais();
    });

    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b", "c"]));
    expect(result.current.temMais).toBe(false);
    expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 1 }));
  });

  it("ao mudar o filtro recomeça da primeira página", async () => {
    buscarOcorrenciasDoDashboard.mockResolvedValue(pagina(["a"], 1));

    const { result, rerender } = renderHook((filtros) => useOcorrenciasDoDashboard(filtros), {
      initialProps: { regiaoId: "", categoriaId: "" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    rerender({ regiaoId: "r1", categoriaId: "" });

    await waitFor(() =>
      expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(
        expect.objectContaining({ regiaoId: "r1", pagina: 0 })
      )
    );
  });

  it("descarta a resposta de um filtro anterior que chega atrasada", async () => {
    let resolverPrimeira;
    buscarOcorrenciasDoDashboard
      .mockImplementationOnce(() => new Promise((resolve) => (resolverPrimeira = resolve)))
      .mockResolvedValueOnce(pagina(["nova"], 1));

    const { result, rerender } = renderHook((filtros) => useOcorrenciasDoDashboard(filtros), {
      initialProps: { regiaoId: "", categoriaId: "" },
    });
    rerender({ regiaoId: "r1", categoriaId: "" });
    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["nova"]));

    await act(async () => {
      resolverPrimeira(pagina(["velha1", "velha2"], 2));
    });

    expect(result.current.itens.map((o) => o.id)).toEqual(["nova"]);
    expect(result.current.total).toBe(1);
    expect(result.current.carregando).toBe(false);
  });

  it("sinaliza erro", async () => {
    buscarOcorrenciasDoDashboard.mockRejectedValue(new Error("falhou"));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));

    await waitFor(() => expect(result.current.erro).toBe(true));
  });

  it("tentar de novo após erro na primeira página pede a página 0", async () => {
    buscarOcorrenciasDoDashboard
      .mockRejectedValueOnce(new Error("falhou"))
      .mockResolvedValueOnce(pagina(["a"], 1));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));
    await waitFor(() => expect(result.current.erro).toBe(true));

    await act(async () => {
      result.current.tentarNovamente();
    });

    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["a"]));
    expect(result.current.erro).toBe(false);
    expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 0 }));
  });

  it("tentar de novo após erro na segunda página repete a página que falhou", async () => {
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 3))
      .mockRejectedValueOnce(new Error("falhou"))
      .mockResolvedValueOnce(pagina(["c"], 3));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));
    await waitFor(() => expect(result.current.itens).toHaveLength(2));

    await act(async () => {
      result.current.carregarMais();
    });
    await waitFor(() => expect(result.current.erro).toBe(true));
    expect(result.current.itens).toHaveLength(2);

    await act(async () => {
      result.current.tentarNovamente();
    });

    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b", "c"]));
    expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 1 }));
  });

  it("erro ao trocar o filtro não deixa itens do filtro anterior e tenta de novo a página 0", async () => {
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 3))
      .mockRejectedValueOnce(new Error("falhou"))
      .mockResolvedValueOnce(pagina(["x"], 1));

    const { result, rerender } = renderHook((filtros) => useOcorrenciasDoDashboard(filtros), {
      initialProps: { regiaoId: "", categoriaId: "" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(2));

    rerender({ regiaoId: "r1", categoriaId: "" });
    await waitFor(() => expect(result.current.erro).toBe(true));
    expect(result.current.itens).toHaveLength(0);

    await act(async () => {
      result.current.tentarNovamente();
    });

    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["x"]));
    expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(
      expect.objectContaining({ regiaoId: "r1", pagina: 0 })
    );
  });
});
