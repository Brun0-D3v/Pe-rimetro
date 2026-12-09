import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useHostDeAvisos } from "../../context/hostDeAvisos";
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

function HostAtual() {
  const host = useHostDeAvisos();
  return <span data-testid="host">{host ? host.tagName : "nenhum"}</span>;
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
    const conteudo = screen.getByText("Conteúdo do modal");
    fireEvent.mouseDown(conteudo);
    fireEvent.click(conteudo);
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
    const dialogo = screen.getByRole("dialog");
    fireEvent.mouseDown(dialogo);
    fireEvent.click(dialogo);
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("arrastar de dentro do conteúdo até o fundo (ex.: selecionar texto) não fecha", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    const dialogo = screen.getByRole("dialog");
    fireEvent.mouseDown(screen.getByText("Conteúdo do modal"));
    fireEvent.click(dialogo);
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
  });

  it("fechamento nativo sem cancel (ex.: Esc repetido no Chromium) avisa o pai e devolve o host dos avisos", () => {
    const aoFechar = vi.fn();
    render(
      <>
        <HostAtual />
        <Exemplo aoFechar={aoFechar} />
      </>
    );
    fireEvent.click(screen.getByText("Abrir"));
    const dialogo = screen.getByRole("dialog");
    expect(screen.getByTestId("host").textContent).toBe("DIALOG");
    act(() => dialogo.close());
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
    expect(screen.getByTestId("host").textContent).toBe("nenhum");
  });

  it("fechamento nativo com o modal bloqueado reabre o diálogo", () => {
    const aoFechar = vi.fn();
    render(
      <>
        <HostAtual />
        <Exemplo bloqueado aoFechar={aoFechar} />
      </>
    );
    fireEvent.click(screen.getByText("Abrir"));
    const dialogo = screen.getByRole("dialog");
    act(() => dialogo.close());
    expect(aoFechar).not.toHaveBeenCalled();
    expect(dialogo.hasAttribute("open")).toBe(true);
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
    expect(screen.getByTestId("host").textContent).toBe("DIALOG");
  });

  it("fechar pelo próprio estado (aberto=false) não chama onFechar", () => {
    const aoFechar = vi.fn();
    render(<Exemplo aoFechar={aoFechar} />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent.click(screen.getByText("Fechar"));
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
    expect(screen.getByRole("dialog", { hidden: true }).hasAttribute("open")).toBe(false);
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("montado já aberto em StrictMode continua registrado como host dos avisos", () => {
    render(
      <StrictMode>
        <HostAtual />
        <Modal aberto titulo="Já aberto" onFechar={() => {}}>
          <p>Conteúdo</p>
        </Modal>
      </StrictMode>
    );
    expect(screen.getByRole("dialog").hasAttribute("open")).toBe(true);
    expect(screen.getByTestId("host").textContent).toBe("DIALOG");
  });

  it("ao ficar ocupado com o foco num botão desabilitado, o foco vai para o título do diálogo", () => {
    function Ocupavel() {
      const [ocupado, setOcupado] = useState(false);
      return (
        <Modal
          aberto
          titulo="Excluir"
          bloqueado={ocupado}
          onFechar={() => {}}
          acoes={
            <button disabled={ocupado} onClick={() => setOcupado(true)}>
              Confirmar
            </button>
          }
        >
          <p>Conteúdo</p>
        </Modal>
      );
    }
    render(<Ocupavel />);
    const confirmar = screen.getByText("Confirmar");
    confirmar.focus();
    fireEvent.click(confirmar);
    const titulo = screen.getByRole("heading", { name: "Excluir" });
    expect(document.activeElement).toBe(titulo);
    expect(titulo.getAttribute("tabindex")).toBe("-1");
  });

  it("ao ficar ocupado com o foco fora do diálogo, o foco vai para o título do diálogo", () => {
    function Ocupavel() {
      const [ocupado, setOcupado] = useState(false);
      return (
        <>
          <button onClick={() => setOcupado(true)}>Fora</button>
          <Modal aberto titulo="Excluir" bloqueado={ocupado} onFechar={() => {}}>
            <p>Conteúdo</p>
          </Modal>
        </>
      );
    }
    render(<Ocupavel />);
    const fora = screen.getByText("Fora");
    fora.focus();
    fireEvent.click(fora);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Excluir" }));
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
