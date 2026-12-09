import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../../hooks/useAuth";
import { renderComToast } from "../../test/renderComToast";
import { excluirConta } from "../../services/usuarioService";
import ExcluirConta from "./ExcluirConta";

vi.mock("../../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../../services/usuarioService", () => ({ excluirConta: vi.fn() }));

function montar() {
  renderComToast(
    <Routes>
      <Route path="/app/perfil" element={<ExcluirConta />} />
      <Route path="/entrar" element={<p>Tela de entrada</p>} />
    </Routes>,
    { rota: "/app/perfil" }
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

  it("explica o que acontece e só pede a senha depois de abrir o modal", () => {
    montar();
    expect(screen.getByText(/continuam no mapa, sem o seu nome/)).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByLabelText("Confirme sua senha")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));

    const dialogo = screen.getByRole("dialog", { name: "Excluir conta" });
    expect(within(dialogo).getByLabelText("Confirme sua senha")).toBeTruthy();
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

    expect((await screen.findByRole("alert")).textContent).toBe("Senha incorreta");
    expect(screen.getByRole("dialog", { name: "Excluir conta" })).toBeTruthy();
    expect(encerrarSessao).not.toHaveBeenCalled();
  });

  it("falha sem resposta do servidor avisa sobre a conexão", async () => {
    excluirConta.mockRejectedValue(new Error("rede"));
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.change(screen.getByLabelText("Confirme sua senha"), { target: { value: "senha" } });
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Verifique a conexão");
  });

  it("Escape fecha o modal e limpa a senha", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.change(screen.getByLabelText("Confirme sua senha"), { target: { value: "abc" } });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    expect(screen.getByLabelText("Confirme sua senha").value).toBe("");
  });

  it("Cancelar fecha o modal", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
