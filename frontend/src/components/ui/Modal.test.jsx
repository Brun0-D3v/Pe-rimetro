import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Modal from "./Modal";

function Exemplo({ bloqueado = false, aoFechar = () => {} }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button onClick={() => setAberto(true)}>Abrir</button>
      <Modal
        aberto={aberto}
        titulo="Editar ocorrência"
        bloqueado={bloqueado}
        onFechar={() => {
          aoFechar();
          setAberto(false);
        }}
        acoes={<button onClick={() => setAberto(false)}>Fechar</button>}
      >
        <p>Conteúdo do modal</p>
      </Modal>
    </>
  );
}

describe("Modal", () => {
  afterEach(cleanup);

  it("fechado não renderiza o conteúdo", () => {
    render(<Exemplo />);
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("abre como dialog com título acessível", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    const dialogo = screen.getByRole("dialog", { name: "Editar ocorrência" });
    expect(dialogo.hasAttribute("open")).toBe(true);
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
  });

  it("Esc fecha e devolve o foco a quem abriu", () => {
    render(<Exemplo />);
    const abrir = screen.getByText("Abrir");
    abrir.focus();
    fireEvent.click(abrir);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
    expect(document.activeElement).toBe(abrir);
  });

  it("evento cancel do navegador também fecha", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("clique no fundo (o próprio dialog) fecha; clique no conteúdo não", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent.click(screen.getByText("Conteúdo do modal"));
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("bloqueado ignora Esc e clique no fundo", () => {
    const aoFechar = vi.fn();
    render(<Exemplo bloqueado aoFechar={aoFechar} />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(screen.getByRole("dialog"));
    expect(aoFechar).not.toHaveBeenCalled();
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
  });
});
