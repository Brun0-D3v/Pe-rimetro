import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { COR_SEM_AVALIACAO, corDoTrecho } from "../../config/indiceConfig";
import DistribuicaoFaixas from "./DistribuicaoFaixas";

afterEach(cleanup);

describe("DistribuicaoFaixas", () => {
  it("lista a contagem de cada faixa", () => {
    render(<DistribuicaoFaixas distribuicao={{ bom: 1, medio: 2, ruim: 3, semAvaliacao: 4 }} />);

    expect(screen.getByText("Bom: 1")).toBeTruthy();
    expect(screen.getByText("Médio: 2")).toBeTruthy();
    expect(screen.getByText("Ruim: 3")).toBeTruthy();
    expect(screen.getByText("Sem avaliações: 4")).toBeTruthy();
  });

  it("os segmentos da barra têm largura proporcional à contagem", () => {
    const { container } = render(
      <DistribuicaoFaixas distribuicao={{ bom: 1, medio: 2, ruim: 3, semAvaliacao: 4 }} />,
    );

    const segmentos = container.querySelectorAll('[aria-hidden="true"].flex > div');
    const larguras = Array.from(segmentos).map((s) => s.style.width);

    // ordem: ruim, médio, bom, sem avaliações (total 10)
    expect(larguras).toEqual(["30%", "20%", "10%", "40%"]);
  });

  it("usa a cor da faixa em cada segmento", () => {
    const { container } = render(
      <DistribuicaoFaixas distribuicao={{ bom: 1, medio: 1, ruim: 1, semAvaliacao: 1 }} />,
    );

    const segmentos = Array.from(container.querySelectorAll('[aria-hidden="true"].flex > div'));
    const cores = segmentos.map((s) => s.style.backgroundColor);
    const esperadas = [corDoTrecho("RUIM"), corDoTrecho("MEDIO"), corDoTrecho("BOM"), COR_SEM_AVALIACAO];
    const normalizar = (cor) => {
      const el = document.createElement("div");
      el.style.backgroundColor = cor;
      return el.style.backgroundColor;
    };

    expect(cores).toEqual(esperadas.map(normalizar));
  });

  it("sem trechos mostra uma mensagem em vez da barra", () => {
    const { container } = render(
      <DistribuicaoFaixas distribuicao={{ bom: 0, medio: 0, ruim: 0, semAvaliacao: 0 }} />,
    );

    expect(screen.getByText("Nenhum trecho cadastrado neste filtro.")).toBeTruthy();
    expect(container.querySelector('[aria-hidden="true"].flex')).toBeNull();
  });
});