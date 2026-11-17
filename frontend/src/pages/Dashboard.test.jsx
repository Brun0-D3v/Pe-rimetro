import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCategorias } from "../hooks/useCategorias";
import { useIndicadores } from "../hooks/useIndicadores";
import { useRegioes } from "../hooks/useRegioes";
import Dashboard from "./Dashboard";

vi.mock("../hooks/useIndicadores", () => ({ useIndicadores: vi.fn() }));
vi.mock("../hooks/useRegioes", () => ({ useRegioes: vi.fn() }));
vi.mock("../hooks/useCategorias", () => ({ useCategorias: vi.fn() }));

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

function preparar(sobrescrever = {}) {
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
    expect(dentro.getByText("sem avaliações (1 trechos)")).toBeTruthy();
    expect(dentro.getByTestId("barra-r2").style.width).toBe("0%");
    expect(dentro.getByTestId("barra-r1").style.width).toBe("84%");

    expect(dentro.getByText("Buraco na calçada")).toBeTruthy();
    expect(dentro.getByText("6")).toBeTruthy();
    expect(dentro.getByTestId("barra-c1").style.width).toBe("100%");
    expect(dentro.getByTestId("barra-c2").style.width).toBe("50%");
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
});