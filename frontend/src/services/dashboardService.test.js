import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import {
  buscarHistoricoDoTrecho,
  buscarIndicadores,
  buscarOcorrenciasDoDashboard,
  buscarTrechosCriticos,
} from "./dashboardService";

vi.mock("./api", () => ({ default: { get: vi.fn() } }));

afterEach(() => vi.clearAllMocks());

describe("dashboardService", () => {
  it("indicadores envia a região só quando há uma", async () => {
    api.get.mockResolvedValue({ data: { totalTrechos: 1 } });

    const resultado = await buscarIndicadores({ regiaoId: "r1" });
    await buscarIndicadores({ regiaoId: "" });

    expect(resultado).toEqual({ totalTrechos: 1 });
    expect(api.get).toHaveBeenNthCalledWith(1, "/dashboard/indicadores", { params: { regiaoId: "r1" } });
    expect(api.get).toHaveBeenNthCalledWith(2, "/dashboard/indicadores", { params: { regiaoId: undefined } });
  });

  it("trechos críticos envia dimensão, região e limite", async () => {
    api.get.mockResolvedValue({ data: [] });

    await buscarTrechosCriticos({ regiaoId: "r1", dimensao: "ILUMINACAO", limite: 5 });

    expect(api.get).toHaveBeenCalledWith("/dashboard/trechos-criticos", {
      params: { regiaoId: "r1", dimensao: "ILUMINACAO", limite: 5 },
    });
  });

  it("ocorrências paginam e filtram", async () => {
    api.get.mockResolvedValue({ data: { itens: [], total: 0 } });

    await buscarOcorrenciasDoDashboard({ regiaoId: "r1", categoriaId: "", pagina: 2, tamanho: 10 });

    expect(api.get).toHaveBeenCalledWith("/dashboard/ocorrencias", {
      params: { regiaoId: "r1", categoriaId: undefined, pagina: 2, tamanho: 10 },
    });
  });

  it("histórico usa o id do trecho", async () => {
    api.get.mockResolvedValue({ data: { pontos: [] } });

    await buscarHistoricoDoTrecho("t1");

    expect(api.get).toHaveBeenCalledWith("/dashboard/trechos/t1/historico");
  });
});