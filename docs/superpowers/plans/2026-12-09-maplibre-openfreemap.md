# Migração do mapa para MapLibre GL + OpenFreeMap — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o mapa do frontend (Leaflet + react-leaflet + tiles raster Stadia Maps) por MapLibre GL JS + tiles vetoriais do OpenFreeMap, sem mudar nenhum comportamento visível ao usuário.

**Architecture:** `MapaLeaflet.jsx` vira `MapaMapLibre.jsx`, mantendo as mesmas props (a página `Mapa.jsx` quase não muda). Os trechos passam a ser uma única *source* GeoJSON com camadas de linha (cor e espessura por expressão de dados), em vez de uma `Polyline` por trecho. A conversão dados→GeoJSON fica em um módulo puro (`utils/geojsonMapa.js`), testável em jsdom; o desenho em WebGL é verificado manualmente, porque o jsdom não tem WebGL.

**Tech Stack:** `maplibre-gl` (v5), `react-map-gl` (v8, entrada `react-map-gl/maplibre`), estilos vetoriais `https://tiles.openfreemap.org/styles/*`, React 19, Vite 8, Vitest.

**Spec:** não há spec separada; a análise de alternativas está na próxima seção e as decisões D1–D4 são as recomendadas, **sujeitas à confirmação do Tech Lead antes da Task 1**.

## Global Constraints

- Português brasileiro em comentários, mensagens e commits; nomes de arquivo de componente em português como no código atual.
- Nenhum comportamento muda: busca com foco, filtros, seleção de trecho, marcador de ocorrências, localização do usuário (precisão), desenho de novo trecho por cliques, tema claro/escuro, botões de zoom/localizar/início.
- Sem chave de API e sem custo (OpenFreeMap é gratuito e sem chave).
- Coordenadas: a API e o banco usam `{ lat, lng }`; o MapLibre usa `[lng, lat]` (ordem invertida). A conversão acontece **só** em `utils/geojsonMapa.js` e em `mapaConfig.js`.
- Atribuição (OpenFreeMap, OpenMapTiles, OpenStreetMap) obrigatória e visível; o MapLibre a exibe sozinho a partir do estilo — não ocultar o controle de atribuição.
- Testes existentes continuam verdes (hoje: 311 no frontend); `npm run lint` com os mesmos 3 avisos antigos; `npm run build` ok.
- Trabalho em ramo próprio `maplibre-openfreemap` a partir de `main`.

---

## Análise das alternativas

### A. Biblioteca de mapa

| Opção | Prós | Contras |
|---|---|---|
| **A1. `maplibre-gl` direto, com `useRef`/`useEffect`** | Sem camada extra; controle total. | Reescrever o ciclo de vida do mapa à mão; perde o modelo declarativo que o código atual usa (`children` dentro do mapa). |
| **A2. `react-map-gl/maplibre` (recomendada)** | Modelo declarativo muito parecido com o react-leaflet atual (`<Map>`, `<Source>`, `<Layer>`, `<Marker>`, `useMap`); `children` continuam funcionando (a `CamadaDesenhoTrecho` entra como filha). Mantida pela vis.gl. | Mais uma dependência. Na pesquisa não consegui confirmar suporte explícito a React 19 nos *peer deps*: **a Task 1 instala e confere avisos**. |
| A3. `@maplibre/maplibre-react-native`/outros wrappers | — | Não se aplicam à web. |

**Decisão D1:** A2.

### B. Estilo do mapa (e o tema escuro)

O OpenFreeMap serve os estilos `liberty`, `bright` e `positron` (documentados) e, segundo repositórios de terceiros, também `dark` (`https://tiles.openfreemap.org/styles/dark`), **que não consta no guia oficial** — pode mudar ou sumir sem aviso.

