import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../../hooks/useAuth";
import { renderComToast } from "../../test/renderComToast";
import { atualizarPerfil } from "../../services/authService";
import DadosConta from "./DadosConta";

vi.mock("../../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../../services/authService", () => ({ atualizarPerfil: vi.fn() }));

const ana = { id: "u1", nome: "Ana", email: "ana@exemplo.com", perfil: "CIDADAO" };

describe("DadosConta", () => {
  let atualizarUsuario;

  beforeEach(() => {
    vi.clearAllMocks();
    atualizarUsuario = vi.fn();
    useAuth.mockReturnValue({ usuario: ana, atualizarUsuario });
  });
  afterEach(cleanup);

  it("mostra e-mail, perfil e nome atuais", () => {
    renderComToast(<DadosConta />);
    expect(screen.getByText("ana@exemplo.com")).toBeTruthy();
    expect(screen.getByText("Cidadão")).toBeTruthy();
    expect(screen.getByLabelText("Nome").value).toBe("Ana");
  });

  it("só habilita salvar quando o nome mudou", () => {
    renderComToast(<DadosConta />);
    const botao = screen.getByRole("button", { name: "Salvar alterações" });
    expect(botao.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Ana Maria" } });
    expect(botao.disabled).toBe(false);
  });

  it("salva o nome novo e atualiza a sessão", async () => {
    atualizarPerfil.mockResolvedValue({ ...ana, nome: "Ana Maria" });
    renderComToast(<DadosConta />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "  Ana Maria " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Perfil atualizado.")
    );
    expect(atualizarPerfil).toHaveBeenCalledWith({ nome: "Ana Maria", regiaoAtuacao: null });
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, nome: "Ana Maria" });
  });

  it("mostra e salva a região de atuação sem espaços", async () => {
    useAuth.mockReturnValue({ usuario: { ...ana, regiaoAtuacao: "Boa Vista" }, atualizarUsuario });
    atualizarPerfil.mockResolvedValue({ ...ana, regiaoAtuacao: "Casa Amarela" });
    renderComToast(<DadosConta />);

    const campo = screen.getByLabelText("Região de atuação (opcional)");
    expect(campo.value).toBe("Boa Vista");

    fireEvent.change(campo, { target: { value: "  Casa Amarela " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(atualizarPerfil).toHaveBeenCalledWith({ nome: "Ana", regiaoAtuacao: "Casa Amarela" }));
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, regiaoAtuacao: "Casa Amarela" });
  });

  it("apagar a região envia nulo", async () => {
    useAuth.mockReturnValue({ usuario: { ...ana, regiaoAtuacao: "Boa Vista" }, atualizarUsuario });
    atualizarPerfil.mockResolvedValue({ ...ana, regiaoAtuacao: null });
    renderComToast(<DadosConta />);

    fireEvent.change(screen.getByLabelText("Região de atuação (opcional)"), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(atualizarPerfil).toHaveBeenCalledWith({ nome: "Ana", regiaoAtuacao: null }));
  });

  it("não chama o servidor com nome curto demais", () => {
    renderComToast(<DadosConta />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(atualizarPerfil).not.toHaveBeenCalled();
    expect(screen.getByText(/O nome deve ter entre 2 e 120/)).toBeTruthy();
  });

  it("mostra a mensagem do backend quando salvar falha", async () => {
    atualizarPerfil.mockRejectedValue({ response: { data: { mensagem: "Sessão inválida" } } });
    renderComToast(<DadosConta />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Ana Maria" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Sessão inválida");
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Sessão inválida");
    expect(atualizarUsuario).not.toHaveBeenCalled();
  });
});
