import { describe, expect, it } from "vitest";
import { descreverFalhaDeCarga } from "./falhaDeCarga";

describe("descreverFalhaDeCarga", () => {
  it.each(["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"])("sem resposta e código %s é falha de conexão", (code) => {
    const falha = descreverFalhaDeCarga({ code });
    expect(falha.titulo).toBe("Sem conexão com o servidor");
    expect(falha.motivo).toContain("internet");
    expect(falha.solucao).toContain("Confira sua conexão");
    expect(falha.acao).toBe("tentar");
  });

  it("401 é sessão expirada e pede para entrar de novo", () => {
    const falha = descreverFalhaDeCarga({ response: { status: 401 } });
    expect(falha.titulo).toBe("Sua sessão expirou");
    expect(falha.solucao).toContain("Entre novamente");
    expect(falha.acao).toBe("entrar");
  });

  it("403 é acesso negado", () => {
    const falha = descreverFalhaDeCarga({ response: { status: 403 } });
    expect(falha.titulo).toBe("Acesso negado");
    expect(falha.acao).toBe("tentar");
  });

  it("429 pede para aguardar", () => {
    const falha = descreverFalhaDeCarga({ response: { status: 429 } });
    expect(falha.titulo).toBe("Muitas tentativas seguidas");
    expect(falha.solucao).toContain("Aguarde");
  });

  it.each([500, 502, 503])("%i é problema do servidor", (status) => {
    const falha = descreverFalhaDeCarga({ response: { status } });
    expect(falha.titulo).toBe("O servidor teve um problema");
    expect(falha.motivo).toContain("nosso lado");
  });

  it("outro status cai no caso inesperado e informa o código", () => {
    const falha = descreverFalhaDeCarga({ response: { status: 418 } });
    expect(falha.titulo).toBe("Não foi possível carregar suas ocorrências");
    expect(falha.motivo).toContain("418");
    expect(falha.acao).toBe("tentar");
  });

  it("erro sem resposta e sem código de rede cai no caso inesperado", () => {
    const falha = descreverFalhaDeCarga(new Error("boom"));
    expect(falha.titulo).toBe("Não foi possível carregar suas ocorrências");
    expect(falha.motivo).toContain("sem resposta");
  });

  it("aceita valores que não são erro sem lançar", () => {
    expect(descreverFalhaDeCarga(undefined).acao).toBe("tentar");
    expect(descreverFalhaDeCarga(null).acao).toBe("tentar");
    expect(descreverFalhaDeCarga(true).acao).toBe("tentar");
  });
});
