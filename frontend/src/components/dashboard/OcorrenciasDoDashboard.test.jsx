import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useOcorrenciasDoDashboard } from "../../hooks/useOcorrenciasDoDashboard";
import OcorrenciasDoDashboard from "./OcorrenciasDoDashboard";

vi.mock("../../hooks/useOcorrenciasDoDashboard", () => ({ useOcorrenciasDoDashboard: vi.fn() }));
vi.mock("../../services/ocorrenciaService", () => ({ urlDaFoto: (id) => `http://api/fotos/${id}` }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const item = {
  id: "o1",
  trechoNome: "Rua da Aurora",
  categoria: { id: "c1", nome: "Calçada quebrada" },
  descricao: "Buraco perto do poste",
  fotos: [{ id: "f1" }],
  criadoEm: "2026-11-10T15:00:00Z",
};

function estado(sobrescrever = {}) {
  return {
    itens: [item],
    total: 1,
    carregando: false,
    erro: false,
    temMais: false,
    carregarMais: vi.fn(),
    tentarNovamente: vi.fn(),
    ...sobrescrever,
  };
}

describe("OcorrenciasDoDashboard", () => {
  it("mostra categoria, trecho, descrição, foto e total, sem autor", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado());

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);

    expect(screen.getByRole("heading", { name: "Problemas reportados (1)" })).toBeTruthy();
    expect(screen.getByText("Calçada quebrada")).toBeTruthy();
    expect(screen.getByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getByText("Buraco perto do poste")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ampliar foto: Calçada quebrada" })).toBeTruthy();
    expect(screen.queryByText(/autor/i)).toBeNull();
  });

  it("repassa os filtros ao hook", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado());

    render(<OcorrenciasDoDashboard regiaoId="r1" categoriaId="c1" />);

    expect(useOcorrenciasDoDashboard).toHaveBeenLastCalledWith({ regiaoId: "r1", categoriaId: "c1" });
  });

  it("sem ocorrências mostra o aviso", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado({ itens: [], total: 0 }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);

    expect(screen.getByText("Nenhum problema reportado neste filtro.")).toBeTruthy();
  });

  it("carregar mais chama o hook", () => {
    const carregarMais = vi.fn();
    useOcorrenciasDoDashboard.mockReturnValue(estado({ total: 5, temMais: true, carregarMais }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);
    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(carregarMais).toHaveBeenCalled();
  });

  it("desabilita o carregar mais enquanto carrega", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado({ total: 5, temMais: true, carregando: true }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);

    expect(screen.getByRole("button", { name: "Carregar mais" }).disabled).toBe(true);
  });

  it("erro oferece tentar de novo", () => {
    const tentarNovamente = vi.fn();
    useOcorrenciasDoDashboard.mockReturnValue(estado({ itens: [], total: 0, erro: true, tentarNovamente }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(tentarNovamente).toHaveBeenCalled();
  });

  it("não mostra (0) no título enquanto a primeira página carrega", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado({ itens: [], total: 0, carregando: true }));
    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);
    expect(screen.getByRole("heading").textContent).toBe("Problemas reportados");
  });
});
