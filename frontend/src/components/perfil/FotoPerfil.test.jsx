import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../../hooks/useAuth";
import { renderComToast } from "../../test/renderComToast";
import { enviarFotoPerfil, removerFotoPerfil } from "../../services/usuarioService";
import FotoPerfil from "./FotoPerfil";

vi.mock("../../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../../services/usuarioService", () => ({ enviarFotoPerfil: vi.fn(), removerFotoPerfil: vi.fn() }));
vi.mock("../../hooks/useImagemProtegida", () => ({ useImagemProtegida: () => ({ url: null, erro: null }) }));

const ana = { id: "u1", nome: "Ana", email: "ana@exemplo.com", perfil: "CIDADAO", fotoVersao: null };

function arquivo(nome, tipo, tamanho = 1000) {
  const f = new File(["x"], nome, { type: tipo });
  Object.defineProperty(f, "size", { value: tamanho });
  return f;
}

describe("FotoPerfil", () => {
  let atualizarUsuario;

  beforeEach(() => {
    atualizarUsuario = vi.fn();
    useAuth.mockReturnValue({ usuario: ana, atualizarUsuario });
  });
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("avisa que só o dono vê e não mostra remover sem foto", () => {
    renderComToast(<FotoPerfil />);
    expect(screen.getByText("Só você vê esta foto.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remover foto" })).toBeNull();
  });

  it("envia a foto escolhida e atualiza a sessão", async () => {
    enviarFotoPerfil.mockResolvedValue({ ...ana, fotoVersao: "v1" });
    renderComToast(<FotoPerfil />);
    const escolhida = arquivo("eu.png", "image/png");

    fireEvent.change(screen.getByLabelText("Escolher foto"), { target: { files: [escolhida] } });

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Foto atualizada.")
    );
    expect(enviarFotoPerfil).toHaveBeenCalledWith(escolhida);
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, fotoVersao: "v1" });
  });

  it("recusa tipo inválido sem chamar o servidor", () => {
    renderComToast(<FotoPerfil />);
    fireEvent.change(screen.getByLabelText("Escolher foto"), { target: { files: [arquivo("eu.gif", "image/gif")] } });
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Use uma imagem JPEG, PNG ou WebP.");
    expect(enviarFotoPerfil).not.toHaveBeenCalled();
  });

  it("remove a foto existente", async () => {
    useAuth.mockReturnValue({ usuario: { ...ana, fotoVersao: "v1" }, atualizarUsuario });
    removerFotoPerfil.mockResolvedValue();
    renderComToast(<FotoPerfil />);

    fireEvent.click(screen.getByRole("button", { name: "Remover foto" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Foto removida.")
    );
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, fotoVersao: null });
  });

  it("mostra a mensagem do servidor quando o envio falha", async () => {
    enviarFotoPerfil.mockRejectedValue({ response: { data: { mensagem: "Envie uma imagem JPEG, PNG ou WebP" } } });
    renderComToast(<FotoPerfil />);
    fireEvent.change(screen.getByLabelText("Escolher foto"), { target: { files: [arquivo("eu.png", "image/png")] } });
    expect((await screen.findByRole("alert")).textContent).toContain("Envie uma imagem JPEG, PNG ou WebP");
  });
});
