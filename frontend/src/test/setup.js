import { MotionGlobalConfig } from "framer-motion";

// Animações não são testáveis no jsdom; desligá-las deixa entradas/saídas instantâneas nos testes.
MotionGlobalConfig.skipAnimations = true;

// O jsdom 29 não implementa showModal()/close() do <dialog> (verificado em 2026-12-09).
// Polyfill mínimo, só para testes: abre/fecha pelo atributo `open` e dispara o evento "close".
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.show = function show() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  if (!Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "open")) {
    Object.defineProperty(HTMLDialogElement.prototype, "open", {
      get() {
        return this.hasAttribute("open");
      },
    });
  }
}

// O jsdom não implementa window.scrollTo (só loga "Not implemented"); stub para manter a saída limpa.
window.scrollTo = () => {};
