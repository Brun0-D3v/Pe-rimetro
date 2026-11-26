import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../../hooks/useAuth";
import { excluirConta } from "../../services/usuarioService";
import ExcluirConta from "./ExcluirConta";

vi.mock("../../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../../services/usuarioService", () => ({ excluirConta: vi.fn() }));

function montar() {
  render(
    <MemoryRouter initialEntries={["/app/perfil"]}>
      <Routes>
        <Route path="/app/perfil" element={<ExcluirConta />} />
        <Route path="/entrar" element={<p>Tela de entrada</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ExcluirConta", () => {
  let encerrarSessao;

  beforeEach(() => {
    encerrarSessao = vi.fn();
    useAuth.mockReturnValue({ encerrarSessao });
  });
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("explica o que acontece e só pede a senha depois de confirmar a intenção", () => {
    montar();
    expect(screen.getByText(/continuam no mapa, sem o seu nome/)).toBeTruthy();
    expect(screen.queryByLabelText("Confirme sua senha")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));

    expect(screen.getByLabelText("Confirme sua senha")).toBeTruthy();
  });

  it("sem senha não chama o servidor", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));
    expect(excluirConta).not.toHaveBeenCalled();
    expect(screen.getByText("Informe sua senha.")).toBeTruthy();
  });

  it("com a senha exclui, encerra a sessão com aviso e vai para a entrada", async () => {
    excluirConta.mockResolvedValue();
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.change(screen.getByLabelText("Confirme sua senha"), { target: { value: "senha-segura" } });
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));

    await screen.findByText("Tela de entrada");
    expect(excluirConta).toHaveBeenCalledWith("senha-segura");
    expect(encerrarSessao).toHaveBeenCalledWith("Sua conta foi excluída.");
  });

  it("mostra a mensagem do servidor (senha incorreta ou último administrador)", async () => {
    excluirConta.mockRejectedValue({ response: { data: { mensagem: "Senha incorreta" } } });
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.change(screen.getByLabelText("Confirme sua senha"), { target: { value: "errada" } });
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Senha incorreta"));
    expect(encerrarSessao).not.toHaveBeenCalled();
  });

  it("ao abrir, o foco vai para o campo de senha", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Confirme sua senha"));
  });

  it("Escape fecha o formulário e devolve o foco ao botão que o abriu", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.keyDown(screen.getByLabelText("Confirme sua senha"), { key: "Escape" });
    expect(screen.queryByLabelText("Confirme sua senha")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Quero excluir minha conta" }));
  });

  it("Cancelar devolve o foco ao botão que abriu o formulário", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Quero excluir minha conta" }));
  });

  it("cancelar esconde o formulário", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText("Confirme sua senha")).toBeNull();
  });
});
