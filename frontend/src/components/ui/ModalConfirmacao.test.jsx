import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ModalConfirmacao from "./ModalConfirmacao";

function montar(props = {}) {
  const onConfirmar = vi.fn();
  const onCancelar = vi.fn();
  render(
    <ModalConfirmacao
      aberto
      titulo="Excluir avaliação"
      mensagem="Excluir esta avaliação? O índice do trecho será recalculado sem ela."
      textoConfirmar="Confirmar exclusão"
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
      {...props}
    />
  );
  return { onConfirmar, onCancelar };
}

describe("ModalConfirmacao", () => {
  afterEach(cleanup);

  it("mostra a mensagem e confirma", () => {
    const { onConfirmar } = montar();
    expect(screen.getByRole("dialog", { name: "Excluir avaliação" }).textContent).toContain("recalculado sem ela");
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
  });

  it("cancelar chama onCancelar", () => {
    const { onCancelar } = montar();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it("perigosa: botão de perigo e foco inicial em Cancelar", () => {
    montar({ perigosa: true });
    expect(screen.getByRole("button", { name: "Confirmar exclusão" }).className).toContain("bg-indice-ruim");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancelar" }));
  });

  it("ocupado: mostra o texto de andamento, desabilita os botões e ignora Esc", () => {
    const { onCancelar } = montar({ ocupado: true });
    expect(screen.getByRole("button", { name: "Excluindo..." }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Cancelar" }).disabled).toBe(true);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onCancelar).not.toHaveBeenCalled();
  });

  it("aceita conteúdo extra (ex.: campo de senha)", () => {
    montar({ children: <label>Senha<input /></label> });
    expect(screen.getByLabelText("Senha")).toBeTruthy();
  });
});
