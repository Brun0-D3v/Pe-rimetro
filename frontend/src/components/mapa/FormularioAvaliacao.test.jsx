import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarMinhaAvaliacao, enviarAvaliacao, excluirMinhaAvaliacao } from "../../services/avaliacaoService";
import FormularioAvaliacao from "./FormularioAvaliacao";

vi.mock("../../services/avaliacaoService", () => ({
  buscarMinhaAvaliacao: vi.fn(),
  enviarAvaliacao: vi.fn(),
  excluirMinhaAvaliacao: vi.fn(),
}));

const anterior = {
  notaCalcada: 9,
  notaAcessibilidade: 8,
  notaIluminacao: 7,
  notaArborizacao: 6,
  notaTravessias: 5,
  notaMobiliario: 4,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("FormularioAvaliacao", () => {
  it("sem avaliação anterior mostra o envio normal", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(null);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Enviar avaliação" })).toBeTruthy();
    expect(screen.queryByText(/substitui a sua avaliação anterior/i)).toBeNull();
  });

  it("com avaliação anterior preenche as notas e avisa que vai substituir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Atualizar avaliação" })).toBeTruthy();
    expect(screen.getByText(/substitui a sua avaliação anterior/i)).toBeTruthy();
    expect(screen.getByLabelText("Calçada").value).toBe("9");
    expect(screen.getByLabelText("Mobiliário urbano").value).toBe("4");
  });

  it("ao enviar repassa o trecho e se a avaliação foi substituída", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    enviarAvaliacao.mockResolvedValue({ substituida: true, trecho: { id: "t1", indiceAtual: 7 } });
    const aoConcluir = vi.fn();

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={aoConcluir} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Atualizar avaliação" }));

    await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith({ id: "t1", indiceAtual: 7 }, { substituida: true }));
  });

  it("sem avaliação anterior não oferece excluir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(null);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    await screen.findByRole("button", { name: "Enviar avaliação" });
    expect(screen.queryByRole("button", { name: "Excluir minha avaliação" })).toBeNull();
  });

  it("excluir pede confirmação e, confirmado, repassa o trecho como excluída", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    excluirMinhaAvaliacao.mockResolvedValue({ id: "t1", indiceAtual: null, totalAvaliacoes: 0 });
    const aoConcluir = vi.fn();

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={aoConcluir} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));

    expect(screen.getByText(/O índice será recalculado sem ela/)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Manter avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() =>
      expect(aoConcluir).toHaveBeenCalledWith({ id: "t1", indiceAtual: null, totalAvaliacoes: 0 }, { excluida: true })
    );
    expect(excluirMinhaAvaliacao).toHaveBeenCalledWith("t1");
  });

  it("manter avaliação (ou Esc) fecha a confirmação sem excluir e devolve o foco", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Manter avaliação" }));

    expect(screen.queryByText(/O índice será recalculado sem ela/)).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Excluir minha avaliação" }));

    fireEvent.click(screen.getByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Manter avaliação" }), { key: "Escape" });
    expect(screen.queryByText(/O índice será recalculado sem ela/)).toBeNull();
    expect(excluirMinhaAvaliacao).not.toHaveBeenCalled();
  });

  it("falha ao excluir mostra a mensagem do servidor", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    excluirMinhaAvaliacao.mockRejectedValue({ response: { data: { mensagem: "Você ainda não avaliou este trecho" } } });

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    expect(await screen.findByText("Você ainda não avaliou este trecho")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirmar exclusão" }).disabled).toBe(false);
  });
});
