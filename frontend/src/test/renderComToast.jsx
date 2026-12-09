import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";

// Render para componentes que usam useToast(); `rota` envolve também num MemoryRouter.
export function renderComToast(ui, { rota } = {}) {
  const conteudo = rota ? <MemoryRouter initialEntries={[rota]}>{ui}</MemoryRouter> : ui;
  return render(<ToastProvider>{conteudo}</ToastProvider>);
}
