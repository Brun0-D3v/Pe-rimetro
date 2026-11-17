import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCategorias } from "../hooks/useCategorias";
import { useHistoricoTrecho } from "../hooks/useHistoricoTrecho";
import { useIndicadores } from "../hooks/useIndicadores";
import { useRegioes } from "../hooks/useRegioes";
import { useTrechosCriticos } from "../hooks/useTrechosCriticos";
import Dashboard from "./Dashboard";

vi.mock("../hooks/useIndicadores", () => ({ useIndicadores: vi.fn() }));
vi.mock("../hooks/useRegioes", () => ({ useRegioes: vi.fn() }));
vi.mock("../hooks/useCategorias", () => ({ useCategorias: vi.fn() }));
vi.mock("../hooks/useTrechosCriticos", () => ({ useTrechosCriticos: vi.fn() }));
vi.mock("../hooks/useHistoricoTrecho", () => ({ useHistoricoTrecho: vi.fn() }));
// A lista de ocorrências tem teste próprio; aqui só registramos os filtros que a página repassa.
vi.mock("../components/dashboard/OcorrenciasDoDashboard", () => ({
  default: ({ regiaoId, categoriaId }) => <div data-testid="ocorrencias">{`${regiaoId}|${categoriaId}`}</div>,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const indicadores = {
  totalTrechos: 3,
  trechosAvaliados: 2,
  totalAvaliacoes: 4,
  indiceMedio: 5,
  classificacaoMedia: "MEDIO",
  distribuicao: { bom: 1, medio: 0, ruim: 1, semAvaliacao: 1 },
  mediasPorDimensao: [
    { dimensao: "CALCADA", media: 7.5, classificacao: "MEDIO" },
    { dimensao: "ACESSIBILIDADE", media: 3.2, classificacao: "RUIM" },
    { dimensao: "ILUMINACAO", media: null },
  ],
  totalOcorrencias: 2,
  ocorrenciasPorCategoria: [
    { categoriaId: "c1", nome: "Buraco na calçada", total: 6 },
    { categoriaId: "c2", nome: "Falta de rampa", total: 3 },
  ],
  regioes: [
    { regiaoId: "r1", nome: "Centro", totalTrechos: 2, trechosAvaliados: 2, indiceMedio: 8.4, classificacao: "BOM" },
    { regiaoId: "r2", nome: "Bairro Novo", totalTrechos: 1, trechosAvaliados: 0 },
  ],
};

const criticos = [
  { trechoId: "t1", nome: "Rua da Aurora", regiaoNome: "Centro", valor: 2, classificacao: "RUIM", totalAvaliacoes: 3 },
  { trechoId: "t2", nome: "Rua Nova", regiaoNome: "Centro", valor: 8, classificacao: "BOM", totalAvaliacoes: 1 },
];

function historicoDe(nome) {
  return { trechoNome: nome, pontos: [{ criadoEm: "2026-11-01T10:00:00Z", indice: 2, totalAvaliacoes: 1 }] };
}

function preparar(sobrescrever = {}) {
  useTrechosCriticos.mockReturnValue({ dados: [], carregando: false, erro: false, tentarNovamente: vi.fn() });
  useHistoricoTrecho.mockReturnValue({ dados: null, carregando: false, erro: false, tentarNovamente: vi.fn() });
  useRegioes.mockReturnValue({ regioes: [], carregando: false, erro: null });
  useCategorias.mockReturnValue({ categorias: [], carregando: false, erro: null });
  useIndicadores.mockReturnValue({
    dados: indicadores,
    carregando: false,
    erro: false,
    tentarNovamente: vi.fn(),
    ...sobrescrever,
  });
}

describe("Dashboard", () => {
  it("mostra os cartões com os totais", () => {
    preparar();

    render(<Dashboard />);

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByText("2 de 3")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
    expect(screen.getByText("5,0")).toBeTruthy();
  });

  it("mostra distribuição, médias por dimensão, regiões e problemas por categoria", () => {
    preparar();

    render(<Dashboard />);

    const secao = screen.getByRole("region", { name: "Distribuição e médias" });
    const dentro = within(secao);

    expect(dentro.getByText("Bom: 1")).toBeTruthy();
    expect(dentro.getByText("Sem avaliações: 1")).toBeTruthy();

    expect(dentro.getByText("Calçada")).toBeTruthy();
    expect(dentro.getByText("7,5")).toBeTruthy();
    expect(dentro.getByText("3,2")).toBeTruthy();
    expect(dentro.queryByTestId("barra-ILUMINACAO")).toBeNull();

    expect(dentro.getByText("Centro")).toBeTruthy();
    expect(dentro.getByText("8,4 · 2 de 2 avaliados")).toBeTruthy();
    expect(dentro.getByText("sem avaliações (1 trecho)")).toBeTruthy();
    expect(dentro.getByTestId("barra-r2").style.width).toBe("0%");
    expect(dentro.getByTestId("barra-r1").style.width).toBe("84%");

    expect(dentro.getByText("Buraco na calçada")).toBeTruthy();
    expect(dentro.getByText("6")).toBeTruthy();
    expect(dentro.getByTestId("barra-c1").style.width).toBe("100%");
    expect(dentro.getByTestId("barra-c2").style.width).toBe("50%");
  });

  it("usa o plural de trechos só quando há mais de um", () => {
    preparar({
      dados: {
        ...indicadores,
        regioes: [
          { regiaoId: "r2", nome: "Bairro Novo", totalTrechos: 1, trechosAvaliados: 0 },
          { regiaoId: "r3", nome: "Vila Velha", totalTrechos: 3, trechosAvaliados: 0 },
        ],
      },
    });

    render(<Dashboard />);

    expect(screen.getByText("sem avaliações (1 trecho)")).toBeTruthy();
    expect(screen.getByText("sem avaliações (3 trechos)")).toBeTruthy();
  });

  it("não mostra o ranking antigo de trechos críticos enquanto o novo carrega", () => {
    preparar();
    useTrechosCriticos.mockReturnValue({ dados: criticos, carregando: true, erro: false, tentarNovamente: vi.fn() });

    render(<Dashboard />);

    expect(screen.queryByText("Rua da Aurora")).toBeNull();
    expect(screen.queryByText("Rua Nova")).toBeNull();
  });

  it("mostra o ranking de trechos críticos quando terminou de carregar", () => {
    preparar();
    useTrechosCriticos.mockReturnValue({ dados: criticos, carregando: false, erro: false, tentarNovamente: vi.fn() });

    render(<Dashboard />);

    expect(screen.getByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getByText("Rua Nova")).toBeTruthy();
  });

  it("marca os indicadores como atualizando enquanto recarrega e mantém os números", () => {
    preparar({ carregando: true });

    const { container } = render(<Dashboard />);

    expect(screen.getByRole("status").textContent).toBe("Atualizando...");
    expect(container.querySelector("[aria-busy]").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("2 de 3")).toBeTruthy();
  });

  it("não mostra o aviso de atualização quando os indicadores estão prontos", () => {
    preparar({ carregando: false });

    const { container } = render(<Dashboard />);

    expect(screen.queryByText("Atualizando...")).toBeNull();
    expect(container.querySelector("[aria-busy]").getAttribute("aria-busy")).not.toBe("true");
  });

  it("mostra erro com botão de tentar de novo quando os indicadores falham", () => {
    preparar({ dados: null, erro: true });

    render(<Dashboard />);

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });

  it("pede os indicadores da região escolhida no filtro", async () => {
    preparar();
    const { fireEvent } = await import("@testing-library/react");
    useRegioes.mockReturnValue({ regioes: [{ id: "r1", nome: "Centro" }], carregando: false, erro: null });

    render(<Dashboard />);
    expect(useIndicadores).toHaveBeenLastCalledWith("");

    fireEvent.change(screen.getByLabelText("Região"), { target: { value: "r1" } });

    expect(useIndicadores).toHaveBeenLastCalledWith("r1");
  });

  it("passa a região e a dimensão do filtro para os trechos críticos", () => {
    preparar();
    useRegioes.mockReturnValue({ regioes: [{ id: "r1", nome: "Centro" }], carregando: false, erro: null });

    render(<Dashboard />);
    expect(useTrechosCriticos).toHaveBeenLastCalledWith({ regiaoId: "", dimensao: "" });

    fireEvent.change(screen.getByLabelText("Região"), { target: { value: "r1" } });
    expect(useTrechosCriticos).toHaveBeenLastCalledWith({ regiaoId: "r1", dimensao: "" });

    fireEvent.change(screen.getByLabelText("Dimensão do índice"), { target: { value: "ILUMINACAO" } });
    expect(useTrechosCriticos).toHaveBeenLastCalledWith({ regiaoId: "r1", dimensao: "ILUMINACAO" });
    expect(screen.getByRole("heading", { name: "Trechos mais críticos em Iluminação" })).toBeTruthy();
  });

  it("escolher um trecho pede o histórico dele e fechar volta a não pedir nenhum", () => {
    preparar();
    useTrechosCriticos.mockReturnValue({ dados: criticos, carregando: false, erro: false, tentarNovamente: vi.fn() });
    useHistoricoTrecho.mockImplementation((id) => ({
      dados: id ? historicoDe("Rua da Aurora") : null,
      carregando: false,
      erro: false,
      tentarNovamente: vi.fn(),
    }));

    render(<Dashboard />);
    expect(useHistoricoTrecho).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Ver histórico de Rua da Aurora" }));

    expect(useHistoricoTrecho).toHaveBeenLastCalledWith("t1");
    expect(screen.getByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Fechar histórico" }));

    expect(useHistoricoTrecho).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeNull();
  });

  it("trocar a região limpa o trecho escolhido", () => {
    preparar();
    useRegioes.mockReturnValue({ regioes: [{ id: "r1", nome: "Centro" }], carregando: false, erro: null });
    useTrechosCriticos.mockReturnValue({ dados: criticos, carregando: false, erro: false, tentarNovamente: vi.fn() });
    useHistoricoTrecho.mockImplementation((id) => ({
      dados: id ? historicoDe("Rua da Aurora") : null,
      carregando: false,
      erro: false,
      tentarNovamente: vi.fn(),
    }));

    render(<Dashboard />);
    fireEvent.click(screen.getByRole("button", { name: "Ver histórico de Rua da Aurora" }));
    expect(useHistoricoTrecho).toHaveBeenLastCalledWith("t1");

    fireEvent.change(screen.getByLabelText("Região"), { target: { value: "r1" } });

    expect(useHistoricoTrecho).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeNull();
  });

  it("trocar a dimensão mantém o trecho escolhido", () => {
    preparar();
    useTrechosCriticos.mockReturnValue({ dados: criticos, carregando: false, erro: false, tentarNovamente: vi.fn() });
    useHistoricoTrecho.mockImplementation((id) => ({
      dados: id ? historicoDe("Rua da Aurora") : null,
      carregando: false,
      erro: false,
      tentarNovamente: vi.fn(),
    }));

    render(<Dashboard />);
    fireEvent.click(screen.getByRole("button", { name: "Ver histórico de Rua da Aurora" }));
    fireEvent.change(screen.getByLabelText("Dimensão do índice"), { target: { value: "CALCADA" } });

    expect(useHistoricoTrecho).toHaveBeenLastCalledWith("t1");
  });

  it("enquanto carrega o histórico do novo trecho não mostra o do anterior", () => {
    preparar();
    useTrechosCriticos.mockReturnValue({ dados: criticos, carregando: false, erro: false, tentarNovamente: vi.fn() });
    // imita useDadosRemotos: ao trocar de trecho, mantém os dados antigos com carregando: true
    useHistoricoTrecho.mockImplementation((id) => {
      if (id === "t1") return { dados: historicoDe("Rua da Aurora"), carregando: false, erro: false, tentarNovamente: vi.fn() };
      if (id === "t2") return { dados: historicoDe("Rua da Aurora"), carregando: true, erro: false, tentarNovamente: vi.fn() };
      return { dados: null, carregando: false, erro: false, tentarNovamente: vi.fn() };
    });

    render(<Dashboard />);
    fireEvent.click(screen.getByRole("button", { name: "Ver histórico de Rua da Aurora" }));
    expect(screen.getByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ver histórico de Rua Nova" }));

    expect(screen.queryByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Histórico do trecho" })).toBeTruthy();
    expect(screen.getByText("Carregando...")).toBeTruthy();
  });

  it("passa a região e a categoria do filtro para a seção de ocorrências", () => {
    preparar();
    useRegioes.mockReturnValue({ regioes: [{ id: "r1", nome: "Centro" }], carregando: false, erro: null });
    useCategorias.mockReturnValue({ categorias: [{ id: "c1", nome: "Buraco na calçada" }], carregando: false, erro: null });

    render(<Dashboard />);
    expect(screen.getByTestId("ocorrencias").textContent).toBe("|");

    fireEvent.change(screen.getByLabelText("Região"), { target: { value: "r1" } });
    expect(screen.getByTestId("ocorrencias").textContent).toBe("r1|");

    fireEvent.change(screen.getByLabelText("Categoria de ocorrência"), { target: { value: "c1" } });
    expect(screen.getByTestId("ocorrencias").textContent).toBe("r1|c1");
  });
});
