import { useEffect, useMemo } from "react";
import { Layer, Source, useMap } from "react-map-gl/maplibre";
import { rascunhoParaGeoJSON } from "../../utils/geojsonMapa";

const COR_RASCUNHO = "#38bdf8"; // = token --color-accent-tech (o MapLibre exige hex)

// Ativa só durante o traçado: cada clique no mapa vira um vértice do rascunho.
export default function CamadaDesenhoTrecho({ pontos, aoAdicionarPonto }) {
  const { current: mapa } = useMap();

  useEffect(() => {
    if (!mapa) return undefined;
    const aoClicar = (evento) => aoAdicionarPonto({ lat: evento.lngLat.lat, lng: evento.lngLat.lng });
    mapa.on("click", aoClicar);
    const canvas = mapa.getCanvas();
    canvas.style.cursor = "crosshair";
    return () => {
      mapa.off("click", aoClicar);
      canvas.style.cursor = "";
    };
  }, [mapa, aoAdicionarPonto]);

  const dados = useMemo(() => rascunhoParaGeoJSON(pontos), [pontos]);

  return (
    <Source id="rascunho" type="geojson" data={dados}>
      <Layer
        id="rascunho-linha"
        type="line"
        filter={["==", ["geometry-type"], "LineString"]}
        layout={{ "line-cap": "round", "line-join": "round" }}
        paint={{ "line-color": COR_RASCUNHO, "line-width": 5, "line-dasharray": [2, 2] }}
      />
      <Layer
        id="rascunho-vertices"
        type="circle"
        filter={["==", ["geometry-type"], "Point"]}
        paint={{
          "circle-radius": ["case", ["get", "primeiro"], 8, 6],
          "circle-color": COR_RASCUNHO,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
        }}
      />
    </Source>
  );
}
