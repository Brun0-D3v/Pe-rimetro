import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BadgeOcorrencias from "./BadgeOcorrencias";

describe("BadgeOcorrencias", () => {
  it("mostra o total e expõe o texto acessível", () => {
    render(<BadgeOcorrencias total={3} texto="3 ocorrências neste trecho" />);
    const selo = screen.getByRole("button", { name: "3 ocorrências neste trecho" });
    expect(selo.textContent).toBe("3");
    expect(selo.getAttribute("title")).toBe("3 ocorrências neste trecho");
  });
});