| Opção | Tema claro | Tema escuro | Risco |
|---|---|---|---|
| **B1 (recomendada)** | `positron` (cinza claro, discreto: as cores do índice se destacam, como no Stadia *alidade_smooth*) | `dark` do OpenFreeMap | `dark` não documentado. A Task 2 testa se responde `200`; **se não responder**, cai em B2. |
| B2 | `positron` | `positron` com `style.setPaintProperty` escurecendo fundo/ruas via função utilitária | Mais código, mas só depende dos estilos documentados. |
| B3 | `liberty` | `liberty` escurecido | `liberty` é colorido demais; compete com as cores Ruim/Médio/Bom. |
| B4 | Hospedar o próprio JSON de estilo em `public/` (cópia do `positron`/`dark`) apontando para as *tiles* do OpenFreeMap | igual | Elimina o risco de o estilo mudar; passa a ser manutenção nossa. Boa saída se B1 falhar. |

**Decisão D2:** B1, com B4 como plano B se `dark` sair do ar (mesma interface em `mapaConfig.js`, só muda a URL).

### C. Fornecedor das tiles

| Opção | Observação |
|---|---|
| **C1. API pública do OpenFreeMap (recomendada para o TCC)** | Grátis, sem chave, sem limite de visualizações anunciado; sem SLA. Atribuição obrigatória. |
| C2. Self-host do OpenFreeMap | Só vale se o projeto for para produção real; exige ~dezenas de GB e manutenção. **Fora do escopo.** |
| C3. Manter Stadia nas tiles vetoriais | Exige chave em produção e continua com limite; contraria o objetivo de usar open source. |

**Decisão D3:** C1. Registrar no Backlog "self-host se for publicar".

### D. Estratégia de migração

| Opção | Observação |
|---|---|
| **D1. Troca direta, em um ramo (recomendada)** | O mapa é consumido por um único componente (`Mapa.jsx` → `MapaLeaflet`) e as 7 peças de mapa somam ~400 linhas. Troca limpa, sem código morto. |
| D2. Convivência (*feature flag* Leaflet/MapLibre) | Dobra a manutenção e as dependências para uma troca pequena. Não compensa. |

**Decisão D4:** troca direta; o ramo só é mergeado depois da verificação manual do Tech Lead (a verificação visual é o único teste real do WebGL).

### Riscos conhecidos

1. **jsdom não tem WebGL** → componentes que instanciam o `<Map>` não rodam nos testes. Mitigação: lógica em funções puras testadas; nenhum teste atual toca o mapa (conferido: só `iconeOcorrencias.test.js` importa Leaflet).
2. **Peso do pacote:** `maplibre-gl` tem ~800 KB (≈200 KB gzip), maior que o Leaflet (~40 KB). Mitigação opcional (fora deste plano): carregar a página do mapa com `React.lazy`.
3. **Trocar de estilo ao mudar de tema** recarrega o estilo e as camadas: o `react-map-gl` readiciona `<Source>`/`<Layer>`, mas **a verificação manual deve alternar o tema com o mapa aberto**.
4. **Ordem das coordenadas** (`[lng, lat]`) — fonte clássica de bug; por isso a conversão fica centralizada e testada.
5. **WebGL indisponível** em navegador/máquina antiga: o MapLibre lança erro ao criar o mapa. A Task 5 trata isso com uma mensagem amigável.

---

