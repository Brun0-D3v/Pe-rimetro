import { useMemo } from "react";
import { Layer, Source } from "react-map-gl/maplibre";
import { circuloParaGeoJSON, pontoParaGeoJSON } from "../../utils/geojsonMapa";

const COR_USUARIO = "#3b82f6";

// Ponto do usuário com halo e círculo de precisão. Camadas não interativas
// (fora de `interactiveLayerIds`): não capturam cliques destinados aos trechos.
export default function MarcadorUsuario({ posicao, precisao }) {
  const ponto = useMemo(() => (posicao ? pontoParaGeoJSON(posicao) : null), [posicao]);
  const circulo = useMemo(
    () => (posicao && precisao != null ? circuloParaGeoJSON(posicao.lat, posicao.lng, precisao) : null),
    [posicao, precisao]
  );
  if (!ponto) return null;

  return (
    <>
      {circulo && (
        <Source id="usuario-precisao" type="geojson" data={circulo}>
          <Layer id="usuario-precisao-area" type="fill" paint={{ "fill-color": COR_USUARIO, "fill-opacity": 0.12 }} />
          <Layer id="usuario-precisao-borda" type="line" paint={{ "line-color": COR_USUARIO, "line-width": 1 }} />
        </Source>
      )}
      <Source id="usuario-ponto" type="geojson" data={ponto}>
        <Layer
          id="usuario-ponto-circulo"
          type="circle"
          paint={{
            "circle-radius": 8,
            "circle-color": COR_USUARIO,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 3,
          }}
        />
      </Source>
    </>
  );
}
