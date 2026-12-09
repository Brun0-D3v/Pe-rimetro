import { useSyncExternalStore } from "react";

// Pilha de elementos que podem hospedar os avisos. Um <dialog> modal aberto deixa tudo fora dele
// inerte, então os avisos precisam morar dentro do diálogo enquanto ele estiver aberto.
let hosts = [];
const ouvintes = new Set();

function notificar() {
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function registrarHost(elemento) {
  if (!elemento || hosts.includes(elemento)) return;
  hosts = [...hosts, elemento];
  notificar();
}

export function removerHost(elemento) {
  if (!hosts.includes(elemento)) return;
  hosts = hosts.filter((item) => item !== elemento);
  notificar();
}

function assinar(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

const topo = () => hosts[hosts.length - 1] ?? null;

// Host mais recente (o modal do topo) ou null.
export function useHostDeAvisos() {
  return useSyncExternalStore(assinar, topo, () => null);
}
