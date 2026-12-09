import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Button from "./Button";

describe("Button", () => {
  afterEach(cleanup);

  it("variante perigo usa o token de erro", () => {
    render(<Button variante="perigo">Excluir</Button>);
    expect(screen.getByRole("button", { name: "Excluir" }).className).toContain("bg-indice-ruim");
  });

  it("carregando desabilita, marca aria-busy e mantém o texto", () => {
    render(<Button carregando>Excluindo...</Button>);
    const botao = screen.getByRole("button", { name: "Excluindo..." });
    expect(botao.disabled).toBe(true);
    expect(botao.getAttribute("aria-busy")).toBe("true");
    expect(botao.querySelector("svg")).not.toBeNull();
  });

  it("sem carregando não mostra spinner nem aria-busy", () => {
    render(<Button>Salvar</Button>);
    const botao = screen.getByRole("button", { name: "Salvar" });
    expect(botao.disabled).toBe(false);
    expect(botao.getAttribute("aria-busy")).toBeNull();
    expect(botao.querySelector("svg")).toBeNull();
  });
});
