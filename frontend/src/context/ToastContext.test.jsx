import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToast } from "../hooks/useToast";
import { DURACAO_TOAST_MS, ToastProvider } from "./ToastContext";

let api;
function Captura() {
  const toast = useToast();
  useEffect(() => {
    api = toast;
  }, [toast]);
  return null;
}

// A saída do AnimatePresence conclui de forma assíncrona (microtarefa/frame): deixa o act assíncrono drenar.
const concluirSaida = () => act(async () => vi.advanceTimersByTime(50));

function montar() {
  render(
    <ToastProvider>
      <Captura />
    </ToastProvider>
  );
}

describe("ToastProvider", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("sucesso aparece como status dentro da região de avisos", () => {
    montar();
    act(() => api.sucesso("Avaliação excluída."));
    const regiao = screen.getByRole("region", { name: "Avisos" });
    expect(regiao.querySelector('[role="status"]').textContent).toContain("Avaliação excluída.");
  });

  it("erro usa role alert", () => {
    montar();
    act(() => api.erro("Não foi possível salvar."));
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível salvar.");
  });

  it("sucesso some sozinho após a duração; erro fica", async () => {
    montar();
    act(() => {
      api.sucesso("Salvo.");
      api.erro("Falhou.");
    });
    act(() => vi.advanceTimersByTime(DURACAO_TOAST_MS + 10));
    await concluirSaida();
    expect(screen.queryByText("Salvo.")).toBeNull();
    expect(screen.getByText("Falhou.")).toBeTruthy();
  });

  it("mostra no máximo 3; o mais antigo sai", () => {
    montar();
    act(() => {
      api.erro("Um");
      api.erro("Dois");
      api.erro("Três");
      api.erro("Quatro");
    });
    expect(screen.queryByText("Um")).toBeNull();
    expect(screen.getByText("Quatro")).toBeTruthy();
    expect(screen.getAllByRole("alert")).toHaveLength(3);
  });

  it("botão fechar remove o aviso", async () => {
    montar();
    act(() => api.erro("Falhou."));
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    await concluirSaida();
    expect(screen.queryByText("Falhou.")).toBeNull();
  });

  it("pausa o tempo com o mouse por cima e retoma ao sair", async () => {
    montar();
    act(() => api.sucesso("Salvo."));
    fireEvent.mouseEnter(screen.getByText("Salvo.").closest("[data-toast]"));
    act(() => vi.advanceTimersByTime(DURACAO_TOAST_MS + 10));
    expect(screen.getByText("Salvo.")).toBeTruthy();
    fireEvent.mouseLeave(screen.getByText("Salvo.").closest("[data-toast]"));
    act(() => vi.advanceTimersByTime(DURACAO_TOAST_MS + 10));
    await concluirSaida();
    expect(screen.queryByText("Salvo.")).toBeNull();
  });

  it("useToast fora do provider lança erro", () => {
    const erroOriginal = console.error;
    console.error = () => {};
    expect(() => render(<Captura />)).toThrow("useToast precisa ser usado dentro de um ToastProvider");
    console.error = erroOriginal;
  });
});
