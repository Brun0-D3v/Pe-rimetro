import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PilhaDeToasts from "./PilhaDeToasts";

const toast = { id: 1, tipo: "sucesso", texto: "Feito." };
const funcoes = { aoFechar: vi.fn(), aoPausar: vi.fn(), aoRetomar: vi.fn() };

describe("PilhaDeToasts e a camada superior", () => {
  afterEach(() => {
    cleanup();
    delete HTMLElement.prototype.showPopover;
    delete HTMLElement.prototype.hidePopover;
    vi.restoreAllMocks();
  });

  it("mostra o popover ao ter avisos, reabre a cada mudança e esconde ao esvaziar", () => {
    let aberto = false;
    const showPopover = vi.fn(() => {
      aberto = true;
    });
    const hidePopover = vi.fn(() => {
      aberto = false;
    });
    HTMLElement.prototype.showPopover = showPopover;
    HTMLElement.prototype.hidePopover = hidePopover;
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (seletor) {
      return seletor === ":popover-open" ? aberto : matches.call(this, seletor);
    });

    const { rerender } = render(<PilhaDeToasts toasts={[]} {...funcoes} />);
    expect(showPopover).not.toHaveBeenCalled();

    rerender(<PilhaDeToasts toasts={[toast]} {...funcoes} />);
    expect(showPopover).toHaveBeenCalledTimes(1);

    rerender(<PilhaDeToasts toasts={[toast, { ...toast, id: 2 }]} {...funcoes} />);
    expect(hidePopover).toHaveBeenCalledTimes(1);
    expect(showPopover).toHaveBeenCalledTimes(2);

    rerender(<PilhaDeToasts toasts={[]} {...funcoes} />);
    expect(hidePopover).toHaveBeenCalledTimes(2);
    expect(showPopover).toHaveBeenCalledTimes(2);
  });

  it("sem suporte a popover não quebra", () => {
    const { rerender } = render(<PilhaDeToasts toasts={[]} {...funcoes} />);
    expect(() => rerender(<PilhaDeToasts toasts={[toast]} {...funcoes} />)).not.toThrow();
  });
});
