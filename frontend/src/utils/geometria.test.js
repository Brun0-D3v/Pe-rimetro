import { describe, expect, it } from "vitest";
import { comprimentoMetros, distanciaMetros, pontoMedio } from "./geometria";

describe("geometria", () => {
  it("0,01 grau de latitude equivale a cerca de 1112 m", () => {
    expect(distanciaMetros({ lat: -8, lng: -34 }, { lat: -8.01, lng: -34 })).toBeCloseTo(1111.95, 0);
  });

  it("pontos iguais têm distância zero", () => {
    expect(distanciaMetros({ lat: -8, lng: -34 }, { lat: -8, lng: -34 })).toBe(0);
  });

  it("comprimento soma os segmentos", () => {
    const pontos = [
      { lat: -8.0, lng: -34 },
      { lat: -8.01, lng: -34 },
      { lat: -8.02, lng: -34 },
    ];
    expect(comprimentoMetros(pontos)).toBeCloseTo(2223.9, 0);
  });

  it("comprimento de lista vazia ou de um ponto é zero", () => {
    expect(comprimentoMetros([])).toBe(0);
    expect(comprimentoMetros([{ lat: -8, lng: -34 }])).toBe(0);
  });

  it("ponto médio é a média das coordenadas", () => {
    expect(pontoMedio([{ lat: -8, lng: -34 }, { lat: -10, lng: -36 }])).toEqual({ lat: -9, lng: -35 });
  });
});