## File Structure

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `frontend/package.json` | Modificar | + `maplibre-gl`, `react-map-gl`; − `leaflet`, `react-leaflet` |
| `frontend/src/config/mapaConfig.js` | Modificar | URLs de estilo por tema, centro/zoom padrão, estilo da atribuição |
| `frontend/src/utils/geojsonMapa.js` | Criar | Conversões puras `{lat,lng}` → GeoJSON/`[lng,lat]` |
| `frontend/src/utils/geojsonMapa.test.js` | Criar | Testes das conversões |
| `frontend/src/components/mapa/MapaMapLibre.jsx` | Criar (substitui `MapaLeaflet.jsx`) | `<Map>`, camada de trechos, seleção, recentralização |
| `frontend/src/components/mapa/MarcadorUsuario.jsx` | Reescrever | Ponto + círculo de precisão como camadas |
| `frontend/src/components/mapa/CamadaDesenhoTrecho.jsx` | Reescrever | Rascunho do traçado como camadas + clique no mapa |
| `frontend/src/components/mapa/ControlesMapa.jsx` | Modificar | `useMap` do react-map-gl; sem `DomEvent` |
| `frontend/src/components/mapa/BadgeOcorrencias.jsx` | Criar | Selo vermelho com a contagem (era `iconeOcorrencias`) |
| `frontend/src/components/mapa/BadgeOcorrencias.test.jsx` | Criar | Teste do selo |
| `frontend/src/utils/iconeOcorrencias.js` e `.test.js` | Remover | Dependiam de `L.divIcon` |
| `frontend/src/components/mapa/MapaLeaflet.jsx` | Remover | Substituído |
| `frontend/src/pages/Mapa.jsx` | Modificar | Troca do import/nome do componente |
| Vault: `12 - Decisões/ADR-020 - …`, `Índice de Decisões`, `CLAUDE.md`, notas de stack | Criar/Modificar | Registro da decisão (ver Task 7) |

---

### Task 1: Dependências e ramo

**Files:**
- Modify: `frontend/package.json`, `frontend/package-lock.json`

**Interfaces:**
- Produces: pacotes `maplibre-gl` e `react-map-gl` instalados; ainda **sem** remover Leaflet (a remoção é na Task 6, para o app continuar compilando durante a migração).

- [ ] **Step 1: Criar o ramo**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git status --short
git switch main
git switch -c maplibre-openfreemap
```
Expected: ramo novo criado. (Se `git status` mostrar mudanças suas, parar e avisar — hoje só `backend_main.log` aparece modificado; não incluí-lo nos commits.)

- [ ] **Step 2: Instalar**

```bash
cd "c:/PROJETO PÉ-RÍMETRO/frontend"
npm install maplibre-gl react-map-gl
```
Expected: sem erro `ERESOLVE`. **Se houver conflito de *peer dependency* com React 19**, parar e relatar a mensagem exata (não usar `--force` sem decisão do Tech Lead).

- [ ] **Step 3: Conferir as versões instaladas**

```bash
npm ls maplibre-gl react-map-gl
```
Expected: `maplibre-gl` 5.x e `react-map-gl` 8.x. Anotar as versões reais no commit.

- [ ] **Step 4: Rodar a suíte para garantir que nada quebrou**

```bash
npm test
```
Expected: todos os testes atuais passam (311).

- [ ] **Step 5: Commit**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git add frontend/package.json frontend/package-lock.json
git commit -m "Adiciona maplibre-gl e react-map-gl ao frontend

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Configuração dos estilos (e verificação do estilo escuro)

**Files:**
- Modify: `frontend/src/config/mapaConfig.js`

**Interfaces:**
- Produces:
  - `TEMA_ESCURO`, `TEMA_CLARO` (inalterados, usados por `ThemeContext`/`ThemeToggle`)
  - `ESTILO_POR_TEMA: { escuro: string, claro: string }` (URLs de estilo)
  - `CENTRO_PADRAO: { lng: number, lat: number }` (**mudou de `[lat, lng]`**)
  - `ZOOM_PADRAO: number`
  - `ZOOM_LOCALIZACAO: number` (17, hoje fixo em `MapaLeaflet`)
- Removes: `TILES_POR_TEMA` (único consumidor: `MapaLeaflet`, que sai na Task 6).

- [ ] **Step 1: Verificar que os estilos respondem** (decide D2)

```bash
for e in positron dark liberty bright; do
  printf "%s -> " "$e"; curl -s -o /dev/null -w "%{http_code}\n" "https://tiles.openfreemap.org/styles/$e"
done
```
Expected: `positron -> 200`. Se `dark -> 200`, seguir com B1. **Se `dark` não for 200**, aplicar o plano B4 (copiar o JSON de `positron` para `frontend/public/estilos/escuro.json` ajustando as cores, e apontar `ESTILO_POR_TEMA.escuro` para `/estilos/escuro.json`) — e avisar o Tech Lead antes de seguir.

- [ ] **Step 2: Reescrever `mapaConfig.js`**

```js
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

