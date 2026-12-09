import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PainelMapa from "./PainelMapa";

afterEach(cleanup);

describe("PainelMapa", () => {
  it("no celular vira folha na base do mapa, com altura limitada e rolagem própria", () => {
    render(<PainelMapa rotulo="Detalhes do trecho">conteúdo</PainelMapa>);
    const painel = screen.getByRole("region", { name: "Detalhes do trecho" });

    for (const classe of ["bottom-2", "inset-x-2", "max-h-[60%]", "overflow-y-auto"]) {
      expect(painel.className).toContain(classe);
    }
  });

  it("no desktop fica à direita, abaixo do cabeçalho, sem passar da altura do mapa", () => {
    render(<PainelMapa rotulo="Novo trecho">conteúdo</PainelMapa>);
    const painel = screen.getByRole("region", { name: "Novo trecho" });

    for (const classe of ["sm:right-4", "sm:top-20", "sm:max-w-sm", "sm:max-h-[calc(100%-6rem)]"]) {
      expect(painel.className).toContain(classe);
    }
  });

  it("aceita uma altura menor no celular, para sobrar mapa ao traçar", () => {
    render(
      <PainelMapa rotulo="Novo trecho" compacto>
        conteúdo
      </PainelMapa>
    );
    const painel = screen.getByRole("region", { name: "Novo trecho" });

    expect(painel.className).toContain("max-h-[45%]");
    expect(painel.className).not.toContain("max-h-[60%]");
  });
});
