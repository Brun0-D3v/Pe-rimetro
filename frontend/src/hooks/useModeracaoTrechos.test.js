import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listarTrechosParaModeracao } from "../services/trechoService";
import { useModeracaoTrechos } from "./useModeracaoTrechos";

vi.mock("../services/trechoService", () => ({ listarTrechosParaModeracao: vi.fn() }));

const trecho = (id, status = "ATIVO") => ({ id, nome: `Trecho ${id}`, status });
const ids = (de, ate, status) => Array.from({ length: ate - de + 1 }, (_, i) => trecho(String(de + i), status));
const idsDa = (lista) => lista.map((t) => t.id);

describe("useModeracaoTrechos", () => {
  beforeEach(() => vi.clearAllMocks());

  it("inativar com filtro Ativos tira o item da lista e o Carregar mais não pula ninguém", async () => {
    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: [], pagina: 0, tamanho: 20, total: 0 });
    const { result } = renderHook(() => useModeracaoTrechos());
    await waitFor(() => expect(result.current.carregando).toBe(false));

    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(1, 20), pagina: 0, tamanho: 20, total: 25 });
    act(() => result.current.mudarStatus("ATIVO"));
    await waitFor(() => expect(result.current.itens).toHaveLength(20));

    act(() => result.current.atualizar("1", { status: "INATIVO" }));

    expect(idsDa(result.current.itens)).not.toContain("1");
    expect(result.current.total).toBe(24);

    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(2, 21), pagina: 0, tamanho: 20, total: 24 });
    await act(() => result.current.carregarMais());

    expect(listarTrechosParaModeracao).toHaveBeenLastCalledWith({ status: "ATIVO", pagina: 0, tamanho: 20 });
    expect(idsDa(result.current.itens)).toEqual(idsDa(ids(2, 21)));
    expect(new Set(idsDa(result.current.itens)).size).toBe(20);
  });

  it("reativar com filtro Inativos tira o item da lista", async () => {
    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: [], pagina: 0, tamanho: 20, total: 0 });
    const { result } = renderHook(() => useModeracaoTrechos());
    await waitFor(() => expect(result.current.carregando).toBe(false));

    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(1, 3, "INATIVO"), pagina: 0, tamanho: 20, total: 3 });
    act(() => result.current.mudarStatus("INATIVO"));
    await waitFor(() => expect(result.current.itens).toHaveLength(3));

    act(() => result.current.atualizar("2", { status: "ATIVO" }));

    expect(idsDa(result.current.itens)).toEqual(["1", "3"]);
    expect(result.current.total).toBe(2);
  });

  it("trecho novo no topo não duplica itens", async () => {
    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(1, 20), pagina: 0, tamanho: 20, total: 40 });
    const { result } = renderHook(() => useModeracaoTrechos());
    await waitFor(() => expect(result.current.itens).toHaveLength(20));

    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(20, 39), pagina: 1, tamanho: 20, total: 41 });
    await act(() => result.current.carregarMais());

    expect(listarTrechosParaModeracao).toHaveBeenLastCalledWith({ status: undefined, pagina: 1, tamanho: 20 });
    const lista = idsDa(result.current.itens);
    expect(lista).toHaveLength(39);
    expect(new Set(lista).size).toBe(39);
    expect(lista.filter((id) => id === "20")).toHaveLength(1);
  });

  it("página sem itens novos encerra o Carregar mais", async () => {
    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(1, 20), pagina: 0, tamanho: 20, total: 25 });
    const { result } = renderHook(() => useModeracaoTrechos());
    await waitFor(() => expect(result.current.temMais).toBe(true));

    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(16, 20), pagina: 1, tamanho: 20, total: 25 });
    await act(() => result.current.carregarMais());

    expect(result.current.itens).toHaveLength(20);
    expect(result.current.temMais).toBe(false);
  });

  it("sem filtro, mudar status atualiza no lugar", async () => {
    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(1, 3), pagina: 0, tamanho: 20, total: 3 });
    const { result } = renderHook(() => useModeracaoTrechos());
    await waitFor(() => expect(result.current.itens).toHaveLength(3));

    act(() => result.current.atualizar("1", { status: "INATIVO" }));

    expect(idsDa(result.current.itens)).toEqual(["1", "2", "3"]);
    expect(result.current.itens[0].status).toBe("INATIVO");
    expect(result.current.total).toBe(3);
  });

  it("com filtro, mudar só o nome mantém o item", async () => {
    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: [], pagina: 0, tamanho: 20, total: 0 });
    const { result } = renderHook(() => useModeracaoTrechos());
    await waitFor(() => expect(result.current.carregando).toBe(false));

    listarTrechosParaModeracao.mockResolvedValueOnce({ itens: ids(1, 2), pagina: 0, tamanho: 20, total: 2 });
    act(() => result.current.mudarStatus("ATIVO"));
    await waitFor(() => expect(result.current.itens).toHaveLength(2));

    act(() => result.current.atualizar("1", { nome: "Novo nome", status: "ATIVO" }));

    expect(result.current.itens[0]).toMatchObject({ id: "1", nome: "Novo nome", status: "ATIVO" });
    expect(result.current.total).toBe(2);
  });
});
