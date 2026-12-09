import "maplibre-gl/dist/maplibre-gl.css";
import "../../config/maplibreWorker";
import { useCallback, useEffect, useMemo } from "react";
import { Layer, Map, Marker, Source, useMap } from "react-map-gl/maplibre";
import {
  CENTRO_PADRAO,
  ESTILO_POR_TEMA,
  ZOOM_LOCALIZACAO,
  ZOOM_PADRAO,
} from "../../config/mapaConfig";
import { pontoCentral } from "../../utils/pontoCentral";
import { paraLngLat, trechosParaGeoJSON } from "../../utils/geojsonMapa";
import BadgeOcorrencias from "./BadgeOcorrencias";
import ControlesMapa from "./ControlesMapa";
import MarcadorUsuario from "./MarcadorUsuario";

const CAMADA_LINHAS = "trechos-linhas";
const CAMADA_ALCANCE = "trechos-alcance";

function calcularCentro(trechos) {
  const pontos = trechos.flatMap((trecho) => trecho.geometria);
  if (pontos.length === 0) return CENTRO_PADRAO;
  const soma = pontos.reduce(
    (acumulado, ponto) => ({ lat: acumulado.lat + ponto.lat, lng: acumulado.lng + ponto.lng }),
    { lat: 0, lng: 0 }
  );
  return { lat: soma.lat / pontos.length, lng: soma.lng / pontos.length };
}

function RecentralizarMapa({ centro }) {
  const { current: mapa } = useMap();
  useEffect(() => {
    if (mapa) mapa.jumpTo({ center: paraLngLat(centro) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centro.lat, centro.lng, mapa]);
  return null;
}

// Centraliza no usuário apenas quando `pedido` muda (clique no botão ou primeiro fix).
function CentralizarNaPosicao({ posicao, pedido }) {
  const { current: mapa } = useMap();
  useEffect(() => {
    if (pedido > 0 && posicao && mapa) {
      mapa.flyTo({ center: paraLngLat(posicao), zoom: ZOOM_LOCALIZACAO });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido]);
  return null;
}

export default function MapaMapLibre({
  trechos,
  trechoSelecionadoId,
  onSelecionarTrecho,
  tema,
  contagemOcorrencias,
  focoBusca,
  posicaoUsuario,
  precisaoUsuario,
  pedidoCentralizar = 0,
  estadoLocalizacao,
  aoLocalizar,
  className = "",
  desenhando = false,
  children,
}) {
  const centroTrechos = calcularCentro(trechos);
  const centro = focoBusca ? { lat: focoBusca.lat, lng: focoBusca.lng } : centroTrechos;

  const dadosTrechos = useMemo(
    () => trechosParaGeoJSON(trechos, trechoSelecionadoId),
    [trechos, trechoSelecionadoId]
  );
  const trechoPorId = useMemo(() => new globalThis.Map(trechos.map((t) => [t.id, t])), [trechos]);

  const aoClicar = useCallback(
    (evento) => {
      const feicao = evento.features?.[0];
      if (!feicao) return;
      const trecho = trechoPorId.get(feicao.properties.id);
      if (trecho) onSelecionarTrecho(trecho);
    },
    [trechoPorId, onSelecionarTrecho]
  );

  // Durante o desenho o cursor (cruz) pertence à CamadaDesenhoTrecho; sem handlers de hover aqui.
  const mudarCursor = (cursor) => (evento) => {
    evento.target.getCanvas().style.cursor = cursor;
  };

  return (
    <div className={["h-full w-full overflow-hidden rounded-2xl", className].join(" ")}>
    <Map
      initialViewState={{ longitude: CENTRO_PADRAO.lng, latitude: CENTRO_PADRAO.lat, zoom: ZOOM_PADRAO }}
      mapStyle={ESTILO_POR_TEMA[tema]}
      interactiveLayerIds={[CAMADA_ALCANCE]}
      onClick={aoClicar}
      onMouseEnter={desenhando ? undefined : mudarCursor("pointer")}
      onMouseLeave={desenhando ? undefined : mudarCursor("")}
      style={{ width: "100%", height: "100%" }}
      attributionControl={{ compact: true }}
    >
      <RecentralizarMapa centro={centro} />
      <CentralizarNaPosicao posicao={posicaoUsuario} pedido={pedidoCentralizar} />

      <Source id="trechos" type="geojson" data={dadosTrechos}>
        {/* Faixa larga e invisível: facilita clicar em linhas finas, como o antigo mapa Leaflet fazia. */}
        <Layer
          id={CAMADA_ALCANCE}
          type="line"
          layout={{ "line-cap": "round", "line-join": "round" }}
          paint={{ "line-color": "#000000", "line-opacity": 0, "line-width": 16 }}
        />
        <Layer
          id={CAMADA_LINHAS}
          type="line"
          layout={{ "line-cap": "round", "line-join": "round" }}
          paint={{
            "line-color": ["get", "cor"],
            "line-width": ["case", ["get", "selecionado"], 7, 4],
          }}
        />
      </Source>

      {trechos.map((trecho) => {
        const total = contagemOcorrencias?.get(trecho.id) ?? 0;
        if (total <= 0 || trecho.geometria.length === 0) return null;
        const texto = total === 1 ? "1 ocorrência neste trecho" : `${total} ocorrências neste trecho`;
        const [latCentro, lngCentro] = pontoCentral(trecho.geometria);
        const [longitude, latitude] = paraLngLat({ lat: latCentro, lng: lngCentro });
        return (
          <Marker
            key={`ocorrencias-${trecho.id}`}
            longitude={longitude}
            latitude={latitude}
            anchor="center"
            onClick={(evento) => {
              evento.originalEvent.stopPropagation();
              onSelecionarTrecho(trecho);
            }}
          >
            <BadgeOcorrencias total={total} texto={texto} />
          </Marker>
        );
      })}

      <MarcadorUsuario posicao={posicaoUsuario} precisao={precisaoUsuario} />
      {children}
      <ControlesMapa
        centroPadrao={CENTRO_PADRAO}
        zoomPadrao={ZOOM_PADRAO}
        aoLocalizar={aoLocalizar}
        estadoLocalizacao={estadoLocalizacao}
      />
    </Map>
    </div>
  );
}
