import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrechosCriticos from "./TrechosCriticos";

afterEach(cleanup);

const trechos = [
  { trechoId: "t1", nome: "Rua da Aurora", regiaoNome: "Centro", valor: 2, classificacao: "RUIM", totalAvaliacoes: 3 },
  { trechoId: "t2", nome: "Rua Nova", regiaoNome: "Centro", valor: 8, classificacao: "BOM", totalAvaliacoes: 1 },
];

function renderizar(sobrescrever = {}) {
  return render(
    <TrechosCriticos
      trechos={trechos}
      dimensao=""
      carregando={false}
      erro={false}
      aoTentarNovamente={vi.fn()}
      aoEscolher={vi.fn()}
      escolhidoId={null}
      {...sobrescrever}
    />
  );
}

describe("TrechosCriticos", () => {
  it("lista os trechos do pior para o melhor, com faixa e total de avaliações", () => {
    renderizar();

    expect(screen.getByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getByText("2,0 · Ruim")).toBeTruthy();
    expect(screen.getByText("8,0 · Bom")).toBeTruthy();
    expect(screen.getByText(/· 3 avaliações$/)).toBeTruthy();
    expect(screen.getByText(/· 1 avaliação$/)).toBeTruthy();
  });

  it("mostra Sem região para trecho cadastrado sem região", () => {
    renderizar({ trechos: [{ ...trechos[0], regiaoNome: null }] });

    expect(screen.getByText(/^Sem região ·/)).toBeTruthy();
  });

  it("numera o ranking na ordem recebida", () => {
    renderizar();

    const itens = screen.getAllByRole("listitem");

    expect(itens.length).toBe(2);
    expect(itens[0].textContent).toContain("1. Rua da Aurora");
    expect(itens[1].textContent).toContain("2. Rua Nova");
  });

  it("cada botão tem o nome do trecho no rótulo acessível", () => {
    renderizar();

    expect(screen.getByRole("button", { name: "Ver histórico de Rua da Aurora" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver histórico de Rua Nova" })).toBeTruthy();
  });

  it("o título indica a dimensão filtrada", () => {
    renderizar({ dimensao: "ILUMINACAO" });

    expect(screen.getByRole("heading", { name: "Trechos mais críticos em Iluminação" })).toBeTruthy();
  });

  it("sem dimensão o título é genérico", () => {
    renderizar();

    expect(screen.getByRole("heading", { name: "Trechos mais críticos" })).toBeTruthy();
  });

  it("escolher um trecho pede o histórico dele", () => {
    const aoEscolher = vi.fn();
    renderizar({ aoEscolher });

    fireEvent.click(screen.getByRole("button", { name: "Ver histórico de Rua Nova" }));

    expect(aoEscolher).toHaveBeenCalledWith("t2");
  });

  it("destaca o trecho escolhido", () => {
    renderizar({ escolhidoId: "t2" });

    const itens = screen.getAllByRole("listitem");

    expect(itens[1].className).toContain("border-primary-light");
    expect(itens[0].className).not.toContain("border-primary-light");
  });

  it("sem trechos avaliados mostra o aviso", () => {
    renderizar({ trechos: [] });

    expect(screen.getByText("Nenhum trecho avaliado neste filtro.")).toBeTruthy();
  });

  it("carregando sem lista mostra o aviso de carregamento", () => {
    renderizar({ trechos: null, carregando: true });

    expect(screen.getByText("Carregando...")).toBeTruthy();
  });

  it("erro oferece tentar de novo", () => {
    const aoTentarNovamente = vi.fn();
    renderizar({ trechos: null, erro: true, aoTentarNovamente });

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(aoTentarNovamente).toHaveBeenCalled();
  });
});