// MapLibre usa lng/lat (ordem invertida em relação ao Leaflet).
export const CENTRO_PADRAO = { lng: -34.8711, lat: -8.0631 }; // Recife, Marco Zero
export const ZOOM_PADRAO = 14;
export const ZOOM_LOCALIZACAO = 17;
```

- [ ] **Step 2b: Garantir que ninguém mais importa `TILES_POR_TEMA`**

Run (Grep): `TILES_POR_TEMA` em `frontend/src`.
Expected: só `MapaLeaflet.jsx` (será removido na Task 6).

- [ ] **Step 3: Commit**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git add frontend/src/config/mapaConfig.js
git commit -m "Configura os estilos do OpenFreeMap por tema

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
(O app ainda compila: `MapaLeaflet` quebra em tempo de execução até a Task 5; por isso o ramo não é entregue antes do fim.)

---

### Task 3: Conversões puras para GeoJSON (TDD)

**Files:**
- Create: `frontend/src/utils/geojsonMapa.js`
- Test: `frontend/src/utils/geojsonMapa.test.js`

**Interfaces:**
- Consumes: `corDoTrecho(classificacao)` de `../config/indiceConfig` (já existe, devolve hex).
- Produces:
  - `paraLngLat(ponto: {lat, lng}) → [lng, lat]`
  - `trechosParaGeoJSON(trechos, selecionadoId) → FeatureCollection` (LineString; propriedades `id`, `cor`, `selecionado`; ignora trechos com menos de 2 pontos)
  - `rascunhoParaGeoJSON(pontos) → FeatureCollection` (LineString se ≥ 2 pontos + um Point por vértice com `primeiro: boolean`)
  - `circuloParaGeoJSON(lat, lng, raioMetros, passos = 64) → Feature<Polygon>`
  - `pontoParaGeoJSON(ponto) → Feature<Point>`

- [ ] **Step 1: Escrever os testes que falham**

```js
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
```

- [ ] **Step 2: Rodar e ver falhar**

```bash
cd "c:/PROJETO PÉ-RÍMETRO/frontend"
npx vitest run src/utils/geojsonMapa.test.js
```
Expected: FAIL (`Failed to resolve import "./geojsonMapa"`).

- [ ] **Step 3: Implementar**

```js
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
```

- [ ] **Step 4: Rodar e ver passar**

```bash
npx vitest run src/utils/geojsonMapa.test.js
```
Expected: PASS (todos os testes do arquivo).

- [ ] **Step 5: Commit**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git add frontend/src/utils/geojsonMapa.js frontend/src/utils/geojsonMapa.test.js
git commit -m "Adiciona as conversões puras de trechos, rascunho e precisão para GeoJSON

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Selo de ocorrências (substitui o `divIcon`)

**Files:**
- Create: `frontend/src/components/mapa/BadgeOcorrencias.jsx`
- Test: `frontend/src/components/mapa/BadgeOcorrencias.test.jsx`

**Interfaces:**
- Produces: `BadgeOcorrencias({ total: number, texto: string })` — `<div role="img" aria-label={texto} title={texto}>` com o número; mesmo visual de hoje (28×28, fundo `#dc2626`, borda branca).

- [ ] **Step 1: Escrever o teste que falha**

```jsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BadgeOcorrencias from "./BadgeOcorrencias";

describe("BadgeOcorrencias", () => {
  it("mostra o total e expõe o texto acessível", () => {
    render(<BadgeOcorrencias total={3} texto="3 ocorrências neste trecho" />);
    const selo = screen.getByRole("img", { name: "3 ocorrências neste trecho" });
    expect(selo).toHaveTextContent("3");
    expect(selo).toHaveAttribute("title", "3 ocorrências neste trecho");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

```bash
cd "c:/PROJETO PÉ-RÍMETRO/frontend"
npx vitest run src/components/mapa/BadgeOcorrencias.test.jsx
```
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

```jsx
// Selo vermelho com a quantidade de ocorrências do trecho. Vai dentro de um <Marker> do MapLibre.
export default function BadgeOcorrencias({ total, texto }) {
  return (
    <div
      role="img"
      aria-label={texto}
      title={texto}
      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white text-[13px] font-semibold leading-none text-white shadow-md"
      style={{ background: "#dc2626" }}
    >
      {total}
    </div>
  );
}
```

- [ ] **Step 4: Rodar e ver passar**

```bash
npx vitest run src/components/mapa/BadgeOcorrencias.test.jsx
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git add frontend/src/components/mapa/BadgeOcorrencias.jsx frontend/src/components/mapa/BadgeOcorrencias.test.jsx
git commit -m "Adiciona o selo de ocorrências para o marcador do MapLibre

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Componentes do mapa em MapLibre

