import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderComToast } from "../../test/renderComToast";
import { listarTrechosParaModeracao, moderarTrecho } from "../../services/trechoService";
import ListaModeracaoTrechos from "./ListaModeracaoTrechos";

vi.mock("../../services/trechoService", () => ({
  listarTrechosParaModeracao: vi.fn(),
  moderarTrecho: vi.fn(),
}));

const ativo = {
  id: "t1",
  nome: "Rua da Aurora",
  regiaoNome: "Recife Antigo",
  status: "ATIVO",
  indiceAtual: 7.25,
  totalAvaliacoes: 3,
  criadoEm: "2026-11-30T15:30:00Z",
  autorNome: "Maria Souza",
};
const inativo = { ...ativo, id: "t2", nome: "Av. Norte", status: "INATIVO", criadoEm: null, autorNome: null };

function resposta(itens, total = itens.length) {
  return { itens, pagina: 0, tamanho: 20, total };
}

describe("ListaModeracaoTrechos", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("mostra nome, região, autor, data, avaliações e status", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo, inativo]));
    renderComToast(<ListaModeracaoTrechos />);

    expect(await screen.findByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getAllByText("Recife Antigo", { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText("Maria Souza", { exact: false })).toBeTruthy();
    expect(screen.getByText("Autor removido ou anônimo", { exact: false })).toBeTruthy();
    expect(screen.getByText("30/11/2026", { exact: false })).toBeTruthy();
    expect(screen.getByText("Data desconhecida", { exact: false })).toBeTruthy();
    expect(screen.getAllByText("3 avaliações", { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText("Ativo")).toBeTruthy();
    expect(screen.getByText("Inativo")).toBeTruthy();
  });

  it("mostra Sem região para trecho cadastrado sem região", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([{ ...ativo, regiaoNome: null }]));
    renderComToast(<ListaModeracaoTrechos />);

    expect(await screen.findByText(/^Sem região ·/)).toBeTruthy();
  });

  it("filtro de status refaz a busca", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.change(screen.getByLabelText("Status do trecho"), { target: { value: "INATIVO" } });
    await waitFor(() =>
      expect(listarTrechosParaModeracao).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "INATIVO", pagina: 0 })
      )
    );
  });

  const abrirInativar = () => {
    fireEvent.click(screen.getByRole("button", { name: "Inativar" }));
    return screen.getByRole("dialog", { name: "Inativar trecho" });
  };

  it("Inativar pede confirmação, chama PATCH com INATIVO e atualiza o item sem recarregar", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockResolvedValue({ ...ativo, status: "INATIVO" });
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    const dialogo = abrirInativar();
    expect(dialogo.textContent).toContain("Inativar este trecho?");
    expect(moderarTrecho).not.toHaveBeenCalled();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Inativar" }));

    expect(await screen.findByRole("button", { name: "Reativar" })).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t1", { status: "INATIVO" });
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Trecho inativado.");
    expect(listarTrechosParaModeracao).toHaveBeenCalledTimes(1);
  });

  it("cancelar a confirmação não chama o PATCH", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(within(abrirInativar()).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(moderarTrecho).not.toHaveBeenCalled();
  });

  it("Reativar é direto, sem confirmação", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([inativo]));
    moderarTrecho.mockResolvedValue({ ...inativo, status: "ATIVO" });
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Av. Norte");

    fireEvent.click(screen.getByRole("button", { name: "Reativar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await screen.findByRole("button", { name: "Inativar" })).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t2", { status: "ATIVO" });
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Trecho reativado.");
  });

  it("Renomear abre modal com foco no campo e salva o nome sem espaços nas pontas", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockResolvedValue({ ...ativo, nome: "Rua da Aurora (trecho norte)" });
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    const dialogo = screen.getByRole("dialog", { name: "Renomear trecho" });
    const campo = within(dialogo).getByLabelText("Novo nome do trecho");
    expect(campo.value).toBe("Rua da Aurora");
    expect(document.activeElement).toBe(campo);
    fireEvent.change(campo, { target: { value: "  Rua da Aurora (trecho norte)  " } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Salvar nome" }));

    expect(await screen.findByText("Rua da Aurora (trecho norte)")).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t1", { nome: "Rua da Aurora (trecho norte)" });
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Nome do trecho atualizado.");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("Renomear com nome vazio não envia e Esc cancela", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    fireEvent.change(screen.getByLabelText("Novo nome do trecho"), { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Salvar nome" }).disabled).toBe(true);

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(moderarTrecho).not.toHaveBeenCalled();
  });

  it("erro ao inativar avisa por toast e reativa o botão", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockRejectedValue({ response: { data: { mensagem: "Sem permissão" } } });
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    const dialogo = abrirInativar();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Inativar" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Sem permissão")
    );
    expect(within(dialogo).getByRole("button", { name: "Inativar" }).disabled).toBe(false);
  });

  it("erro ao renomear avisa por toast e mantém o modal aberto", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockRejectedValue(new Error("rede"));
    renderComToast(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar nome" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain(
        "Não foi possível alterar o trecho. Tente novamente."
      )
    );
    expect(screen.getByRole("dialog", { name: "Renomear trecho" })).toBeTruthy();
  });

  it("mostra skeleton no carregamento inicial", () => {
    listarTrechosParaModeracao.mockReturnValue(new Promise(() => {}));
    renderComToast(<ListaModeracaoTrechos />);
    expect(screen.getByRole("status").textContent).toContain("Carregando...");
  });

  it("trata lista vazia e erro de listagem com Tentar de novo", async () => {
    listarTrechosParaModeracao.mockRejectedValueOnce(new Error("rede")).mockResolvedValueOnce(resposta([]));
    renderComToast(<ListaModeracaoTrechos />);

    fireEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Nenhum trecho encontrado.")).toBeTruthy();
  });
});
