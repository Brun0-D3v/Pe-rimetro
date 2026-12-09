import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderComToast } from "../../test/renderComToast";
import { editarOcorrencia, excluirOcorrencia } from "../../services/ocorrenciaService";
import { buscarMinhasOcorrencias } from "../../services/usuarioService";
import MinhasOcorrencias from "./MinhasOcorrencias";

const CAT_BURACO = "3f6c2a10-8b1e-4c57-9d2a-1a2b3c4d5e61";
const CAT_CALCADA = "7d9e4b22-5f30-4a8c-b6e1-9c8d7e6f5a42";

vi.mock("../../services/usuarioService", () => ({ buscarMinhasOcorrencias: vi.fn() }));
vi.mock("../../services/ocorrenciaService", () => ({
  editarOcorrencia: vi.fn(),
  excluirOcorrencia: vi.fn(),
  listarCategorias: vi.fn(),
}));
const mockCategorias = vi.hoisted(() => ({
  lista: [
    { id: "3f6c2a10-8b1e-4c57-9d2a-1a2b3c4d5e61", nome: "Buraco" },
    { id: "7d9e4b22-5f30-4a8c-b6e1-9c8d7e6f5a42", nome: "Calçada quebrada" },
  ],
}));
const mockUseCategorias = vi.hoisted(() => vi.fn());
const montagensDeCategorias = vi.hoisted(() => ({ n: 0 }));
vi.mock("../../hooks/useCategorias", () => ({ useCategorias: mockUseCategorias }));
vi.mock("../../hooks/useImagemAutenticada", () => ({
  useImagemAutenticada: (id) => ({ url: `blob:foto-${id}`, erro: null }),
}));

const visivel = {
  id: "o1",
  trechoId: "t1",
  trechoNome: "Rua da Aurora",
  categoria: { id: CAT_BURACO, nome: "Buraco" },
  descricao: "Buraco grande",
  status: "VISIVEL",
  fotos: [{ id: "f1" }],
  criadoEm: "2026-11-05T15:30:00Z",
};
const oculta = { ...visivel, id: "o2", trechoNome: "Av. Norte", status: "OCULTA", fotos: [] };

function respostaCom(itens, total = itens.length) {
  return { itens, pagina: 0, tamanho: 20, total };
}

function montar() {
  return renderComToast(<MinhasOcorrencias />, { rota: "/" });
}

