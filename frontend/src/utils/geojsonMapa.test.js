import { describe, expect, it } from "vitest";
import {
  circuloParaGeoJSON,
  paraLngLat,
  pontoParaGeoJSON,
  rascunhoParaGeoJSON,
  trechosParaGeoJSON,
} from "./geojsonMapa";

const trecho = (id, classificacao = "BOM") => ({
  id,
  classificacao,
  geometria: [
    { lat: -8.06, lng: -34.87 },
    { lat: -8.07, lng: -34.88 },
  ],
});

describe("paraLngLat", () => {
  it("inverte a ordem para [lng, lat]", () => {
    expect(paraLngLat({ lat: -8.06, lng: -34.87 })).toEqual([-34.87, -8.06]);
  });
});

describe("trechosParaGeoJSON", () => {
  it("gera uma LineString por trecho com lng/lat, id, cor e seleção", () => {
    const resultado = trechosParaGeoJSON([trecho(1), trecho(2)], 2);
    expect(resultado.type).toBe("FeatureCollection");
    expect(resultado.features).toHaveLength(2);
    expect(resultado.features[0].geometry).toEqual({
      type: "LineString",
      coordinates: [
        [-34.87, -8.06],
        [-34.88, -8.07],
      ],
    });
    expect(resultado.features[0].properties).toMatchObject({ id: 1, selecionado: false });
    expect(resultado.features[1].properties.selecionado).toBe(true);
    expect(resultado.features[0].properties.cor).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it("ignora trechos com menos de 2 pontos", () => {
    const curto = { id: 9, classificacao: "BOM", geometria: [{ lat: 1, lng: 1 }] };
    expect(trechosParaGeoJSON([curto], null).features).toHaveLength(0);
  });
});

describe("rascunhoParaGeoJSON", () => {
  it("com 1 ponto, só o vértice (marcado como primeiro)", () => {
    const { features } = rascunhoParaGeoJSON([{ lat: 1, lng: 2 }]);
    expect(features).toHaveLength(1);
    expect(features[0].geometry).toEqual({ type: "Point", coordinates: [2, 1] });
    expect(features[0].properties.primeiro).toBe(true);
  });

  it("com 3 pontos, uma linha e 3 vértices", () => {
    const pontos = [
      { lat: 1, lng: 2 },
      { lat: 3, lng: 4 },
      { lat: 5, lng: 6 },
    ];
    const { features } = rascunhoParaGeoJSON(pontos);
    expect(features.filter((f) => f.geometry.type === "LineString")).toHaveLength(1);
    const vertices = features.filter((f) => f.geometry.type === "Point");
    expect(vertices.map((f) => f.properties.primeiro)).toEqual([true, false, false]);
  });

  it("sem pontos, coleção vazia", () => {
    expect(rascunhoParaGeoJSON([]).features).toEqual([]);
  });
});

describe("circuloParaGeoJSON", () => {
  it("gera um polígono fechado com passos+1 vértices", () => {
    const poligono = circuloParaGeoJSON(-8.06, -34.87, 50, 32);
    const anel = poligono.geometry.coordinates[0];
    expect(poligono.geometry.type).toBe("Polygon");
    expect(anel).toHaveLength(33);
    expect(anel[0]).toEqual(anel[32]);
  });

  it("o raio fica próximo do informado (≈ 111.320 m por grau de latitude)", () => {
    const poligono = circuloParaGeoJSON(0, 0, 1000, 4);
    const [lngTopo, latTopo] = poligono.geometry.coordinates[0][0];
    const metros = Math.hypot(latTopo * 111320, lngTopo * 111320);
    expect(metros).toBeGreaterThan(990);
    expect(metros).toBeLessThan(1010);
  });
});

describe("pontoParaGeoJSON", () => {
  it("gera um Point em [lng, lat]", () => {
    expect(pontoParaGeoJSON({ lat: 1, lng: 2 }).geometry).toEqual({ type: "Point", coordinates: [2, 1] });
  });
});
