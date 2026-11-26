import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useImagemProtegida } from "../../hooks/useImagemProtegida";
import Avatar from "./Avatar";

vi.mock("../../hooks/useImagemProtegida", () => ({ useImagemProtegida: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("Avatar", () => {
  it("sem foto mostra as iniciais e não pede imagem", () => {
    useImagemProtegida.mockReturnValue({ url: null, erro: null });
    const { container } = render(<Avatar usuario={{ nome: "Ana Souza", fotoVersao: null }} />);
    expect(container.textContent).toBe("AS");
    expect(useImagemProtegida).toHaveBeenCalledWith(null);
  });

  it("com foto pede a versão atual e mostra a imagem", () => {
    useImagemProtegida.mockReturnValue({ url: "blob:eu", erro: null });
    const { container } = render(<Avatar usuario={{ nome: "Ana", fotoVersao: "v1" }} />);
    expect(useImagemProtegida).toHaveBeenCalledWith("/usuarios/me/foto?v=v1");
    expect(container.querySelector("img").getAttribute("src")).toBe("blob:eu");
    expect(screen.queryByText("A")).toBeNull();
  });
});
