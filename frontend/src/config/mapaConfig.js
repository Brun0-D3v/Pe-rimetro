export const TEMA_ESCURO = "escuro";
export const TEMA_CLARO = "claro";

// Estilos vetoriais do OpenFreeMap (gratuito, sem chave). A atribuição
// (OpenFreeMap, OpenMapTiles, OpenStreetMap) vem dentro do próprio estilo e o
// MapLibre a exibe sozinho — não esconder o controle de atribuição.
// "dark" não consta no guia oficial do OpenFreeMap; se sair do ar, ver o plano B4
// em docs/superpowers/plans/2026-12-09-maplibre-openfreemap.md.
export const ESTILO_POR_TEMA = {
  [TEMA_ESCURO]: "https://tiles.openfreemap.org/styles/dark",
  [TEMA_CLARO]: "https://tiles.openfreemap.org/styles/positron",
};

// MapLibre usa lng/lat (ordem inversa à de [lat, lng] usada pelo antigo Leaflet).
export const CENTRO_PADRAO = { lng: -34.8711, lat: -8.0631 }; // Recife, Marco Zero
export const ZOOM_PADRAO = 14;
export const ZOOM_LOCALIZACAO = 17;
