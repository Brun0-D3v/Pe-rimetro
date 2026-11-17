import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import BarrasPorItem from "./BarrasPorItem";

afterEach(cleanup);

const itens = [
  { id: "a", rotulo: "Calçada", valor: 5, texto: "5,0", cor: "#fbbf24" },
  { id: "b", rotulo: "Iluminação", valor: 0, texto: "sem dados", cor: "#60a5fa" },
];

describe("BarrasPorItem", () => {
  it("mostra rótulo e texto de cada item", () => {
    render(<BarrasPorItem titulo="Médias por dimensão" itens={itens} maximo={10} />);

    expect(screen.getByRole("heading", { name: "Médias por dimensão" })).toBeTruthy();
    expect(screen.getByText("Calçada")).toBeTruthy();
    expect(screen.getByText("5,0")).toBeTruthy();
    expect(screen.getByText("sem dados")).toBeTruthy();
  });

  it("a largura da barra é proporcional ao máximo", () => {
    render(<BarrasPorItem titulo="Médias" itens={itens} maximo={10} />);

    expect(screen.getByTestId("barra-a").style.width).toBe("50%");
    expect(screen.getByTestId("barra-b").style.width).toBe("0%");
  });

  it("limita a barra a 100% e trata máximo zero", () => {
    const { rerender } = render(
      <BarrasPorItem titulo="Médias" itens={[{ id: "x", rotulo: "X", valor: 20, texto: "20", cor: "#000" }]} maximo={10} />,
    );
    expect(screen.getByTestId("barra-x").style.width).toBe("100%");

    rerender(
      <BarrasPorItem titulo="Médias" itens={[{ id: "x", rotulo: "X", valor: 3, texto: "3", cor: "#000" }]} maximo={0} />,
    );
    expect(screen.getByTestId("barra-x").style.width).toBe("0%");
  });

  it("sem itens mostra o aviso", () => {
    render(<BarrasPorItem titulo="Médias" itens={[]} maximo={10} vazio="Nada por aqui." />);

    expect(screen.getByText("Nada por aqui.")).toBeTruthy();
  });
});