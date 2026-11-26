import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDadosRemotos } from "./useDadosRemotos";

function adiavel() {
  let resolver;
  let rejeitar;
  const promessa = new Promise((res, rej) => {
    resolver = res;
    rejeitar = rej;
  });
  return { promessa, resolver, rejeitar };
}

describe("useDadosRemotos", () => {
  it("começa carregando e depois entrega os dados", async () => {
    const buscar = vi.fn().mockResolvedValue({ ok: 1 });

    const { result } = renderHook(() => useDadosRemotos(buscar));
    expect(result.current.carregando).toBe(true);
    expect(result.current.dados).toBeNull();

    await waitFor(() => expect(result.current.carregando).toBe(false));
    expect(result.current.dados).toEqual({ ok: 1 });
    expect(result.current.erro).toBe(false);
  });

  it("marca erro e tentarNovamente busca outra vez", async () => {
    const buscar = vi.fn().mockRejectedValueOnce(new Error("falhou")).mockResolvedValueOnce({ ok: 2 });

    const { result } = renderHook(() => useDadosRemotos(buscar));
    await waitFor(() => expect(result.current.erro).toBe(true));
    expect(result.current.dados).toBeNull();

    act(() => result.current.tentarNovamente());

    await waitFor(() => expect(result.current.dados).toEqual({ ok: 2 }));
    expect(result.current.erro).toBe(false);
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it("descarta a resposta de uma busca anterior quando buscar muda", async () => {
    const lenta = adiavel();
    const buscarA = vi.fn(() => lenta.promessa);
    const buscarB = vi.fn().mockResolvedValue("B");

    const { result, rerender } = renderHook(({ buscar }) => useDadosRemotos(buscar), {
      initialProps: { buscar: buscarA },
    });
    rerender({ buscar: buscarB });
    await waitFor(() => expect(result.current.dados).toBe("B"));

    await act(async () => {
      lenta.resolver("A");
      await lenta.promessa;
    });

    expect(result.current.dados).toBe("B");
  });
});