Esta task troca as 4 peças acopladas (mapa, controles, marcador do usuário, camada de desenho) juntas: elas só compilam e funcionam em conjunto. Não há teste automatizado do WebGL; a verificação é build + lint + manual (Step 7).

**Files:**
- Create: `frontend/src/components/mapa/MapaMapLibre.jsx`
- Rewrite: `frontend/src/components/mapa/MarcadorUsuario.jsx`, `CamadaDesenhoTrecho.jsx`
- Modify: `frontend/src/components/mapa/ControlesMapa.jsx`, `frontend/src/pages/Mapa.jsx`

**Interfaces:**
- Consumes (Tasks 2–4): `ESTILO_POR_TEMA`, `CENTRO_PADRAO {lng,lat}`, `ZOOM_PADRAO`, `ZOOM_LOCALIZACAO`; `trechosParaGeoJSON`, `rascunhoParaGeoJSON`, `circuloParaGeoJSON`, `pontoParaGeoJSON`, `paraLngLat`; `BadgeOcorrencias`; `pontoCentral(geometria) → [lat, lng]` (existente, inalterado).
- Produces: `MapaMapLibre` com **exatamente as mesmas props** de `MapaLeaflet` (`trechos, trechoSelecionadoId, onSelecionarTrecho, tema, contagemOcorrencias, focoBusca, posicaoUsuario, precisaoUsuario, pedidoCentralizar, estadoLocalizacao, aoLocalizar, className, children`). `CamadaDesenhoTrecho({ pontos, aoAdicionarPonto })` e `MarcadorUsuario({ posicao, precisao })` mantêm as props.

- [ ] **Step 1: Criar `MapaMapLibre.jsx`**

```jsx
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo } from "react";
import { Layer, Map, Marker, Source, useMap } from "react-map-gl/maplibre";
import {
  CENTRO_PADRAO,
  ESTILO_POR_TEMA,
  ZOOM_LOCALIZACAO,
  ZOOM_PADRAO,
} from "../../config/mapaConfig";
import { pontoCentral } from "../../utils/pontoCentral";
import { trechosParaGeoJSON } from "../../utils/geojsonMapa";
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
    if (mapa) mapa.jumpTo({ center: [centro.lng, centro.lat] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centro.lat, centro.lng, mapa]);
  return null;
}

// Centraliza no usuário apenas quando `pedido` muda (clique no botão ou primeiro fix).
function CentralizarNaPosicao({ posicao, pedido }) {
  const { current: mapa } = useMap();
  useEffect(() => {
    if (pedido > 0 && posicao && mapa) {
      mapa.flyTo({ center: [posicao.lng, posicao.lat], zoom: ZOOM_LOCALIZACAO });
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

  const mudarCursor = (cursor) => (evento) => {
    evento.target.getCanvas().style.cursor = cursor;
  };

  return (
    <Map
      initialViewState={{ longitude: CENTRO_PADRAO.lng, latitude: CENTRO_PADRAO.lat, zoom: ZOOM_PADRAO }}
      mapStyle={ESTILO_POR_TEMA[tema]}
      interactiveLayerIds={[CAMADA_ALCANCE]}
      onClick={aoClicar}
      onMouseEnter={mudarCursor("pointer")}
      onMouseLeave={mudarCursor("")}
      style={{ width: "100%", height: "100%" }}
      className={["rounded-2xl", className].join(" ")}
      attributionControl={{ compact: true }}
    >
      <RecentralizarMapa centro={centro} />
      <CentralizarNaPosicao posicao={posicaoUsuario} pedido={pedidoCentralizar} />

      <Source id="trechos" type="geojson" data={dadosTrechos}>
        {/* Faixa larga e invisível: facilita clicar em linhas finas, como o Leaflet fazia. */}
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
        const [lat, lng] = pontoCentral(trecho.geometria);
        return (
          <Marker
            key={`ocorrencias-${trecho.id}`}
            longitude={lng}
            latitude={lat}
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
  );
}
```

