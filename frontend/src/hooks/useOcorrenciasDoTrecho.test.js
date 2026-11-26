import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listarDoTrecho } from "../services/ocorrenciaService";
import { useOcorrenciasDoTrecho } from "./useOcorrenciasDoTrecho";

vi.mock("../services/ocorrenciaService", () => ({ listarDoTrecho: vi.fn() }));

afterEach(() => vi.resetAllMocks());

function pagina(ids, total) {
  return { itens: ids.map((id) => ({ id })), total, pagina: 0, tamanho: 10 };
}

describe("useOcorrenciasDoTrecho", () => {
  it("carrega a primeira página e soma a próxima ao carregar mais", async () => {
    listarDoTrecho.mockResolvedValueOnce(pagina(["a"], 2)).mockResolvedValueOnce(pagina(["b"], 2));

    const { result } = renderHook(() => useOcorrenciasDoTrecho("t1", 0));
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    await act(async () => {
      await result.current.carregarMais();
    });

    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
    expect(listarDoTrecho).toHaveBeenLastCalledWith("t1", { pagina: 1, tamanho: 10 });
  });

  it("dois cliques em carregar mais buscam a página seguinte uma vez só", async () => {
    let resolver;
    listarDoTrecho
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolver = resolve)));

    const { result } = renderHook(() => useOcorrenciasDoTrecho("t1", 0));
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
      result.current.carregarMais();
    });
    await act(async () => resolver(pagina(["b"], 2)));

    expect(listarDoTrecho).toHaveBeenCalledTimes(2);
    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("descarta a página de carregar mais quando o trecho muda no meio", async () => {
    let resolverAntiga;
    listarDoTrecho
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolverAntiga = resolve)))
      .mockResolvedValueOnce(pagina(["x"], 1));

    const { result, rerender } = renderHook(({ trechoId }) => useOcorrenciasDoTrecho(trechoId, 0), {
      initialProps: { trechoId: "t1" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
    });
    rerender({ trechoId: "t2" });
    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["x"]));
    await act(async () => resolverAntiga(pagina(["b"], 2)));

    expect(result.current.itens.map((o) => o.id)).toEqual(["x"]);
  });
});
