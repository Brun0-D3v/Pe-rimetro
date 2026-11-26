import { describe, expect, it } from "vitest";
import { iniciais } from "./iniciais";

describe("iniciais", () => {
  it("usa a primeira letra do primeiro e do último nome", () => {
    expect(iniciais("ana maria souza")).toBe("AS");
  });
  it("com um nome só usa uma letra", () => {
    expect(iniciais("Ana")).toBe("A");
  });
  it("sem nome devolve interrogação", () => {
    expect(iniciais("   ")).toBe("?");
    expect(iniciais(undefined)).toBe("?");
  });
});