Notas: `Map` do react-map-gl faz sombra ao `Map` global do JS — por isso `globalThis.Map` no `trechoPorId`. Não reimportar o nome `Map` em outro lugar com outro sentido.

- [ ] **Step 2: Reescrever `MarcadorUsuario.jsx`**

```jsx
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
```

- [ ] **Step 3: Reescrever `CamadaDesenhoTrecho.jsx`**

```jsx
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
```

Atenção: `aoAdicionarPonto` vem de `useDesenhoTrecho`; se não for estável (`useCallback`), o `useEffect` reinscreve o clique a cada render — funciona, só é menos eficiente. Conferir no Step 6 e, se necessário, estabilizar o callback no hook (com teste no `useDesenhoTrecho.test.js`).

- [ ] **Step 4: Adaptar `ControlesMapa.jsx`**

Trocar os imports e o corpo dos handlers; remover o `useEffect` de `DomEvent` e o `elementoRef` (os botões ficam fora do canvas, então cliques neles não chegam ao mapa).

```jsx
import { Crosshair, House, Minus, Plus } from "lucide-react";
import { useMap } from "react-map-gl/maplibre";

export default function ControlesMapa({ centroPadrao, zoomPadrao, aoLocalizar, estadoLocalizacao }) {
  const { current: mapa } = useMap();

  const classeBase =
    "flex h-9 w-9 items-center justify-center rounded-xl border border-base-4 bg-base-3 shadow-sm transition-colors duration-fast ease-reveal hover:bg-hover-surface";
  const classeBotao = `${classeBase} text-texto`;

  // A cor do texto é escolhida aqui (não somada) para evitar conflito entre text-texto e text-accent-tech.
  const classeLocalizacao = [
    classeBase,
    estadoLocalizacao === "ativo" ? "text-accent-tech" : "text-texto",
    estadoLocalizacao === "buscando" ? "animate-pulse" : "",
  ].join(" ");

  return (
    <div className="absolute bottom-6 right-4 z-[1000] flex flex-col gap-2">
      <button
        type="button"
        onClick={aoLocalizar}
        aria-label="Minha localização"
        title="Minha localização"
        className={classeLocalizacao}
      >
        <Crosshair size={16} />
      </button>
      <button type="button" onClick={() => mapa?.zoomIn()} aria-label="Aumentar zoom" title="Aumentar zoom" className={classeBotao}>
        <Plus size={16} />
      </button>
      <button type="button" onClick={() => mapa?.zoomOut()} aria-label="Diminuir zoom" title="Diminuir zoom" className={classeBotao}>
        <Minus size={16} />
      </button>
      <button
        type="button"
        onClick={() => mapa?.flyTo({ center: [centroPadrao.lng, centroPadrao.lat], zoom: zoomPadrao })}
        aria-label="Voltar à visualização inicial"
        title="Voltar à visualização inicial"
        className={classeBotao}
      >
        <House size={16} />
      </button>
    </div>
  );
}
```

- [ ] **Step 5: Trocar o uso em `pages/Mapa.jsx`**

Linha 4: `import MapaLeaflet from "../components/mapa/MapaLeaflet";` → `import MapaMapLibre from "../components/mapa/MapaMapLibre";`
Linhas ~173 e ~187: `<MapaLeaflet` → `<MapaMapLibre` e `</MapaLeaflet>` → `</MapaMapLibre>`. Nenhuma prop muda.

