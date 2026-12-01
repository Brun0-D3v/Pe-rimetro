import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Moderacao from "./Moderacao";

vi.mock("../components/moderacao/ListaModeracao", () => ({ default: () => <p>lista de ocorrências</p> }));
vi.mock("../components/moderacao/ListaModeracaoTrechos", () => ({ default: () => <p>lista de trechos</p> }));

describe("página de Moderação", () => {
  afterEach(cleanup);

  it("abre em Ocorrências e troca para Trechos", () => {
    render(<Moderacao />);

    const abaOcorrencias = screen.getByRole("tab", { name: "Ocorrências" });
    const abaTrechos = screen.getByRole("tab", { name: "Trechos" });
    expect(abaOcorrencias.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("lista de ocorrências")).toBeTruthy();
    expect(screen.queryByText("lista de trechos")).toBeNull();

    fireEvent.click(abaTrechos);

    expect(abaTrechos.getAttribute("aria-selected")).toBe("true");
    expect(abaOcorrencias.getAttribute("aria-selected")).toBe("false");
    expect(screen.getByRole("tabpanel").textContent).toContain("lista de trechos");
  });

  it("setas do teclado alternam as abas", () => {
    render(<Moderacao />);

    fireEvent.keyDown(screen.getByRole("tab", { name: "Ocorrências" }), { key: "ArrowRight" });

    const abaTrechos = screen.getByRole("tab", { name: "Trechos" });
    expect(abaTrechos.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(abaTrechos);
  });
});
