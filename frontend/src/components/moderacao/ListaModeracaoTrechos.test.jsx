import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    render(<ListaModeracaoTrechos />);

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

  it("filtro de status refaz a busca", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.change(screen.getByLabelText("Status do trecho"), { target: { value: "INATIVO" } });
    await waitFor(() =>
      expect(listarTrechosParaModeracao).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "INATIVO", pagina: 0 })
      )
    );
  });

  it("Inativar chama PATCH com INATIVO e atualiza o item sem recarregar", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockResolvedValue({ ...ativo, status: "INATIVO" });
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Inativar" }));

    expect(await screen.findByRole("button", { name: "Reativar" })).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t1", { status: "INATIVO" });
    expect(listarTrechosParaModeracao).toHaveBeenCalledTimes(1);
  });

  it("Renomear salva o nome sem espaços nas pontas", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockResolvedValue({ ...ativo, nome: "Rua da Aurora (trecho norte)" });
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    const campo = screen.getByLabelText("Novo nome do trecho");
    expect(document.activeElement).toBe(campo);
    fireEvent.change(campo, { target: { value: "  Rua da Aurora (trecho norte)  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar nome" }));

    expect(await screen.findByText("Rua da Aurora (trecho norte)")).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t1", { nome: "Rua da Aurora (trecho norte)" });
  });

  it("Renomear com nome vazio não envia e Esc cancela", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    fireEvent.change(screen.getByLabelText("Novo nome do trecho"), { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Salvar nome" }).disabled).toBe(true);

    fireEvent.keyDown(screen.getByLabelText("Novo nome do trecho"), { key: "Escape" });
    expect(screen.queryByLabelText("Novo nome do trecho")).toBeNull();
    expect(moderarTrecho).not.toHaveBeenCalled();
  });

  it("erro no PATCH mostra a mensagem e reativa o botão", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockRejectedValue({ response: { data: { mensagem: "Sem permissão" } } });
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Inativar" }));

    expect(await screen.findByText("Sem permissão")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Inativar" }).disabled).toBe(false);
  });

  it("trata lista vazia e erro de listagem com Tentar de novo", async () => {
    listarTrechosParaModeracao.mockRejectedValueOnce(new Error("rede")).mockResolvedValueOnce(resposta([]));
    render(<ListaModeracaoTrechos />);

    fireEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Nenhum trecho encontrado.")).toBeTruthy();
  });
});
