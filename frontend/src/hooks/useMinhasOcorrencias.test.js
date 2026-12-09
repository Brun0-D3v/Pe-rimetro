import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarMinhasOcorrencias } from "../services/usuarioService";
import { useMinhasOcorrencias } from "./useMinhasOcorrencias";

vi.mock("../services/usuarioService", () => ({ buscarMinhasOcorrencias: vi.fn() }));

afterEach(() => vi.resetAllMocks());

function pagina(ids, total) {
  return { itens: ids.map((id) => ({ id })), total, pagina: 0, tamanho: 20 };
}

describe("useMinhasOcorrencias", () => {
  it("dois cliques em carregar mais buscam a página seguinte uma vez só", async () => {
    let resolver;
    buscarMinhasOcorrencias
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolver = resolve)));

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
      result.current.carregarMais();
    });
    await act(async () => resolver(pagina(["b"], 2)));

    expect(buscarMinhasOcorrencias).toHaveBeenCalledTimes(2);
    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("descarta a página de carregar mais quando o filtro muda no meio", async () => {
    let resolverAntiga;
    buscarMinhasOcorrencias
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolverAntiga = resolve)))
      .mockResolvedValueOnce(pagina(["x"], 1));

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
    });
    act(() => {
      result.current.mudarStatus("OCULTA");
    });
    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["x"]));
    await act(async () => resolverAntiga(pagina(["b"], 2)));

    expect(result.current.itens.map((o) => o.id)).toEqual(["x"]);
    expect(result.current.total).toBe(1);
  });

  it("expõe o erro rejeitado da primeira página para classificar a falha", async () => {
    const falha = { response: { status: 503 } };
    buscarMinhasOcorrencias.mockRejectedValueOnce(falha);

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.erro).toBe(falha));
    expect(result.current.carregando).toBe(false);
  });

  it("expõe o erro de carregar mais e limpa ao tentar de novo com sucesso", async () => {
    const falha = { code: "ERR_NETWORK" };
    buscarMinhasOcorrencias
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockRejectedValueOnce(falha)
      .mockResolvedValueOnce(pagina(["b"], 2));

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    await act(async () => result.current.carregarMais());
    expect(result.current.erro).toBe(falha);

    await act(async () => result.current.tentarNovamente());
    expect(result.current.erro).toBe(false);
    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("rejeição sem valor continua sendo um erro truthy", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce(undefined);

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.erro).toBeTruthy());
  });
});
