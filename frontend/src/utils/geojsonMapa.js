import { corDoTrecho } from "../config/indiceConfig";

const METROS_POR_GRAU = 111320;

// MapLibre/GeoJSON usam [lng, lat]; a API e o banco usam { lat, lng }.
export function paraLngLat(ponto) {
  return [ponto.lng, ponto.lat];
}

export function pontoParaGeoJSON(ponto) {
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Point", coordinates: paraLngLat(ponto) },
  };
}

// Uma LineString por trecho. `cor` e `selecionado` alimentam as expressões das camadas.
export function trechosParaGeoJSON(trechos, selecionadoId) {
  return {
    type: "FeatureCollection",
    features: trechos
      .filter((trecho) => trecho.geometria.length >= 2)
      .map((trecho) => ({
        type: "Feature",
        properties: {
          id: trecho.id,
          cor: corDoTrecho(trecho.classificacao),
          selecionado: trecho.id === selecionadoId,
        },
        geometry: { type: "LineString", coordinates: trecho.geometria.map(paraLngLat) },
      })),
  };
}

// Rascunho do traçado: linha (a partir de 2 pontos) + um Point por vértice.
export function rascunhoParaGeoJSON(pontos) {
  const features = [];
  if (pontos.length >= 2) {
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: pontos.map(paraLngLat) },
    });
  }
  pontos.forEach((ponto, indice) => {
    features.push({
      type: "Feature",
      properties: { primeiro: indice === 0 },
      geometry: { type: "Point", coordinates: paraLngLat(ponto) },
    });
  });
  return { type: "FeatureCollection", features };
}

// Aproxima um círculo em metros (precisão do GPS) por um polígono; suficiente para raios de dezenas de metros.
export function circuloParaGeoJSON(lat, lng, raioMetros, passos = 64) {
  const deltaLat = raioMetros / METROS_POR_GRAU;
  const deltaLng = raioMetros / (METROS_POR_GRAU * Math.cos((lat * Math.PI) / 180));
  const anel = [];
  for (let i = 0; i < passos; i += 1) {
    const angulo = (2 * Math.PI * i) / passos;
    anel.push([lng + deltaLng * Math.cos(angulo), lat + deltaLat * Math.sin(angulo)]);
  }
  anel.push(anel[0]);
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [anel] },
  };
}