- [ ] **Step 6: Build e lint**

```bash
cd "c:/PROJETO PÉ-RÍMETRO/frontend"
npm run build
npm run lint
```
Expected: build ok; lint com os mesmos 3 avisos antigos, nenhum novo. (O `npm test` ainda pode falhar em `iconeOcorrencias.test.js` só depois da Task 6; nesta task deve passar.)

- [ ] **Step 7: Verificação manual no navegador (`npm run dev`)**

Conferir, em ordem, e anotar o resultado de cada item:
1. O mapa abre em Recife, com a atribuição "OpenFreeMap / OpenMapTiles / OpenStreetMap" visível no canto.
2. Trechos coloridos por classificação; clicar em um abre o painel e engrossa a linha; clicar ao lado da linha (≈ 8 px) também seleciona.
3. Marcador vermelho de ocorrências no meio do trecho; clicar nele seleciona o trecho.
4. Botões: zoom +/−, início (volta a Recife) e localizar (ponto azul + círculo de precisão, `flyTo` zoom 17).
5. **Alternar tema claro/escuro com o mapa aberto**: o fundo muda e os trechos, ocorrências e ponto do usuário continuam visíveis (risco 3).
6. Busca: escolher uma sugestão centraliza o mapa no ponto.
7. "Novo trecho": cursor vira cruz, cada clique cria vértice, linha tracejada aparece a partir do 2º; salvar cria o trecho; **durante o desenho, clicar em trecho existente não o seleciona**.
8. Filtros por região/status atualizam os trechos.
9. Redimensionar a janela e abrir/fechar o painel lateral: o mapa preenche sem faixa em branco.
10. Console sem erros vermelhos (avisos de *peer dependency* já tratados na Task 1).

- [ ] **Step 8: Tratar WebGL indisponível (risco 5)**

Se o item 10 ou um teste em navegador com WebGL desligado mostrar tela branca com erro, envolver `<Map>` em um *error boundary* simples mostrando "Não foi possível carregar o mapa neste navegador (WebGL indisponível)." no mesmo `Card` do erro de carregamento de `Mapa.jsx`. Se o mapa funcionar normalmente em Chrome/Edge/Firefox atuais, **registrar isso no Backlog em vez de implementar** (YAGNI).

- [ ] **Step 9: Commit**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git add frontend/src/components/mapa frontend/src/pages/Mapa.jsx
git commit -m "Troca o mapa de Leaflet para MapLibre GL com tiles do OpenFreeMap

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Remover o Leaflet

**Files:**
- Remove: `frontend/src/components/mapa/MapaLeaflet.jsx`, `frontend/src/utils/iconeOcorrencias.js`, `frontend/src/utils/iconeOcorrencias.test.js`
- Modify: `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/config/indiceConfig.js:3` (comentário "Leaflet exige hex")

- [ ] **Step 1: Apagar os arquivos substituídos**

```bash
cd "c:/PROJETO PÉ-RÍMETRO/frontend"
git rm src/components/mapa/MapaLeaflet.jsx src/utils/iconeOcorrencias.js src/utils/iconeOcorrencias.test.js
```

- [ ] **Step 2: Confirmar que não sobrou referência**

Run (Grep, `-i`): `leaflet|L\.divIcon|TILES_POR_TEMA|stadia` em `frontend/src`.
Expected: só o comentário de `indiceConfig.js:3`. Atualizar esse comentário para "o MapLibre exige hex" (mesmo comentário em `CamadaDesenhoTrecho` já está atualizado).

- [ ] **Step 3: Desinstalar**

```bash
npm uninstall leaflet react-leaflet
```

- [ ] **Step 4: Suíte completa, lint e build**

```bash
npm test
npm run lint
npm run build
```
Expected: testes verdes (311 − o teste removido de `iconeOcorrencias` + os novos de `geojsonMapa` e `BadgeOcorrencias`); lint com os 3 avisos antigos; build ok. Conferir também que `VITE_STADIA_API_KEY` não é mais citada (Grep em `frontend/` e `README.md`); remover do README/.env de exemplo se existir.

