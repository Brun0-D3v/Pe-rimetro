import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FiltrosDashboard from "./FiltrosDashboard";

afterEach(cleanup);

const regioes = [{ id: "r1", nome: "Centro" }];
const categorias = [{ id: "c1", nome: "Buraco na calçada" }];

describe("FiltrosDashboard", () => {
  it("lista regiões, dimensões e categorias", () => {
    render(
      <FiltrosDashboard
        regioes={regioes}
        categorias={categorias}
        valores={{ regiaoId: "", dimensao: "", categoriaId: "" }}
        aoMudar={vi.fn()}
      />
    );

    expect(screen.getByRole("option", { name: "Centro" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Iluminação" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Buraco na calçada" })).toBeTruthy();
  });

  it("avisa qual filtro mudou", () => {
    const aoMudar = vi.fn();
    render(
      <FiltrosDashboard
        regioes={regioes}
        categorias={categorias}
        valores={{ regiaoId: "", dimensao: "", categoriaId: "" }}
        aoMudar={aoMudar}
      />
    );

    fireEvent.change(screen.getByLabelText("Região"), { target: { value: "r1" } });
    fireEvent.change(screen.getByLabelText("Dimensão do índice"), { target: { value: "ILUMINACAO" } });
    fireEvent.change(screen.getByLabelText("Categoria de ocorrência"), { target: { value: "c1" } });

    expect(aoMudar).toHaveBeenCalledWith("regiaoId", "r1");
    expect(aoMudar).toHaveBeenCalledWith("dimensao", "ILUMINACAO");
    expect(aoMudar).toHaveBeenCalledWith("categoriaId", "c1");
    expect(aoMudar).toHaveBeenCalledTimes(3);
  });
});