describe("MinhasOcorrencias", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    montagensDeCategorias.n = 0;
    mockUseCategorias.mockImplementation(() => {
      useEffect(() => {
        montagensDeCategorias.n += 1;
      }, []);
      return { categorias: mockCategorias.lista, carregando: false, erro: null };
    });
    mockCategorias.lista = [
      { id: CAT_BURACO, nome: "Buraco" },
      { id: CAT_CALCADA, nome: "Calçada quebrada" },
    ];
  });
  afterEach(cleanup);

  it("lista com categoria, miniatura, data e selo de visibilidade", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel, oculta]));
    montar();

    expect(await screen.findByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getAllByText("Buraco").length).toBeGreaterThan(0);
    expect(screen.getByText("Visível")).toBeTruthy();
    expect(screen.getByText("Oculta pela moderação")).toBeTruthy();
    expect(screen.getAllByText(/05\/11\/2026/).length).toBeGreaterThan(0);
    expect(screen.getByRole("img").getAttribute("src")).toBe("blob:foto-f1");
  });

  it("busca as categorias uma única vez para uma lista com vários itens", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel, { ...visivel, id: "o3", trechoNome: "Rua Nova" }, oculta]));
    montar();
    await screen.findByText("Rua Nova");

    expect(screen.getAllByRole("link", { name: "Ver no mapa" })).toHaveLength(3);
    // O hook é montado só no componente da lista, não em cada item.
    expect(montagensDeCategorias.n).toBe(1);
  });

  it("mostra o estado vazio", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([]));
    montar();
    expect(await screen.findByText("Você ainda não reportou nenhum problema.")).toBeTruthy();
  });

  it("refaz a busca ao filtrar por visibilidade", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    await screen.findByText("Rua da Aurora");
    expect(buscarMinhasOcorrencias).toHaveBeenLastCalledWith({ status: undefined, pagina: 0, tamanho: 20 });

    fireEvent.change(screen.getByLabelText("Visibilidade"), { target: { value: "OCULTA" } });

    await waitFor(() =>
      expect(buscarMinhasOcorrencias).toHaveBeenLastCalledWith({ status: "OCULTA", pagina: 0, tamanho: 20 })
    );
  });

  it("tem link Ver no mapa para o trecho", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    const link = await screen.findByRole("link", { name: "Ver no mapa" });
    expect(link.getAttribute("href")).toBe("/app?trecho=t1");
  });

  it("editar e excluir só aparecem quando VISIVEL", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel, oculta]));
    montar();
    await screen.findByText("Av. Norte");
    expect(screen.getAllByRole("button", { name: "Editar" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Excluir" })).toHaveLength(1);
  });

  it("excluir abre o modal; confirmado chama DELETE, o item sai da lista e avisa", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    excluirOcorrencia.mockResolvedValue();
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(excluirOcorrencia).not.toHaveBeenCalled();
    const dialogo = screen.getByRole("dialog", { name: "Excluir ocorrência" });
    expect(dialogo.textContent).toContain("Excluir esta ocorrência?");

    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() => expect(excluirOcorrencia).toHaveBeenCalledWith("o1"));
    await waitFor(() => expect(screen.queryByText("Rua da Aurora")).toBeNull());
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Ocorrência excluída.");
  });

  it("cancelar a exclusão não chama DELETE", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    await screen.findByText("Rua da Aurora");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Excluir ocorrência" })).getByRole("button", { name: "Cancelar" }));
    expect(excluirOcorrencia).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Rua da Aurora")).toBeTruthy();
  });

  it("falha ao excluir mostra a mensagem do servidor como aviso e mantém o modal", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    excluirOcorrencia.mockRejectedValue({ response: { data: { mensagem: "Ocorrência já foi ocultada." } } });
    montar();
    await screen.findByText("Rua da Aurora");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Ocorrência já foi ocultada.");
    expect(screen.getByRole("dialog", { name: "Excluir ocorrência" })).toBeTruthy();
  });

  it("editar abre o modal com categoria e descrição preenchidas; salvar chama PUT, fecha e avisa", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    editarOcorrencia.mockResolvedValue({
      ...visivel,
      categoria: { id: CAT_CALCADA, nome: "Calçada quebrada" },
      descricao: "Calçada destruída",
    });
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const dialogo = screen.getByRole("dialog", { name: "Editar ocorrência" });
    expect(within(dialogo).getByLabelText("Categoria").value).toBe(CAT_BURACO);
    expect(within(dialogo).getByLabelText("Descrição").value).toBe("Buraco grande");

    fireEvent.change(within(dialogo).getByLabelText("Categoria"), { target: { value: CAT_CALCADA } });
    fireEvent.change(within(dialogo).getByLabelText("Descrição"), { target: { value: "Calçada destruída" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(editarOcorrencia).toHaveBeenCalledWith("o1", { categoriaId: CAT_CALCADA, descricao: "Calçada destruída" })
    );
    expect(await screen.findByText("Calçada quebrada")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Ocorrência atualizada.");
  });

  it("falha ao editar mantém o modal aberto e mostra o erro como aviso", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    editarOcorrencia.mockRejectedValue(new Error("rede"));
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Não foi possível salvar a alteração. Tente novamente."
    );
    expect(screen.getByRole("dialog", { name: "Editar ocorrência" })).toBeTruthy();
  });

  it("após salvar mostra a descrição normalizada devolvida pelo servidor", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    editarOcorrencia.mockResolvedValue({ ...visivel, descricao: "Texto normalizado" });
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Descrição"), { target: { value: "  Texto normalizado  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Texto normalizado")).toBeTruthy();
  });
  it("enquanto as categorias carregam, mantém a categoria atual como opção do select", async () => {
    mockCategorias.lista = [];
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    await screen.findByText("Rua da Aurora");
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const select = screen.getByLabelText("Categoria");
    expect(select.value).toBe(CAT_BURACO);
    expect(select.options).toHaveLength(1);
  });

  it("editar foca a categoria e Esc fecha o modal sem salvar", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(document.activeElement).toBe(screen.getByLabelText("Categoria"));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(editarOcorrencia).not.toHaveBeenCalled();
  });

  it("sem conexão explica o motivo e sugere a solução, com Tentar de novo", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ code: "ERR_NETWORK" });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Sem conexão com o servidor");
    expect(alerta.textContent).toContain("internet pode ter caído");
    expect(alerta.textContent).toContain("O que fazer:");
    expect(alerta.textContent).toContain("Confira sua conexão");

    buscarMinhasOcorrencias.mockResolvedValueOnce(respostaCom([visivel]));
    fireEvent.click(within(alerta).getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Rua da Aurora")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("erro 500 diz que o problema é do servidor", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ response: { status: 500 } });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("O servidor teve um problema");
    expect(alerta.textContent).toContain("nosso lado");
    expect(within(alerta).getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });

  it("sessão expirada oferece Entrar novamente em vez de Tentar de novo", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ response: { status: 401 } });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Sua sessão expirou");
    const link = within(alerta).getByRole("link", { name: "Entrar novamente" });
    expect(link.getAttribute("href")).toBe("/entrar");
    expect(within(alerta).queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("erro desconhecido mostra o texto genérico com o código recebido", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ response: { status: 418 } });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Não foi possível carregar suas ocorrências");
    expect(alerta.textContent).toContain("418");
  });
});
