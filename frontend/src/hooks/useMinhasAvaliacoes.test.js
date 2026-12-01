import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buscarMinhasAvaliacoes } from "../services/usuarioService";
import { useMinhasAvaliacoes } from "./useMinhasAvaliacoes";

vi.mock("../services/usuarioService", () => ({ buscarMinhasAvaliacoes: vi.fn() }));

const item = (id) => ({ id, trechoNome: `Trecho ${id}` });

describe("useMinhasAvaliacoes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("carrega a primeira página", async () => {
    buscarMinhasAvaliacoes.mockResolvedValue({ itens: [item("a"), item("b")], pagina: 0, tamanho: 20, total: 2 });
    const { result } = renderHook(() => useMinhasAvaliacoes());
    expect(result.current.carregando).toBe(true);

    await waitFor(() => expect(result.current.carregando).toBe(false));

    expect(result.current.itens.map((i) => i.id)).toEqual(["a", "b"]);
    expect(result.current.temMais).toBe(false);
    expect(buscarMinhasAvaliacoes).toHaveBeenCalledWith({ pagina: 0, tamanho: 20 });
  });

  it("carregarMais acrescenta a página seguinte", async () => {
    const primeira = Array.from({ length: 20 }, (_, i) => item(`a${i}`));
    buscarMinhasAvaliacoes
      .mockResolvedValueOnce({ itens: primeira, pagina: 0, tamanho: 20, total: 21 })
      .mockResolvedValueOnce({ itens: [item("b")], pagina: 1, tamanho: 20, total: 21 });
    const { result } = renderHook(() => useMinhasAvaliacoes());
    await waitFor(() => expect(result.current.temMais).toBe(true));

    await act(() => result.current.carregarMais());

    expect(buscarMinhasAvaliacoes).toHaveBeenLastCalledWith({ pagina: 1, tamanho: 20 });
    expect(result.current.itens.map((i) => i.id)).toEqual([...primeira.map((i) => i.id), "b"]);
    expect(result.current.temMais).toBe(false);
  });

  it("falha na primeira página marca erro e permite tentar de novo", async () => {
    buscarMinhasAvaliacoes.mockRejectedValueOnce(new Error("rede"));
    const { result } = renderHook(() => useMinhasAvaliacoes());
    await waitFor(() => expect(result.current.erro).toBe(true));

    buscarMinhasAvaliacoes.mockResolvedValueOnce({ itens: [item("a")], pagina: 0, tamanho: 20, total: 1 });
    await act(() => result.current.tentarNovamente());

    expect(result.current.erro).toBe(false);
    expect(result.current.itens).toHaveLength(1);
  });

  it("remover tira o item da lista e desconta do total", async () => {
    buscarMinhasAvaliacoes.mockResolvedValue({ itens: [item("a"), item("b")], pagina: 0, tamanho: 20, total: 2 });
    const { result } = renderHook(() => useMinhasAvaliacoes());
    await waitFor(() => expect(result.current.carregando).toBe(false));

    act(() => result.current.remover("a"));

    expect(result.current.itens.map((i) => i.id)).toEqual(["b"]);
    expect(result.current.total).toBe(1);
  });

  it("depois de remover, carregarMais não pula o item que subiu de página", async () => {
    const ids = (de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => item(String(de + i)));
    buscarMinhasAvaliacoes.mockResolvedValueOnce({ itens: ids(1, 20), pagina: 0, tamanho: 20, total: 25 });
    const { result } = renderHook(() => useMinhasAvaliacoes());
    await waitFor(() => expect(result.current.carregando).toBe(false));

    act(() => result.current.remover("1"));
    buscarMinhasAvaliacoes.mockResolvedValueOnce({ itens: ids(2, 21), pagina: 0, tamanho: 20, total: 24 });
    await act(() => result.current.carregarMais());

    expect(buscarMinhasAvaliacoes).toHaveBeenLastCalledWith({ pagina: 0, tamanho: 20 });
    expect(result.current.itens.map((i) => i.id)).toEqual(ids(2, 21).map((i) => i.id));
    expect(result.current.total).toBe(24);
  });

  it("página sem itens novos encerra o Carregar mais", async () => {
    const vinte = Array.from({ length: 20 }, (_, i) => item(String(i + 1)));
    buscarMinhasAvaliacoes.mockResolvedValueOnce({ itens: vinte, pagina: 0, tamanho: 20, total: 25 });
    const { result } = renderHook(() => useMinhasAvaliacoes());
    await waitFor(() => expect(result.current.temMais).toBe(true));

    buscarMinhasAvaliacoes.mockResolvedValueOnce({ itens: vinte.slice(15), pagina: 1, tamanho: 20, total: 25 });
    await act(() => result.current.carregarMais());

    expect(result.current.itens).toHaveLength(20);
    expect(result.current.temMais).toBe(false);
  });
});
