import { setWorkerUrl } from "maplibre-gl";
import urlDoWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

// O maplibre-gl 6 procura o worker ao lado do próprio arquivo (import.meta.url). Com o Vite isso
// falha: no `vite dev` a biblioteca vai para node_modules/.vite/deps e no build vira um chunk em
// /assets, e nos dois casos o worker não existe ali ("Worker failed to load"). `?worker&url` faz o
// Vite empacotar o worker com as dependências dele e devolve a URL certa para os dois ambientes.
setWorkerUrl(urlDoWorker);
