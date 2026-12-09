import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderComToast } from "../../test/renderComToast";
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

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Enviar avaliação" })).toBeTruthy();
    expect(screen.queryByText(/substitui a sua avaliação anterior/i)).toBeNull();
  });

  it("com avaliação anterior preenche as notas e avisa que vai substituir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Atualizar avaliação" })).toBeTruthy();
    expect(screen.getByText(/substitui a sua avaliação anterior/i)).toBeTruthy();
    expect(screen.getByLabelText("Calçada").value).toBe("9");
    expect(screen.getByLabelText("Mobiliário urbano").value).toBe("4");
  });

  it("ao enviar repassa o trecho e se a avaliação foi substituída", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    enviarAvaliacao.mockResolvedValue({ substituida: true, trecho: { id: "t1", indiceAtual: 7 } });
    const aoConcluir = vi.fn();

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={aoConcluir} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Atualizar avaliação" }));

    await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith({ id: "t1", indiceAtual: 7 }, { substituida: true }));
  });

  it("sem avaliação anterior não oferece excluir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(null);

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    await screen.findByRole("button", { name: "Enviar avaliação" });
    expect(screen.queryByRole("button", { name: "Excluir minha avaliação" })).toBeNull();
  });

  it("excluir abre o diálogo e, confirmado, repassa o trecho como excluída", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    excluirMinhaAvaliacao.mockResolvedValue({ id: "t1", indiceAtual: null, totalAvaliacoes: 0 });
    const aoConcluir = vi.fn();

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={aoConcluir} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));

    const dialogo = screen.getByRole("dialog", { name: "Excluir avaliação" });
    expect(within(dialogo).getByText(/O índice será recalculado sem ela/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() =>
      expect(aoConcluir).toHaveBeenCalledWith({ id: "t1", indiceAtual: null, totalAvaliacoes: 0 }, { excluida: true })
    );
    expect(excluirMinhaAvaliacao).toHaveBeenCalledWith("t1");
  });

  it("cancelar o diálogo fecha sem excluir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Excluir avaliação" })).getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(excluirMinhaAvaliacao).not.toHaveBeenCalled();
  });

  it("falha ao excluir avisa com a mensagem do servidor e mantém o diálogo", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    excluirMinhaAvaliacao.mockRejectedValue({ response: { data: { mensagem: "Você ainda não avaliou este trecho" } } });

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Você ainda não avaliou este trecho")
    );
    expect(screen.getByRole("button", { name: "Confirmar exclusão" }).disabled).toBe(false);
  });

  it("falha ao enviar avisa por toast", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(null);
    enviarAvaliacao.mockRejectedValue({});

    renderComToast(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Enviar avaliação" }));

    await waitFor(() =>
      expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain(
        "Não foi possível enviar a avaliação. Verifique a conexão e tente novamente."
      )
    );
  });
});