- [ ] **Step 5: Commit**

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git add -A frontend
git commit -m "Remove Leaflet, react-leaflet e o ícone de ocorrências antigo

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
(Conferir com `git status` que `backend_main.log` não entrou no commit.)

---

### Task 7: Documentação no Vault (`c:\CLAUDE\PÉ-RÍMETRO`)

Seguir o `CLAUDE.md` do Vault: frontmatter, wikilinks, REGRA 09/10 (não apagar histórico), ADR numerada.

**Files:**
- Create: `12 - Decisões/ADR-020 - MapLibre GL e OpenFreeMap.md` (a partir de `Template - ADR`)
- Modify: `12 - Decisões/Índice de Decisões.md`, `ADR-004 - Leaflet e OpenStreetMap.md` e `ADR-010 - Provedor de Tiles Stadia Maps.md` (marcar como **substituídas parcialmente** pela ADR-020, sem apagar o conteúdo), `CLAUDE.md` (seção 3, Stack: "Leaflet" → "MapLibre GL"), `00 - Sistema/Status do Projeto.md`, `10 - Tarefas/Backlog.md`, nota de Diário do dia, e as notas que citam Leaflet/Stadia (buscar com Grep por `Leaflet|Stadia` e atualizar só as de estado atual, não as de histórico).

- [ ] **Step 1:** Buscar `Leaflet|Stadia` no Vault e listar as notas afetadas.
- [ ] **Step 2:** Criar a ADR-020 com `status: decidida` **somente se o Tech Lead confirmou D1–D4 e a verificação manual da Task 5 passou**; caso contrário, `status: proposta` com as opções da seção "Análise das alternativas" (REGRA do CLAUDE.md §12: não inventar decisão). Incluir: contexto (Leaflet raster + Stadia exigia chave em produção), decisão, alternativas, consequências (peso do pacote, `dark` não documentado, coordenadas `[lng,lat]`, sem chave de API).
- [ ] **Step 3:** Atualizar as notas listadas, `data_atualizacao` e o [[Índice de Decisões]].
- [ ] **Step 4:** Registrar no Backlog: self-host do OpenFreeMap se for publicar; `React.lazy` na página do mapa (peso); estilo próprio em `public/` se o `dark` sair do ar.
- [ ] **Step 5: Commit** (no repositório do Vault)

```bash
cd "c:/CLAUDE/PÉ-RÍMETRO"
git add -A
git commit -m "Registra a ADR-020 (MapLibre GL e OpenFreeMap) e sincroniza o Vault

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
(Não incluir `.obsidian/workspace.json`, que já aparece modificado.)

---

## Self-Review

- **Cobertura:** biblioteca (T1, T5), estilos/tema (T2), sem chave (T2), trechos coloridos + seleção (T5), ocorrências (T4, T5), usuário/precisão (T5), desenho (T5), controles (T5), remoção do Leaflet (T6), documentação/ADR (T7), alternativas e riscos (análise). Busca com foco e filtros só dependem de props e foram mantidos em `MapaMapLibre` (`focoBusca`).
- **Placeholders:** nenhum; o único ponto condicional é explícito (plano B4 se `dark` não responder `200`; error boundary só se WebGL falhar).
- **Consistência de tipos:** `CENTRO_PADRAO` passou a `{lng, lat}` e é consumido assim em `MapaMapLibre` (`calcularCentro` devolve `{lat, lng}`) e `ControlesMapa` (`centroPadrao.lng/lat`); `pontoCentral` continua devolvendo `[lat, lng]` e é desestruturado como tal; `paraLngLat`, `trechosParaGeoJSON`, `rascunhoParaGeoJSON`, `circuloParaGeoJSON` e `pontoParaGeoJSON` têm os mesmos nomes nas Tasks 3 e 5.
- **Não verificado nesta análise:** suporte do `react-map-gl` 8 ao React 19 (Task 1 confere) e a estabilidade do estilo `dark` (Task 2 confere).
