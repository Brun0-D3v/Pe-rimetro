import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAVE_EXPLICACAO_LOCALIZACAO, useExplicacaoLocalizacao } from "./useExplicacaoLocalizacao";

describe("useExplicacaoLocalizacao", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    delete navigator.permissions;
    vi.restoreAllMocks();
  });

  it("na primeira vez abre a explicação em vez de pedir a localização", async () => {
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    expect(result.current.aberto).toBe(true);
    expect(ativar).not.toHaveBeenCalled();
  });

  it("permitir fecha, lembra a escolha e ativa", async () => {
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    act(() => result.current.permitir());
    expect(result.current.aberto).toBe(false);
    expect(ativar).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(CHAVE_EXPLICACAO_LOCALIZACAO)).toBe("1");
  });

  it("recusar fecha sem ativar e sem lembrar", async () => {
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    act(() => result.current.recusar());
    expect(result.current.aberto).toBe(false);
    expect(ativar).not.toHaveBeenCalled();
    expect(localStorage.getItem(CHAVE_EXPLICACAO_LOCALIZACAO)).toBeNull();
  });

  it("com a explicação já aceita, pede direto", async () => {
    localStorage.setItem(CHAVE_EXPLICACAO_LOCALIZACAO, "1");
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    expect(result.current.aberto).toBe(false);
    expect(ativar).toHaveBeenCalledTimes(1);
  });

  it("com permissão já concedida no navegador, pede direto", async () => {
    navigator.permissions = { query: vi.fn().mockResolvedValue({ state: "granted" }) };
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    await waitFor(() => expect(ativar).toHaveBeenCalledTimes(1));
    expect(result.current.aberto).toBe(false);
  });
});
