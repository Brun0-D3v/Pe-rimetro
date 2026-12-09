import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { ToastProvider } from "../../context/ToastContext";
import { useToast } from "../../hooks/useToast";
import Modal from "./Modal";

function Exemplo() {
  const [aberto, setAberto] = useState(false);
  const toast = useToast();
  return (
    <>
      <button onClick={() => setAberto(true)}>Abrir</button>
      <button onClick={() => toast.erro("Falhou")}>Avisar</button>
      <Modal aberto={aberto} titulo="Modal" onFechar={() => setAberto(false)}>
        <p>Conteúdo</p>
      </Modal>
    </>
  );
}

describe("avisos dentro do modal", () => {
  afterEach(cleanup);

  it("com o modal aberto a região de avisos fica dentro do diálogo e, ao fechar, volta ao body", () => {
    render(
      <ToastProvider>
        <Exemplo />
      </ToastProvider>
    );
    const regiao = () => screen.getByRole("region", { name: "Avisos", hidden: true });
    expect(document.querySelector("dialog").contains(regiao())).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    fireEvent.click(screen.getByRole("button", { name: "Avisar", hidden: true }));
    const dialogo = screen.getByRole("dialog");
    expect(dialogo.contains(regiao())).toBe(true);
    expect(dialogo.contains(screen.getByRole("alert"))).toBe(true);

    fireEvent.keyDown(dialogo, { key: "Escape" });
    act(() => {});
    expect(document.querySelector("dialog").contains(regiao())).toBe(false);
    expect(regiao().parentElement).toBe(document.body);
  });
});
