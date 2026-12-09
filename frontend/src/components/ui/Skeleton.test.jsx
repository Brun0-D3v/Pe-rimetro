import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Skeleton from "./Skeleton";

describe("Skeleton", () => {
  afterEach(cleanup);

  it("anuncia o carregamento para leitores de tela", () => {
    render(<Skeleton />);
    expect(screen.getByRole("status").textContent).toContain("Carregando...");
  });

  it("repete os blocos conforme a quantidade, escondidos da árvore acessível", () => {
    const { container } = render(<Skeleton variante="item" quantidade={3} />);
    const blocos = container.querySelectorAll('[data-skeleton="item"]');
    expect(blocos).toHaveLength(3);
    blocos.forEach((bloco) => expect(bloco.getAttribute("aria-hidden")).toBe("true"));
  });
});
