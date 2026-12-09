import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "./hooks/useAuth";
import { RotasDoApp } from "./App";

vi.mock("./hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("./pages/Landing", () => ({ default: () => <h1>Landing</h1> }));
vi.mock("./pages/Mapa", () => ({ default: () => <h1>Página Mapa</h1> }));
vi.mock("./pages/Avaliacao", () => ({ default: () => <h1>Página Avaliação</h1> }));
vi.mock("./pages/Ocorrencia", () => ({ default: () => <h1>Página Ocorrência</h1> }));
vi.mock("./pages/Login", () => ({ default: () => <h1>Página Entrar</h1> }));
vi.mock("./pages/Cadastro", () => ({ default: () => <h1>Página Cadastrar</h1> }));
vi.mock("./pages/Perfil", () => ({ default: () => <h1>Página Perfil</h1> }));
vi.mock("./pages/Dashboard", () => ({ default: () => <h1>Página Dashboard</h1> }));
vi.mock("./pages/Moderacao", () => ({ default: () => <h1>Página Moderação</h1> }));

// Contador compartilhado com a fábrica do mock (vi.mock é içado; vi.hoisted também).
const contador = vi.hoisted(() => ({ montagensNavbar: 0 }));
vi.mock("./components/AppNavbar", async () => {
  const { useEffect } = await import("react");
  return {
    default: function NavbarFalsa() {
      const navegar = useNavigate();
      useEffect(() => {
        contador.montagensNavbar += 1;
      }, []);
      return <button onClick={() => navegar("/app/perfil")}>ir perfil</button>;
    },
  };
});

function montar(rota, auth = { autenticado: true, ehAdmin: false }) {
  useAuth.mockReturnValue({ usuario: null, ...auth });
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <RotasDoApp />
    </MemoryRouter>
  );
}

describe("Rotas do App", () => {
  afterEach(() => {
    cleanup();
    contador.montagensNavbar = 0;
  });

  it.each([
    ["/app", "Página Mapa"],
    ["/app/avaliacao", "Página Avaliação"],
    ["/app/ocorrencia", "Página Ocorrência"],
    ["/entrar", "Página Entrar"],
    ["/cadastrar", "Página Cadastrar"],
    ["/app/perfil", "Página Perfil"],
    ["/app/dashboard", "Página Dashboard"],
  ])("%s mostra %s", async (rota, titulo) => {
    montar(rota);
    expect(await screen.findByRole("heading", { name: titulo })).toBeTruthy();
  });

  it("moderação exige administrador", async () => {
    montar("/app/moderacao", { autenticado: true, ehAdmin: false });
    expect(await screen.findByRole("heading", { name: "Página Mapa" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Página Moderação" })).toBeNull();
  });

  it("moderação abre para administrador", async () => {
    montar("/app/moderacao", { autenticado: true, ehAdmin: true });
    expect(await screen.findByRole("heading", { name: "Página Moderação" })).toBeTruthy();
  });

  it("perfil sem login não mostra a página", async () => {
    montar("/app/perfil", { autenticado: false, ehAdmin: false });
    expect(await screen.findByRole("heading", { name: "Página Entrar" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Página Perfil" })).toBeNull();
  });

  it("trocar do mapa para o perfil não remonta a navbar", async () => {
    montar("/app");
    await screen.findByRole("heading", { name: "Página Mapa" });
    fireEvent.click(screen.getByText("ir perfil"));
    expect(await screen.findByRole("heading", { name: "Página Perfil" })).toBeTruthy();
    expect(contador.montagensNavbar).toBe(1);
  });
});
