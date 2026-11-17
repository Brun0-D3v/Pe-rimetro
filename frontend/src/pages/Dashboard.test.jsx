import { cleanup, render, screen } from "@testing-library/react";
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
  mediasPorDimensao: [],
  totalOcorrencias: 2,
  ocorrenciasPorCategoria: [],
  regioes: [],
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