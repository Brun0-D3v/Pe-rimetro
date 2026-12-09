import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderComToast } from "../../test/renderComToast";
import { alterarVisibilidade, listarParaModeracao } from "../../services/ocorrenciaService";
import ListaModeracao from "./ListaModeracao";

vi.mock("../../services/ocorrenciaService", () => ({
  listarParaModeracao: vi.fn(),
  alterarVisibilidade: vi.fn(),
}));
vi.mock("../../hooks/useImagemAutenticada", () => ({
  useImagemAutenticada: (id) => ({ url: `blob:foto-${id}`, erro: null }),
}));

const visivel = {
  id: "o1",
  trechoId: "t1",
  trechoNome: "Rua da Aurora",
  categoria: { id: "3f6c2a10-8b1e-4c57-9d2a-1a2b3c4d5e61", nome: "Buraco" },
  descricao: "Buraco grande",
  status: "VISIVEL",
  fotos: [{ id: "f1" }],
  criadoEm: "2026-11-05T15:30:00Z",
  autorNome: "Maria Souza",
};
const oculta = { ...visivel, id: "o2", trechoNome: "Av. Norte", status: "OCULTA", fotos: [], autorNome: null };

function resposta(itens, total = itens.length) {
  return { itens, pagina: 0, tamanho: 20, total };
}

describe("ListaModeracao", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("mostra foto, categoria, trecho, autor, data e status", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel, oculta]));
    renderComToast(<ListaModeracao />);

    expect(await screen.findByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getAllByText("Buraco", { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText("Maria Souza", { exact: false })).toBeTruthy();
    expect(screen.getByText("Autor removido", { exact: false })).toBeTruthy();
    expect(screen.getAllByText("05/11/2026", { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText("Visível")).toBeTruthy();
    expect(screen.getByText("Oculta")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("src")).toBe("blob:foto-f1");
  });

  it("filtro de status refaz a busca", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel]));
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    fireEvent.change(screen.getByLabelText("Visibilidade"), { target: { value: "OCULTA" } });
    await waitFor(() =>
      expect(listarParaModeracao).toHaveBeenLastCalledWith(expect.objectContaining({ status: "OCULTA", pagina: 0 }))
    );
    fireEvent.change(screen.getByLabelText("Visibilidade"), { target: { value: "VISIVEL" } });
    await waitFor(() =>
      expect(listarParaModeracao).toHaveBeenLastCalledWith(expect.objectContaining({ status: "VISIVEL" }))
    );
    fireEvent.change(screen.getByLabelText("Visibilidade"), { target: { value: "" } });
    await waitFor(() =>
      expect(listarParaModeracao).toHaveBeenLastCalledWith(expect.objectContaining({ status: undefined }))
    );
  });

  it("'Moderadas por mim' envia moderadasPorMim=true", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel]));
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByLabelText("Moderadas por mim"));
    await waitFor(() =>
      expect(listarParaModeracao).toHaveBeenLastCalledWith(expect.objectContaining({ moderadasPorMim: true }))
    );
  });

  it("item visível só tem Ocultar; item oculta só tem Reexibir", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel, oculta]));
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    expect(screen.getAllByRole("button", { name: "Ocultar" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Reexibir" })).toHaveLength(1);
  });

  const confirmarOcultar = () => {
    fireEvent.click(screen.getByRole("button", { name: "Ocultar" }));
    return screen.getByRole("dialog", { name: "Ocultar ocorrência" });
  };

  it("Ocultar pede confirmação, chama PATCH com OCULTA e atualiza o item sem recarregar", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel]));
    alterarVisibilidade.mockResolvedValue({ ...visivel, status: "OCULTA" });
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    const dialogo = confirmarOcultar();
    expect(dialogo.textContent).toContain("Ocultar esta ocorrência?");
    expect(alterarVisibilidade).not.toHaveBeenCalled();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Ocultar" }));

    expect(await screen.findByRole("button", { name: "Reexibir" })).toBeTruthy();
    expect(alterarVisibilidade).toHaveBeenCalledWith("o1", "OCULTA");
    expect(screen.queryByRole("button", { name: "Ocultar" })).toBeNull();
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Ocorrência ocultada.");
    expect(listarParaModeracao).toHaveBeenCalledTimes(1);
  });

  it("cancelar a confirmação não chama o PATCH", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel]));
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(within(confirmarOcultar()).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(alterarVisibilidade).not.toHaveBeenCalled();
  });

  it("Reexibir é direto, sem confirmação", async () => {
    listarParaModeracao.mockResolvedValue(resposta([oculta]));
    alterarVisibilidade.mockResolvedValue({ ...oculta, status: "VISIVEL" });
    renderComToast(<ListaModeracao />);
    await screen.findByText("Av. Norte");

    fireEvent.click(screen.getByRole("button", { name: "Reexibir" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await screen.findByRole("button", { name: "Ocultar" })).toBeTruthy();
    expect(alterarVisibilidade).toHaveBeenCalledWith("o2", "VISIVEL");
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Ocorrência restaurada.");
  });

  it("desabilita a confirmação durante a requisição (sem duplo clique)", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel]));
    let resolver;
    alterarVisibilidade.mockReturnValue(new Promise((r) => (resolver = r)));
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    const dialogo = confirmarOcultar();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Ocultar" }));
    const ocupado = within(dialogo).getByRole("button", { name: "Ocultando..." });
    expect(ocupado.disabled).toBe(true);
    fireEvent.click(ocupado);
    expect(alterarVisibilidade).toHaveBeenCalledTimes(1);
    resolver({ ...visivel, status: "OCULTA" });
    await screen.findByRole("button", { name: "Reexibir" });
  });

  it("erro no PATCH avisa por toast, mantém o modal e reativa o botão", async () => {
    listarParaModeracao.mockResolvedValue(resposta([visivel]));
    alterarVisibilidade.mockRejectedValue({ response: { data: { mensagem: "Sem permissão" } } });
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    const dialogo = confirmarOcultar();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Ocultar" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Sem permissão")
    );
    expect(within(dialogo).getByRole("button", { name: "Ocultar" }).disabled).toBe(false);
  });

  it("trata vazio, carregando e erro de listagem", async () => {
    listarParaModeracao.mockReturnValueOnce(new Promise(() => {}));
    const primeiro = renderComToast(<ListaModeracao />);
    expect(screen.getByRole("status").textContent).toContain("Carregando...");
    primeiro.unmount();

    listarParaModeracao.mockResolvedValueOnce(resposta([]));
    const segundo = renderComToast(<ListaModeracao />);
    expect(await screen.findByText("Nenhuma ocorrência encontrada.")).toBeTruthy();
    segundo.unmount();

    listarParaModeracao.mockRejectedValueOnce(new Error("falha"));
    renderComToast(<ListaModeracao />);
    expect(await screen.findByText("Não foi possível carregar as ocorrências.")).toBeTruthy();
  });

  it("Carregar mais busca a próxima página", async () => {
    listarParaModeracao.mockResolvedValueOnce(resposta([visivel], 2));
    listarParaModeracao.mockResolvedValueOnce(resposta([oculta], 2));
    renderComToast(<ListaModeracao />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    expect(await screen.findByText("Av. Norte")).toBeTruthy();
    expect(listarParaModeracao).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 1 }));
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });
});
