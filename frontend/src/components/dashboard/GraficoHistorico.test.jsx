import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GraficoHistorico from "./GraficoHistorico";

afterEach(cleanup);

const historico = {
  trechoNome: "Rua da Aurora",
  pontos: [
    { criadoEm: "2026-11-01T10:00:00Z", indice: 2, totalAvaliacoes: 1 },
    { criadoEm: "2026-11-05T10:00:00Z", indice: 5, totalAvaliacoes: 2 },
  ],
};

function renderizar(sobrescrever = {}) {
  return render(
    <GraficoHistorico
      historico={historico}
      carregando={false}
      erro={false}
      aoTentarNovamente={vi.fn()}
      aoFechar={vi.fn()}
      {...sobrescrever}
    />
  );
}

function pontosDaLinha(container) {
  return container
    .querySelector("polyline")
    .getAttribute("points")
    .split(" ")
    .map((par) => par.split(",").map(Number));
}

describe("GraficoHistorico", () => {
  it("mostra o nome do trecho e uma descrição acessível do gráfico", () => {
    renderizar();

    expect(screen.getByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeTruthy();
    expect(
      screen.getByRole("img", { name: "Índice acumulado de 2,0 para 5,0 em 2 avaliações" })
    ).toBeTruthy();
  });

  it("desenha a linha com o índice maior mais acima (y invertido)", () => {
    const { container } = renderizar();

    const [[x0, y0], [x1, y1]] = pontosDaLinha(container);

    // largura 560, margens esquerda 32 e direita 16; altura 200, topo 12 e baixo 24
    expect(x0).toBeCloseTo(32, 5);
    expect(x1).toBeCloseTo(544, 5);
    expect(y0).toBeCloseTo(143.2, 5);
    expect(y1).toBeCloseTo(94, 5);
    expect(y1).toBeLessThan(y0);
    expect(container.querySelectorAll("circle").length).toBe(2);
  });

  it("oferece a mesma informação em tabela", () => {
    renderizar();

    const linhas = within(screen.getByRole("table")).getAllByRole("row");

    // cabeçalho + 2 pontos
    expect(linhas.length).toBe(3);
    expect(within(linhas[1]).getByText("2,0")).toBeTruthy();
    expect(within(linhas[1]).getByText("1")).toBeTruthy();
    expect(within(linhas[2]).getByText("5,0")).toBeTruthy();
    expect(within(linhas[2]).getByText("2")).toBeTruthy();
    expect(screen.getByText("Índice acumulado a cada avaliação")).toBeTruthy();
  });

  it("com um único ponto explica que ainda não há evolução", () => {
    renderizar({ historico: { trechoNome: "Rua A", pontos: [historico.pontos[0]] } });

    expect(screen.getByText(/Só há uma avaliação/)).toBeTruthy();
    expect(screen.getByRole("img", { name: "Índice com uma única avaliação" })).toBeTruthy();
  });

  it("sem pontos avisa que o trecho não tem avaliações", () => {
    renderizar({ historico: { trechoNome: "Rua A", pontos: [] } });

    expect(screen.getByText("Este trecho ainda não tem avaliações.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("carregando sem histórico mostra o título genérico e o aviso", () => {
    renderizar({ historico: null, carregando: true });

    expect(screen.getByRole("heading", { name: "Histórico do trecho" })).toBeTruthy();
    expect(screen.getByText("Carregando...")).toBeTruthy();
  });

  it("fechar chama aoFechar", () => {
    const aoFechar = vi.fn();
    renderizar({ aoFechar });

    fireEvent.click(screen.getByRole("button", { name: "Fechar histórico" }));

    expect(aoFechar).toHaveBeenCalled();
  });

  it("mostra erro com nova tentativa", () => {
    const aoTentarNovamente = vi.fn();
    renderizar({ historico: null, erro: true, aoTentarNovamente });

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(aoTentarNovamente).toHaveBeenCalled();
  });
});
