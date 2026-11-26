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

  it("descarta a página extra de um filtro anterior que chega atrasada", async () => {
    let resolverPagina1;
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 5))
      .mockImplementationOnce(() => new Promise((resolve) => (resolverPagina1 = resolve)))
      .mockResolvedValueOnce(pagina(["nova"], 1));

    const { result, rerender } = renderHook((filtros) => useOcorrenciasDoDashboard(filtros), {
      initialProps: { regiaoId: "", categoriaId: "" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(2));
    act(() => {
      result.current.carregarMais();
    });

    rerender({ regiaoId: "r1", categoriaId: "" });
    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["nova"]));

    await act(async () => {
      resolverPagina1(pagina(["velha3", "velha4"], 5));
    });

    expect(result.current.itens.map((o) => o.id)).toEqual(["nova"]);
    expect(result.current.total).toBe(1);
    expect(result.current.temMais).toBe(false);
    expect(result.current.carregando).toBe(false);
  });

  it("dois cliques seguidos em carregar mais pedem a página só uma vez, sem duplicar itens", async () => {
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 5))
      .mockResolvedValueOnce(pagina(["c", "d"], 5))
      .mockResolvedValueOnce(pagina(["e"], 5));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));
    await waitFor(() => expect(result.current.itens).toHaveLength(2));

    await act(async () => {
      result.current.carregarMais();
      result.current.carregarMais();
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(4));

    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b", "c", "d"]);
    expect(buscarOcorrenciasDoDashboard.mock.calls.map(([args]) => args.pagina)).toEqual([0, 1]);

    await act(async () => {
      result.current.carregarMais();
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(5));
    expect(buscarOcorrenciasDoDashboard.mock.calls.map(([args]) => args.pagina)).toEqual([0, 1, 2]);
  });

  it("carregar mais logo após trocar o filtro é ignorado e a primeira página do filtro novo termina", async () => {
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 5))
      .mockResolvedValueOnce(pagina(["nova"], 1));

    const { result, rerender } = renderHook((filtros) => useOcorrenciasDoDashboard(filtros), {
      initialProps: { regiaoId: "", categoriaId: "" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(2));

    rerender({ regiaoId: "r1", categoriaId: "" });
    act(() => {
      result.current.carregarMais();
    });

    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["nova"]));
    expect(result.current.carregando).toBe(false);
    expect(buscarOcorrenciasDoDashboard.mock.calls.map(([args]) => args.pagina)).toEqual([0, 0]);
  });
});
