import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CartaoIndicador from "./CartaoIndicador";

afterEach(cleanup);

describe("CartaoIndicador", () => {
  it("mostra título, valor e detalhe", () => {
    render(<CartaoIndicador titulo="Trechos avaliados" valor="2 de 3" detalhe="67% do total" />);

    expect(screen.getByText("Trechos avaliados")).toBeTruthy();
    expect(screen.getByText("2 de 3")).toBeTruthy();
    expect(screen.getByText("67% do total")).toBeTruthy();
  });

  it("mostra o selo de faixa quando recebe um tom", () => {
    render(<CartaoIndicador titulo="Índice médio" valor="5,0" tom="medio" rotuloTom="Médio" />);

    expect(screen.getByText("Médio")).toBeTruthy();
  });

  it("não mostra selo quando não há tom", () => {
    render(<CartaoIndicador titulo="Avaliações" valor="4" rotuloTom="Médio" />);

    expect(screen.queryByText("Médio")).toBeNull();
  });
});