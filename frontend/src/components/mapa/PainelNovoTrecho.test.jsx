import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PainelNovoTrecho from "./PainelNovoTrecho";

afterEach(cleanup);

const pontos = [
  { lat: -8.0631, lng: -34.8711 },
  { lat: -8.064, lng: -34.872 },
];

function renderizar(sobrescrever = {}) {
  const aoSalvar = vi.fn();
  render(
    <PainelNovoTrecho
      pontos={pontos}
      comprimento={130}
      motivoInvalido={null}
      salvando={false}
      aoDesfazer={vi.fn()}
      aoLimpar={vi.fn()}
      aoCancelar={vi.fn()}
      aoSalvar={aoSalvar}
      {...sobrescrever}
    />
  );
  return { aoSalvar };
}

describe("PainelNovoTrecho", () => {
  it("não pede região e salva só com o nome", () => {
    const { aoSalvar } = renderizar();

    expect(screen.queryByLabelText("Região")).toBeNull();
    fireEvent.change(screen.getByLabelText("Nome do trecho"), { target: { value: "  Rua da Aurora " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar trecho" }));

    expect(aoSalvar).toHaveBeenCalledWith({ nome: "Rua da Aurora" });
  });

  it("não deixa salvar sem nome ou com o traçado inválido", () => {
    renderizar({ motivoInvalido: "Marque pelo menos 2 pontos." });
    fireEvent.change(screen.getByLabelText("Nome do trecho"), { target: { value: "Rua da Aurora" } });
    expect(screen.getByRole("button", { name: "Salvar trecho" }).disabled).toBe(true);

    cleanup();
    renderizar();
    expect(screen.getByRole("button", { name: "Salvar trecho" }).disabled).toBe(true);
  });
});
