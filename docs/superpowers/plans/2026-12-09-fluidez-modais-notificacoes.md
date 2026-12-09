# Fluidez, modais e notificações — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar o app mais fluido e intuitivo: transição suave entre páginas, confirmações e edições em modais no estilo do site, avisos de ação como toasts, e skeletons no primeiro carregamento.

**Architecture:** Peças novas próprias (sem dependências novas): `TransicaoPagina` com `framer-motion` no `Layout` (que passa a ser um só), `Modal`/`ModalConfirmacao` sobre o `<dialog>` nativo, `ToastProvider` + `useToast()` com portal, `Skeleton`, e `Button` com variante `perigo` e prop `carregando`. Depois, as telas existentes migram para essas peças seguindo a regra "toast = resultado de ação; inline = contexto".

**Tech Stack:** React 19, React Router 7, Vite 8, Tailwind 4, `framer-motion` 13.4 (já instalado), `lucide-react`, Vitest 5 + Testing Library + jsdom 29.

**Spec:** `docs/superpowers/specs/2026-12-09-fluidez-modais-notificacoes-design.md` (aprovada pelo Tech Lead em 2026-12-09).

## Global Constraints

- Nenhuma dependência nova no `package.json`.
- Português brasileiro em textos, comentários e mensagens de commit; commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Os textos das mensagens existentes não mudam** (só mudam de lugar: inline → toast/modal).
- Movimento sutil: entrada `opacity 0→1` + `y 8→0` em **250ms**; saída `opacity 1→0` em **150ms**; curva `[0.16, 1, 0.3, 1]` (= `--ease-reveal`). Tudo respeita `prefers-reduced-motion` (CSS existente em `styles/index.css`; no JS, `useReducedMotion`).
- Toasts: no máximo **3** visíveis; sucesso/info somem em **4000ms**; erro fica até fechar; pausa com mouse/foco; sucesso/info `role="status"`, erro `role="alert"`; região `aria-label="Avisos"`.
- Cores só por tokens: sucesso `indice-bom`, erro `indice-ruim`, info `accent-tech`; superfícies `base-3`/`base-4`.
- Mesmas URLs e mesma proteção de rotas após unificar o `Layout`.
- Gates por tarefa (a partir de `frontend/`): `npm test`, `npm run lint` (só os **3** avisos antigos), `npm run build`.
- Ramo: `fluidez-modais-notificacoes` (já existe, a partir de `main` em `7a45b37`). Não commitar `backend_main.log`.

## Decisões deste plano (desvios conscientes da spec)

1. **Saída do `Modal` é instantânea** (spec pedia fade de ~150ms). Motivo: o conteúdo de um `<dialog>` fechado continua no DOM; para os testes (e leitores de tela) não acharem texto "fantasma", o `Modal` só renderiza o conteúdo enquanto `aberto`. A **entrada** continua animada (CSS `@starting-style`).
2. **`Skeleton` anuncia "Carregando..."** para leitores de tela (texto `sr-only` dentro de `role="status"`), em vez de só `aria-hidden`. Vantagem extra: testes que procuram `"Carregando..."` continuam válidos.
3. **`useToast()` fora do `ToastProvider` lança erro** (mesmo padrão do `useAuth`). Testes de componentes que usam toast renderizam com o helper `renderComToast`.
4. **`Cadastro` não muda:** o erro do servidor lá é ligado ao formulário (e-mail já cadastrado etc.), então fica inline pela regra.
5. **Bloco "Ocorrência registrada, mas a foto X não foi enviada" com "Tentar de novo"** (`FormularioOcorrencia`) fica inline: é estado com ação pendente, não evento passageiro.

## File Structure

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `frontend/src/test/setup.js` | Criar | Desliga animações do framer-motion; polyfill de `showModal`/`close` no jsdom |
| `frontend/vite.config.js` | Modificar | `test.setupFiles` |
| `frontend/src/test/renderComToast.jsx` | Criar | `render` envolvido em `ToastProvider` (+ `MemoryRouter` opcional) |
| `frontend/src/components/ui/Button.jsx` (+ `.test.jsx`) | Modificar/Criar | Variante `perigo`; prop `carregando` |
| `frontend/src/components/ui/Skeleton.jsx` (+ `.test.jsx`) | Criar | Blocos de carregamento |
| `frontend/src/context/toastContexto.js` | Criar | `createContext` |
| `frontend/src/context/ToastContext.jsx` (+ `.test.jsx`) | Criar | Provider, fila, temporizadores |
| `frontend/src/hooks/useToast.js` | Criar | Acesso ao contexto |
| `frontend/src/components/ui/PilhaDeToasts.jsx` | Criar | Renderização dos toasts (portal + animação) |
| `frontend/src/main.jsx` | Modificar | Inclui `ToastProvider` |
| `frontend/src/components/ui/Modal.jsx` (+ `.test.jsx`) | Criar | `<dialog>` controlado |
| `frontend/src/components/ui/ModalConfirmacao.jsx` (+ `.test.jsx`) | Criar | Confirmação pronta |
| `frontend/src/styles/index.css` | Modificar | Estilo/animação do `dialog.modal-perimetro` |
| `frontend/src/components/ui/TransicaoPagina.jsx` | Criar | Transição de rota |
| `frontend/src/components/Layout.jsx` | Modificar | Usa `TransicaoPagina` |
| `frontend/src/App.jsx` (+ `App.test.jsx`) | Modificar/Criar | Um único `Layout` |
| `frontend/src/pages/Login.jsx` (+ test) | Modificar | Aviso de sessão vira toast info |
| `frontend/src/components/perfil/*.jsx` (+ tests) | Modificar | Toasts, modais, skeletons |
| `frontend/src/components/mapa/*.jsx`, `pages/Mapa.jsx`, `components/ocorrencia/FormularioOcorrencia.jsx` (+ tests) | Modificar | Toasts, modal de exclusão, véu de carregamento |
| `frontend/src/hooks/useExplicacaoLocalizacao.js` (+ test), `components/mapa/ModalExplicacaoLocalizacao.jsx` | Criar | Pré-permissão de localização |
| `frontend/src/components/moderacao/*.jsx` (+ tests) | Modificar | Modais de confirmação/renomear, toasts, skeletons |
| `frontend/src/pages/Dashboard.jsx`, `components/dashboard/*.jsx` (+ tests) | Modificar | Skeletons |

---

### Task 1: Ambiente de teste + `Button` (`perigo`, `carregando`)

**Files:**
- Create: `frontend/src/test/setup.js`
- Modify: `frontend/vite.config.js`
- Modify: `frontend/src/components/ui/Button.jsx`
- Test: `frontend/src/components/ui/Button.test.jsx`

**Interfaces:**
- Produces: `Button({ variante = "primario" | "secundario" | "fantasma" | "perigo", carregando = false, disabled, children, ...props })`. Com `carregando`, o botão fica `disabled`, com `aria-busy="true"` e um ícone `Loader2` (`aria-hidden`) antes de `children`.
- Produces: ambiente de teste com `MotionGlobalConfig.skipAnimations = true` e `HTMLDialogElement.prototype.showModal/close` funcionando no jsdom (usado pela Task 4).

- [ ] **Step 1: Criar o setup de testes**

`frontend/src/test/setup.js`:

```js
import { MotionGlobalConfig } from "framer-motion";

// Animações não são testáveis no jsdom; desligá-las deixa entradas/saídas instantâneas nos testes.
MotionGlobalConfig.skipAnimations = true;

// O jsdom 29 não implementa showModal()/close() do <dialog> (verificado em 2026-12-09).
// Polyfill mínimo, só para testes: abre/fecha pelo atributo `open` e dispara o evento "close".
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.show = function show() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  if (!Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "open")) {
    Object.defineProperty(HTMLDialogElement.prototype, "open", {
      get() {
        return this.hasAttribute("open");
      },
    });
  }
}
```

Em `frontend/vite.config.js`, dentro de `test`:

```js
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
```

- [ ] **Step 2: Rodar a suíte inteira para garantir que o setup não quebra nada**

Run (de `frontend/`): `npm test`
Expected: os mesmos 319 testes passando.

- [ ] **Step 3: Escrever os testes do `Button` (falham)**

`frontend/src/components/ui/Button.test.jsx`:

```jsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Button from "./Button";

describe("Button", () => {
  afterEach(cleanup);

  it("variante perigo usa o token de erro", () => {
    render(<Button variante="perigo">Excluir</Button>);
    expect(screen.getByRole("button", { name: "Excluir" }).className).toContain("bg-indice-ruim");
  });

  it("carregando desabilita, marca aria-busy e mantém o texto", () => {
    render(<Button carregando>Excluindo...</Button>);
    const botao = screen.getByRole("button", { name: "Excluindo..." });
    expect(botao.disabled).toBe(true);
    expect(botao.getAttribute("aria-busy")).toBe("true");
    expect(botao.querySelector("svg")).not.toBeNull();
  });

  it("sem carregando não mostra spinner nem aria-busy", () => {
    render(<Button>Salvar</Button>);
    const botao = screen.getByRole("button", { name: "Salvar" });
    expect(botao.disabled).toBe(false);
    expect(botao.getAttribute("aria-busy")).toBeNull();
    expect(botao.querySelector("svg")).toBeNull();
  });
});
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `npx vitest run src/components/ui/Button.test.jsx`
Expected: FAIL (classe `bg-indice-ruim` ausente; `disabled` falso com `carregando`).

- [ ] **Step 5: Implementar**

`frontend/src/components/ui/Button.jsx`:

```jsx
import { Loader2 } from "lucide-react";

const variantes = {
  primario: "bg-primary text-texto hover:bg-primary-hover",
  secundario: "border border-base-4 text-texto hover:bg-hover-surface",
  fantasma: "text-texto-mute hover:bg-hover-surface hover:text-texto",
  perigo: "bg-indice-ruim text-base-1 hover:bg-indice-ruim/90",
};

// `carregando` mantém o texto (ex.: "Excluindo...") e acrescenta um spinner, sem mudar a largura de forma brusca.
export default function Button({ variante = "primario", carregando = false, disabled, className = "", children, ...props }) {
  return (
    <button
      className={[
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-fast ease-reveal disabled:cursor-not-allowed disabled:opacity-50",
        variantes[variante],
        className,
      ].join(" ")}
      disabled={disabled || carregando}
      aria-busy={carregando ? "true" : undefined}
      {...props}
    >
      {carregando && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
```

- [ ] **Step 6: Rodar os testes do Button e a suíte inteira**

Run: `npx vitest run src/components/ui/Button.test.jsx` → PASS (3). Depois `npm test`, `npm run lint`, `npm run build`.
Expected: 322 testes passando; lint com os 3 avisos antigos; build ok.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/test/setup.js frontend/vite.config.js frontend/src/components/ui/Button.jsx frontend/src/components/ui/Button.test.jsx
git commit -m "Prepara o ambiente de teste e adiciona as variantes perigo e carregando ao Button

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: `Skeleton`

**Files:**
- Create: `frontend/src/components/ui/Skeleton.jsx`
- Test: `frontend/src/components/ui/Skeleton.test.jsx`

**Interfaces:**
- Produces: `Skeleton({ variante = "linha" | "cartao" | "item", quantidade = 1, className = "" })`. Renderiza um contêiner `role="status"` com texto `sr-only` "Carregando..." e `quantidade` blocos `aria-hidden` com `animate-pulse`.

- [ ] **Step 1: Teste (falha)**

```jsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Skeleton from "./Skeleton";

describe("Skeleton", () => {
  afterEach(cleanup);

  it("anuncia o carregamento para leitores de tela", () => {
    render(<Skeleton />);
    expect(screen.getByRole("status").textContent).toContain("Carregando...");
  });

  it("repete os blocos conforme a quantidade, escondidos da árvore acessível", () => {
    const { container } = render(<Skeleton variante="item" quantidade={3} />);
    const blocos = container.querySelectorAll('[data-skeleton="item"]');
    expect(blocos).toHaveLength(3);
    blocos.forEach((bloco) => expect(bloco.getAttribute("aria-hidden")).toBe("true"));
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/ui/Skeleton.test.jsx` → FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

```jsx
const FORMAS = {
  linha: "h-4 w-full rounded",
  cartao: "h-28 w-full rounded-2xl",
  item: "h-20 w-full rounded-xl",
};

// Bloco de carregamento com a forma do conteúdo. O pulso some com "reduzir movimento" (regra global em index.css).
export default function Skeleton({ variante = "linha", quantidade = 1, className = "" }) {
  return (
    <div role="status" className={["flex flex-col gap-3", className].join(" ")}>
      <span className="sr-only">Carregando...</span>
      {Array.from({ length: quantidade }, (_, indice) => (
        <div
          key={indice}
          data-skeleton={variante}
          aria-hidden="true"
          className={["animate-pulse bg-base-4", FORMAS[variante]].join(" ")}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — PASS (2). Depois `npm test`, `npm run lint`, `npm run build`.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/ui/Skeleton.jsx frontend/src/components/ui/Skeleton.test.jsx
git commit -m "Adiciona o componente Skeleton

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Toasts (`ToastProvider`, `useToast`, `PilhaDeToasts`) + aviso de sessão no Login

**Files:**
- Create: `frontend/src/context/toastContexto.js`, `frontend/src/context/ToastContext.jsx`, `frontend/src/hooks/useToast.js`, `frontend/src/components/ui/PilhaDeToasts.jsx`, `frontend/src/test/renderComToast.jsx`
- Modify: `frontend/src/main.jsx`, `frontend/src/pages/Login.jsx`
- Test: `frontend/src/context/ToastContext.test.jsx`, `frontend/src/pages/Login.test.jsx`

**Interfaces:**
- Produces: `useToast() → { sucesso(texto: string): number, erro(texto: string): number, info(texto: string): number, fechar(id: number): void }`. Lança `Error("useToast precisa ser usado dentro de um ToastProvider")` fora do provider.
- Produces: `ToastProvider({ children })` (em `context/ToastContext.jsx`), constantes exportadas `MAXIMO_TOASTS = 3`, `DURACAO_TOAST_MS = 4000`.
- Produces: `renderComToast(ui, { rota } = {})` em `src/test/renderComToast.jsx` — `render` envolvido em `ToastProvider` e, se `rota` for passada, em `MemoryRouter initialEntries={[rota]}`. Devolve o resultado do `render`.

- [ ] **Step 1: Testes do provider (falham)**

`frontend/src/context/ToastContext.test.jsx`:

```jsx
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToast } from "../hooks/useToast";
import { DURACAO_TOAST_MS, ToastProvider } from "./ToastContext";

let api;
function Captura() {
  api = useToast();
  return null;
}

function montar() {
  render(
    <ToastProvider>
      <Captura />
    </ToastProvider>
  );
}

describe("ToastProvider", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("sucesso aparece como status dentro da região de avisos", () => {
    montar();
    act(() => api.sucesso("Avaliação excluída."));
    const regiao = screen.getByRole("region", { name: "Avisos" });
    expect(regiao.querySelector('[role="status"]').textContent).toContain("Avaliação excluída.");
  });

  it("erro usa role alert", () => {
    montar();
    act(() => api.erro("Não foi possível salvar."));
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível salvar.");
  });

  it("sucesso some sozinho após a duração; erro fica", () => {
    montar();
    act(() => {
      api.sucesso("Salvo.");
      api.erro("Falhou.");
    });
    act(() => vi.advanceTimersByTime(DURACAO_TOAST_MS + 10));
    expect(screen.queryByText("Salvo.")).toBeNull();
    expect(screen.getByText("Falhou.")).toBeTruthy();
  });

  it("mostra no máximo 3; o mais antigo sai", () => {
    montar();
    act(() => {
      api.erro("Um");
      api.erro("Dois");
      api.erro("Três");
      api.erro("Quatro");
    });
    expect(screen.queryByText("Um")).toBeNull();
    expect(screen.getByText("Quatro")).toBeTruthy();
    expect(screen.getAllByRole("alert")).toHaveLength(3);
  });

  it("botão fechar remove o aviso", () => {
    montar();
    act(() => api.erro("Falhou."));
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(screen.queryByText("Falhou.")).toBeNull();
  });

  it("pausa o tempo com o mouse por cima e retoma ao sair", () => {
    montar();
    act(() => api.sucesso("Salvo."));
    fireEvent.mouseEnter(screen.getByText("Salvo.").closest("[data-toast]"));
    act(() => vi.advanceTimersByTime(DURACAO_TOAST_MS + 10));
    expect(screen.getByText("Salvo.")).toBeTruthy();
    fireEvent.mouseLeave(screen.getByText("Salvo.").closest("[data-toast]"));
    act(() => vi.advanceTimersByTime(DURACAO_TOAST_MS + 10));
    expect(screen.queryByText("Salvo.")).toBeNull();
  });

  it("useToast fora do provider lança erro", () => {
    const erroOriginal = console.error;
    console.error = () => {};
    expect(() => render(<Captura />)).toThrow("useToast precisa ser usado dentro de um ToastProvider");
    console.error = erroOriginal;
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/context/ToastContext.test.jsx` → FAIL (módulos inexistentes).

- [ ] **Step 3: Implementar**

`frontend/src/context/toastContexto.js`:

```js
import { createContext } from "react";

export const ToastContexto = createContext(null);
```

`frontend/src/hooks/useToast.js`:

```js
import { useContext } from "react";
import { ToastContexto } from "../context/toastContexto";

export function useToast() {
  const contexto = useContext(ToastContexto);
  if (!contexto) {
    throw new Error("useToast precisa ser usado dentro de um ToastProvider");
  }
  return contexto;
}
```

`frontend/src/context/ToastContext.jsx`:

```jsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PilhaDeToasts from "../components/ui/PilhaDeToasts";
import { ToastContexto } from "./toastContexto";

export const MAXIMO_TOASTS = 3;
export const DURACAO_TOAST_MS = 4000;

// Avisos de resultado de ação (sucesso/erro/info). Erros ficam até a pessoa fechar.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const proximoId = useRef(1);
  const temporizadores = useRef(new Map());

  const fechar = useCallback((id) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
    setToasts((atuais) => atuais.filter((toast) => toast.id !== id));
  }, []);

  const agendar = useCallback(
    (id) => {
      clearTimeout(temporizadores.current.get(id));
      temporizadores.current.set(id, setTimeout(() => fechar(id), DURACAO_TOAST_MS));
    },
    [fechar]
  );

  const pausar = useCallback((id) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
  }, []);

  const adicionar = useCallback(
    (tipo, texto) => {
      const id = proximoId.current++;
      setToasts((atuais) => {
        const proximos = [...atuais, { id, tipo, texto }];
        const excedentes = proximos.slice(0, Math.max(0, proximos.length - MAXIMO_TOASTS));
        excedentes.forEach((toast) => {
          clearTimeout(temporizadores.current.get(toast.id));
          temporizadores.current.delete(toast.id);
        });
        return proximos.slice(-MAXIMO_TOASTS);
      });
      if (tipo !== "erro") agendar(id);
      return id;
    },
    [agendar]
  );

  useEffect(() => {
    const mapa = temporizadores.current;
    return () => mapa.forEach((temporizador) => clearTimeout(temporizador));
  }, []);

  const api = useMemo(
    () => ({
      sucesso: (texto) => adicionar("sucesso", texto),
      erro: (texto) => adicionar("erro", texto),
      info: (texto) => adicionar("info", texto),
      fechar,
    }),
    [adicionar, fechar]
  );

  const retomar = useCallback(
    (id) => {
      const toast = toasts.find((item) => item.id === id);
      if (toast && toast.tipo !== "erro") agendar(id);
    },
    [toasts, agendar]
  );

  return (
    <ToastContexto.Provider value={api}>
      {children}
      <PilhaDeToasts toasts={toasts} aoFechar={fechar} aoPausar={pausar} aoRetomar={retomar} />
    </ToastContexto.Provider>
  );
}
```

`frontend/src/components/ui/PilhaDeToasts.jsx`:

```jsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { createPortal } from "react-dom";

const ESTILOS = {
  sucesso: { icone: CheckCircle2, borda: "border-l-indice-bom", cor: "text-indice-bom", papel: "status" },
  erro: { icone: AlertCircle, borda: "border-l-indice-ruim", cor: "text-indice-ruim", papel: "alert" },
  info: { icone: Info, borda: "border-l-accent-tech", cor: "text-accent-tech", papel: "status" },
};

const EASE_REVEAL = [0.16, 1, 0.3, 1];

// Fica num portal fora do <main>: não sofre a transição de página.
export default function PilhaDeToasts({ toasts, aoFechar, aoPausar, aoRetomar }) {
  const reduzir = useReducedMotion();

  return createPortal(
    <section
      aria-label="Avisos"
      className="pointer-events-none fixed inset-x-3 top-3 z-[2000] flex flex-col gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-auto sm:w-96"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const { icone: Icone, borda, cor, papel } = ESTILOS[toast.tipo];
          return (
            <motion.div
              key={toast.id}
              layout={!reduzir}
              data-toast
              role={papel}
              initial={{ opacity: 0, y: reduzir ? 0 : 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_REVEAL } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              onMouseEnter={() => aoPausar(toast.id)}
              onMouseLeave={() => aoRetomar(toast.id)}
              onFocus={() => aoPausar(toast.id)}
              onBlur={() => aoRetomar(toast.id)}
              className={[
                "pointer-events-auto flex items-start gap-3 rounded-xl border border-base-4 border-l-4 bg-base-3 px-4 py-3 text-sm text-texto shadow-lg",
                borda,
              ].join(" ")}
            >
              <Icone size={18} className={["mt-0.5 shrink-0", cor].join(" ")} aria-hidden="true" />
              <p className="flex-1">{toast.texto}</p>
              <button
                type="button"
                onClick={() => aoFechar(toast.id)}
                aria-label="Fechar aviso"
                className="rounded-md p-1 text-texto-mute transition-colors duration-fast ease-reveal hover:bg-hover-surface hover:text-texto"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </section>,
    document.body
  );
}
```

Nota: `<section aria-label>` tem papel `region` para o Testing Library.

`frontend/src/test/renderComToast.jsx`:

```jsx
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";

// Render para componentes que usam useToast(); `rota` envolve também num MemoryRouter.
export function renderComToast(ui, { rota } = {}) {
  const conteudo = rota ? <MemoryRouter initialEntries={[rota]}>{ui}</MemoryRouter> : ui;
  return render(<ToastProvider>{conteudo}</ToastProvider>);
}
```

`frontend/src/main.jsx`: envolver `<App />` em `<ToastProvider>` **dentro** do `AuthProvider` (o Login usa os dois):

```jsx
import { ToastProvider } from './context/ToastContext.jsx'
// ...
    <PreferenciasProvider>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </PreferenciasProvider>
```

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run src/context/ToastContext.test.jsx` → PASS (7).

- [ ] **Step 5: Login — aviso de sessão vira toast info**

Em `frontend/src/pages/Login.jsx` (hoje linhas ~55-59 mostram `{aviso && <p role="status" ...>{aviso}</p>}`):
- importar `useEffect` (se ainda não) e `useToast`;
- obter `limparAviso` de `useAuth()` (já existe no `AuthContext`);
- remover o bloco `{aviso && (...)}`;
- adicionar:

```jsx
  const toast = useToast();
  useEffect(() => {
    if (!aviso) return;
    toast.info(aviso);
    limparAviso();
  }, [aviso, toast, limparAviso]);
```

Em `frontend/src/pages/Login.test.jsx`: trocar o `render(...)` pelo `renderComToast(..., { rota })` (ou envolver o que já existe em `<ToastProvider>`), e nos testes que verificam o aviso ("Sua sessão expirou..."/"Sua conta foi excluída.") manter o mesmo texto, agora esperado dentro de `screen.getByRole("region", { name: "Avisos" })`. Se o mock de `useAuth` no teste não tiver `limparAviso`, acrescentar `limparAviso: vi.fn()` e verificar que foi chamado uma vez.

- [ ] **Step 6: Gates** — `npm test`, `npm run lint`, `npm run build`.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/context/toastContexto.js frontend/src/context/ToastContext.jsx frontend/src/context/ToastContext.test.jsx frontend/src/hooks/useToast.js frontend/src/components/ui/PilhaDeToasts.jsx frontend/src/test/renderComToast.jsx frontend/src/main.jsx frontend/src/pages/Login.jsx frontend/src/pages/Login.test.jsx
git commit -m "Adiciona os toasts no estilo do site e leva o aviso de sessao do login para eles

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: `Modal` e `ModalConfirmacao`

**Files:**
- Create: `frontend/src/components/ui/Modal.jsx`, `frontend/src/components/ui/ModalConfirmacao.jsx`
- Modify: `frontend/src/styles/index.css`
- Test: `frontend/src/components/ui/Modal.test.jsx`, `frontend/src/components/ui/ModalConfirmacao.test.jsx`

**Interfaces:**
- Consumes: `Button` com `variante="perigo"` e `carregando` (Task 1); polyfill de `<dialog>` (Task 1).
- Produces: `Modal({ aberto, titulo, onFechar, children, acoes, bloqueado = false, focoInicialRef })`. Renderiza `<dialog className="modal-perimetro" aria-labelledby>`; **conteúdo só existe enquanto `aberto`**; `Esc` (keydown e evento `cancel`) e clique no fundo chamam `onFechar` se não `bloqueado`; ao fechar devolve o foco ao elemento focado na abertura.
- Produces: `ModalConfirmacao({ aberto, titulo, mensagem, textoConfirmar, textoOcupado = "Excluindo...", perigosa = false, ocupado = false, onConfirmar, onCancelar, children })`. Botões: confirmar (texto `ocupado ? textoOcupado : textoConfirmar`, `carregando={ocupado}`, variante `perigo` se `perigosa`, senão `primario`) e "Cancelar" (`secundario`, desabilitado se `ocupado`). Foco inicial em Cancelar quando `perigosa`.

- [ ] **Step 1: Testes do `Modal` (falham)**

```jsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Modal from "./Modal";

function Exemplo({ bloqueado = false, aoFechar = () => {} }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button onClick={() => setAberto(true)}>Abrir</button>
      <Modal
        aberto={aberto}
        titulo="Editar ocorrência"
        bloqueado={bloqueado}
        onFechar={() => {
          aoFechar();
          setAberto(false);
        }}
        acoes={<button onClick={() => setAberto(false)}>Fechar</button>}
      >
        <p>Conteúdo do modal</p>
      </Modal>
    </>
  );
}

describe("Modal", () => {
  afterEach(cleanup);

  it("fechado não renderiza o conteúdo", () => {
    render(<Exemplo />);
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("abre como dialog com título acessível", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    const dialogo = screen.getByRole("dialog", { name: "Editar ocorrência" });
    expect(dialogo.hasAttribute("open")).toBe(true);
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
  });

  it("Esc fecha e devolve o foco a quem abriu", () => {
    render(<Exemplo />);
    const abrir = screen.getByText("Abrir");
    abrir.focus();
    fireEvent.click(abrir);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
    expect(document.activeElement).toBe(abrir);
  });

  it("evento cancel do navegador também fecha", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("clique no fundo (o próprio dialog) fecha; clique no conteúdo não", () => {
    render(<Exemplo />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent.click(screen.getByText("Conteúdo do modal"));
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByText("Conteúdo do modal")).toBeNull();
  });

  it("bloqueado ignora Esc e clique no fundo", () => {
    const aoFechar = vi.fn();
    render(<Exemplo bloqueado aoFechar={aoFechar} />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(screen.getByRole("dialog"));
    expect(aoFechar).not.toHaveBeenCalled();
    expect(screen.getByText("Conteúdo do modal")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/ui/Modal.test.jsx` → FAIL.

- [ ] **Step 3: Implementar o `Modal`**

```jsx
import { useEffect, useId, useRef } from "react";

// <dialog> nativo com showModal(): o navegador cuida da camada superior, do fundo inerte e do foco preso.
// O conteúdo só existe enquanto aberto (a saída é instantânea; a entrada é animada no CSS).
export default function Modal({ aberto, titulo, onFechar, children, acoes, bloqueado = false, focoInicialRef }) {
  const refDialogo = useRef(null);
  const focoAnterior = useRef(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = refDialogo.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) {
      focoAnterior.current = document.activeElement;
      dialogo.showModal();
      focoInicialRef?.current?.focus();
    } else if (!aberto && dialogo.open) {
      dialogo.close();
      focoAnterior.current?.focus?.();
      focoAnterior.current = null;
    }
  }, [aberto, focoInicialRef]);

  function pedirFechamento() {
    if (!bloqueado) onFechar();
  }

  return (
    <dialog
      ref={refDialogo}
      aria-labelledby={idTitulo}
      className="modal-perimetro"
      onCancel={(evento) => {
        evento.preventDefault();
        pedirFechamento();
      }}
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          evento.preventDefault();
          pedirFechamento();
        }
      }}
      onClick={(evento) => {
        if (evento.target === refDialogo.current) pedirFechamento();
      }}
    >
      {aberto && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id={idTitulo} className="text-lg font-semibold text-texto">
            {titulo}
          </h2>
          <div className="text-sm text-texto">{children}</div>
          {acoes && <div className="flex flex-wrap justify-end gap-2">{acoes}</div>}
        </div>
      )}
    </dialog>
  );
}
```

Em `frontend/src/styles/index.css`, ao final:

```css
/* Modal (<dialog>): entrada com fade + escala; fundo escurecido com desfoque leve. */
dialog.modal-perimetro {
  width: min(32rem, calc(100vw - 2rem));
  margin: auto;
  padding: 0;
  border: 1px solid var(--color-base-4);
  border-radius: 1rem;
  background: var(--color-base-3);
  color: var(--color-texto);
  box-shadow: 0 20px 50px rgb(0 0 0 / 0.45);
  opacity: 1;
  transform: scale(1);
  transition:
    opacity var(--transition-duration-fast) var(--ease-reveal),
    transform var(--transition-duration-fast) var(--ease-reveal);
}

dialog.modal-perimetro::backdrop {
  background: rgb(0 0 0 / 0.55);
  backdrop-filter: blur(2px);
}

@starting-style {
  dialog.modal-perimetro[open] {
    opacity: 0;
    transform: scale(0.97);
  }
}
```

(A regra global de `prefers-reduced-motion` já zera `transition-duration`.)

- [ ] **Step 4: Rodar e ver passar** — PASS (6).

- [ ] **Step 5: Testes do `ModalConfirmacao` (falham)**

```jsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ModalConfirmacao from "./ModalConfirmacao";

function montar(props = {}) {
  const onConfirmar = vi.fn();
  const onCancelar = vi.fn();
  render(
    <ModalConfirmacao
      aberto
      titulo="Excluir avaliação"
      mensagem="Excluir esta avaliação? O índice do trecho será recalculado sem ela."
      textoConfirmar="Confirmar exclusão"
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
      {...props}
    />
  );
  return { onConfirmar, onCancelar };
}

describe("ModalConfirmacao", () => {
  afterEach(cleanup);

  it("mostra a mensagem e confirma", () => {
    const { onConfirmar } = montar();
    expect(screen.getByRole("dialog", { name: "Excluir avaliação" }).textContent).toContain("recalculado sem ela");
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
  });

  it("cancelar chama onCancelar", () => {
    const { onCancelar } = montar();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it("perigosa: botão de perigo e foco inicial em Cancelar", () => {
    montar({ perigosa: true });
    expect(screen.getByRole("button", { name: "Confirmar exclusão" }).className).toContain("bg-indice-ruim");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancelar" }));
  });

  it("ocupado: mostra o texto de andamento, desabilita os botões e ignora Esc", () => {
    const { onCancelar } = montar({ ocupado: true });
    expect(screen.getByRole("button", { name: "Excluindo..." }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Cancelar" }).disabled).toBe(true);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onCancelar).not.toHaveBeenCalled();
  });

  it("aceita conteúdo extra (ex.: campo de senha)", () => {
    montar({ children: <label>Senha<input /></label> });
    expect(screen.getByLabelText("Senha")).toBeTruthy();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — `npx vitest run src/components/ui/ModalConfirmacao.test.jsx` → FAIL.

- [ ] **Step 7: Implementar**

```jsx
import { useRef } from "react";
import Button from "./Button";
import Modal from "./Modal";

export default function ModalConfirmacao({
  aberto,
  titulo,
  mensagem,
  textoConfirmar,
  textoOcupado = "Excluindo...",
  perigosa = false,
  ocupado = false,
  onConfirmar,
  onCancelar,
  children,
}) {
  const refCancelar = useRef(null);

  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      onFechar={onCancelar}
      bloqueado={ocupado}
      focoInicialRef={perigosa ? refCancelar : undefined}
      acoes={
        <>
          <Button type="button" variante="secundario" ref={refCancelar} onClick={onCancelar} disabled={ocupado}>
            Cancelar
          </Button>
          <Button
            type="button"
            variante={perigosa ? "perigo" : "primario"}
            onClick={onConfirmar}
            carregando={ocupado}
          >
            {ocupado ? textoOcupado : textoConfirmar}
          </Button>
        </>
      }
    >
      <p>{mensagem}</p>
      {children && <div className="mt-4">{children}</div>}
    </Modal>
  );
}
```

Nota: o `Button` repassa `ref` via `...props` (React 19 trata `ref` como prop).

- [ ] **Step 8: Rodar e ver passar** — PASS (5). Gates: `npm test`, `npm run lint`, `npm run build`.

- [ ] **Step 9: Commit**

```bash
git add frontend/src/components/ui/Modal.jsx frontend/src/components/ui/Modal.test.jsx frontend/src/components/ui/ModalConfirmacao.jsx frontend/src/components/ui/ModalConfirmacao.test.jsx frontend/src/styles/index.css
git commit -m "Adiciona Modal e ModalConfirmacao sobre o dialog nativo

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Um único `Layout` + `TransicaoPagina`

**Files:**
- Create: `frontend/src/components/ui/TransicaoPagina.jsx`, `frontend/src/App.test.jsx`
- Modify: `frontend/src/App.jsx`, `frontend/src/components/Layout.jsx`

**Interfaces:**
- Produces: `TransicaoPagina()` — renderiza o `useOutlet()` atual animado e chaveado por `pathname`. Sem props.
- `App` exporta o mesmo `default function App()`; para testar, exportar também `export function RotasDoApp()` (o `<Routes>` sem o `BrowserRouter`), usado por `App` dentro do `BrowserRouter`.

- [ ] **Step 1: Teste de rotas (falha)**

`frontend/src/App.test.jsx` — garante as mesmas URLs, a proteção e que a navbar **não** remonta ao trocar de página. Mockar páginas pesadas para isolar o roteamento:

```jsx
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
    expect(screen.queryByRole("heading", { name: "Página Moderação" })).toBeNull();
  });

  it("moderação abre para administrador", async () => {
    montar("/app/moderacao", { autenticado: true, ehAdmin: true });
    expect(await screen.findByRole("heading", { name: "Página Moderação" })).toBeTruthy();
  });

  it("perfil sem login não mostra a página", () => {
    montar("/app/perfil", { autenticado: false, ehAdmin: false });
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
```

Antes de escrever, **ler `frontend/src/components/RotaProtegida.jsx`** para confirmar quais campos de `useAuth` ele usa (`autenticado`, `ehAdmin`, e talvez `carregando`) e incluí-los no mock com valores coerentes. Se o lint reclamar do `eslint-disable` (o projeto usa `oxlint`), remova o comentário — ele é só para a regra de dependências.

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/App.test.jsx` → FAIL (`RotasDoApp` não exportado; navbar remonta).

- [ ] **Step 3: Unificar o Layout em `App.jsx`**

```jsx
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Avaliacao from "./pages/Avaliacao";
import Dashboard from "./pages/Dashboard";
import Mapa from "./pages/Mapa";
import Ocorrencia from "./pages/Ocorrencia";
import Login from "./pages/Login";
import Cadastro from "./pages/Cadastro";
import Moderacao from "./pages/Moderacao";
import Perfil from "./pages/Perfil";
import RotaProtegida from "./components/RotaProtegida";

// Um único Layout para todas as páginas internas: a navbar não remonta e só o conteúdo transiciona.
export function RotasDoApp() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route element={<Layout />}>
        <Route path="app" element={<Mapa />} />
        <Route path="app/avaliacao" element={<Avaliacao />} />
        <Route path="app/ocorrencia" element={<Ocorrencia />} />
        <Route path="entrar" element={<Login />} />
        <Route path="cadastrar" element={<Cadastro />} />
        <Route element={<RotaProtegida />}>
          <Route path="app/perfil" element={<Perfil />} />
          <Route path="app/dashboard" element={<Dashboard />} />
          <Route element={<RotaProtegida apenasAdmin />}>
            <Route path="app/moderacao" element={<Moderacao />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RotasDoApp />
    </BrowserRouter>
  );
}
```

- [ ] **Step 4: `TransicaoPagina` e `Layout`**

`frontend/src/components/ui/TransicaoPagina.jsx`:

```jsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";

const EASE_REVEAL = [0.16, 1, 0.3, 1];

// Guarda o outlet da rota em que nasceu: durante a saída, a página antiga continua renderizada.
function OutletCongelado() {
  const outlet = useOutlet();
  const [congelado] = useState(outlet);
  return congelado;
}

// Ao chegar numa página (não no primeiro carregamento): rolagem ao topo e foco no título, para leitores de tela.
function focarTitulo(elemento) {
  window.scrollTo(0, 0);
  const titulo = elemento?.querySelector("h1");
  if (!titulo) return;
  if (!titulo.hasAttribute("tabindex")) titulo.setAttribute("tabindex", "-1");
  titulo.focus({ preventScroll: true });
}

export default function TransicaoPagina() {
  const { pathname } = useLocation();
  const reduzir = useReducedMotion();
  const primeiraRenderizacao = useRef(true);
  const refConteudo = useRef(null);

  useEffect(() => {
    primeiraRenderizacao.current = false;
  }, []);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        ref={refConteudo}
        initial={{ opacity: 0, y: reduzir ? 0 : 8 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_REVEAL } }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        onAnimationComplete={(definicao) => {
          if (definicao === "exit" || primeiraRenderizacao.current) return;
          focarTitulo(refConteudo.current);
        }}
      >
        <OutletCongelado />
      </motion.div>
    </AnimatePresence>
  );
}
```

Atenção ao `onAnimationComplete`: no framer-motion ele recebe a *definição* animada (o objeto `animate` ou `exit`), não a string `"exit"`. Implementar assim: usar `onAnimationComplete` só para a entrada comparando com o objeto — guardar `const animacaoEntrada = {...}` numa constante e checar `if (definicao !== animacaoEntrada) return;`. Se com `skipAnimations` o callback não disparar nos testes, não há teste que dependa dele (o foco no título é verificado manualmente).

`frontend/src/components/Layout.jsx`:

```jsx
import AppNavbar from "./AppNavbar";
import TransicaoPagina from "./ui/TransicaoPagina";

export default function Layout() {
  return (
    <div className="min-h-screen bg-base-2">
      <AppNavbar />
      <main className="px-4 pb-8 pt-24 md:px-8">
        <TransicaoPagina />
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Rodar e ver passar** — `npx vitest run src/App.test.jsx` → PASS. Gates: `npm test`, `npm run lint`, `npm run build`. Se algum teste de página existente que renderiza `Layout` quebrar por causa do `AnimatePresence`, investigar antes de mexer no teste (com `skipAnimations` a troca deve ser imediata).

- [ ] **Step 6: Commit**

```bash
git add frontend/src/App.jsx frontend/src/App.test.jsx frontend/src/components/Layout.jsx frontend/src/components/ui/TransicaoPagina.jsx
git commit -m "Unifica o Layout e adiciona a transicao suave entre paginas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Perfil — modais, toasts e skeletons

**Files (todos em `frontend/src/components/perfil/`, cada um com seu `.test.jsx`):**
- Modify: `MinhasAvaliacoes.jsx`, `MinhasOcorrencias.jsx`, `ExcluirConta.jsx`, `AlterarSenha.jsx`, `DadosConta.jsx`, `FotoPerfil.jsx`

**Interfaces:**
- Consumes: `useToast` (Task 3), `renderComToast` (Task 3), `Modal`/`ModalConfirmacao` (Task 4), `Skeleton` (Task 2), `Button` `carregando`/`perigo` (Task 1).

**Regras desta tarefa (aplicar em cada arquivo):**
- Sucesso de ação → `toast.sucesso(<texto atual>)`; falha de ação sem campo → `toast.erro(<mensagem do backend ?? texto atual>)`. Remover o estado e o JSX inline correspondentes (`sucesso`, `salvo`, `erroServidor`, `erro` de ação).
- Erros de validação de campo continuam inline (ex.: "Informe sua senha.", erros do `CampoTexto`).
- Falha ao **carregar** a lista continua inline com "Tentar de novo".
- Confirmações inline → `ModalConfirmacao`; edição inline → `Modal`. Remover refs/`useEffect` de foco e `onKeyDown` de Escape que só existiam para a confirmação inline.
- Primeiro carregamento ("Carregando..." com lista vazia) → `<Skeleton variante="item" quantidade={3} className="mt-4" />`.
- Botões com texto de andamento → `carregando={<estado>}` mantendo o texto (ex.: `{salvando ? "Salvando..." : "Salvar alterações"}`).
- Nos testes: trocar `render(<MemoryRouter>…</MemoryRouter>)` por `renderComToast(<Componente />, { rota: "/" })` (ou sem `rota` se o componente não usa router); asserts de sucesso/erro de ação passam a olhar `screen.getByRole("region", { name: "Avisos" })` (mesmos textos); asserts de confirmação passam a olhar `screen.getByRole("dialog", { name: <titulo> })`; testes que apertavam `Escape` num grupo passam a disparar `fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })`; testes de foco que a lógica manual garantia são substituídos pelos do `Modal` (Task 4) — apagar só os que testavam a lógica removida, e dizer no relatório quais foram.

- [ ] **Step 1: `MinhasAvaliacoes` — exemplo completo (TDD)**

Novo teste de exclusão (substitui os dois testes de exclusão atuais) em `MinhasAvaliacoes.test.jsx`, com `import { renderComToast } from "../../test/renderComToast";` e `montar` usando `renderComToast(<MinhasAvaliacoes />, { rota: "/" })`:

```jsx
  it("excluir abre o modal, chama a API com o trecho, remove o item e avisa", async () => {
    const remover = vi.fn();
    excluirMinhaAvaliacao.mockResolvedValue({ id: "t1" });
    montar({ itens: [avaliacao], total: 1, remover });

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    const dialogo = screen.getByRole("dialog", { name: "Excluir avaliação" });
    expect(dialogo.textContent).toContain("O índice do trecho será recalculado sem ela");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() => expect(remover).toHaveBeenCalledWith("a1"));
    expect(excluirMinhaAvaliacao).toHaveBeenCalledWith("t1");
    expect(screen.getByRole("region", { name: "Avisos" }).textContent).toContain("Avaliação excluída.");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("falha ao excluir mantém o modal e o item e mostra o erro como aviso", async () => {
    const remover = vi.fn();
    excluirMinhaAvaliacao.mockRejectedValue(new Error("rede"));
    montar({ itens: [avaliacao], total: 1, remover });

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível excluir a avaliação. Tente novamente.");
    expect(screen.getByRole("dialog", { name: "Excluir avaliação" })).toBeTruthy();
    expect(remover).not.toHaveBeenCalled();
  });
```

(importar `within` de `@testing-library/react`). O teste "mostra o carregamento inicial" continua passando porque o `Skeleton` tem "Carregando..." em `sr-only`; mantê-lo.

Rodar `npx vitest run src/components/perfil/MinhasAvaliacoes.test.jsx` → FAIL. Então substituir o `ItemAvaliacao` e o carregamento:

```jsx
import { useState } from "react";
import { Link } from "react-router-dom";
import { DIMENSOES } from "../../config/dimensoes";
import { formatarIndice, rotuloDaClassificacao, tomDaClassificacao } from "../../config/indiceConfig";
import { useMinhasAvaliacoes } from "../../hooks/useMinhasAvaliacoes";
import { useToast } from "../../hooks/useToast";
import { excluirMinhaAvaliacao } from "../../services/avaliacaoService";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import ModalConfirmacao from "../ui/ModalConfirmacao";
import Skeleton from "../ui/Skeleton";

function formatarData(iso) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function ItemAvaliacao({ avaliacao, aoExcluir }) {
  const toast = useToast();
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  async function confirmarExclusao() {
    setExcluindo(true);
    try {
      await excluirMinhaAvaliacao(avaliacao.trechoId);
      setConfirmando(false);
      toast.sucesso("Avaliação excluída.");
      aoExcluir(avaliacao.id);
    } catch (e) {
      toast.erro(e?.response?.data?.mensagem ?? "Não foi possível excluir a avaliação. Tente novamente.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <li className="rounded-xl border border-base-4 p-4">
      {/* cabeçalho, notas e rodapé: iguais ao arquivo atual, exceto o botão Excluir abaixo */}
      ...
          <Button type="button" variante="fantasma" onClick={() => setConfirmando(true)}>
            Excluir
          </Button>
      ...
      <ModalConfirmacao
        aberto={confirmando}
        titulo="Excluir avaliação"
        mensagem="Excluir esta avaliação? O índice do trecho será recalculado sem ela."
        textoConfirmar="Confirmar exclusão"
        perigosa
        ocupado={excluindo}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setConfirmando(false)}
      />
    </li>
  );
}
```

Os trechos marcados com `...` são **o JSX atual do arquivo, sem mudança** (título/badge, `<dl>` das notas, "Índice atual do trecho" e o link "Ver no mapa"). Removidos: `erro`/`setErro`, `refBotaoExcluir`, `refCancelar`, `confirmacaoAberta`, `idPergunta`, o `useEffect` de foco, o bloco `{confirmando && (...)}` inline, o `{erro && <p role="alert">}` e a condição `{!confirmando && ...}` no botão Excluir (o botão fica sempre visível). No componente principal: `{carregando && itens.length === 0 && <Skeleton variante="item" quantidade={3} className="mt-4" />}` e o "Carregar mais" com `carregando={carregando}`:

```jsx
          <Button variante="secundario" onClick={carregarMais} carregando={carregando}>
            {carregando ? "Carregando..." : "Carregar mais"}
          </Button>
```

Rodar → PASS.

- [ ] **Step 2: `MinhasOcorrencias`**
  - Excluir ocorrência → `ModalConfirmacao` (`titulo="Excluir ocorrência"`, mensagem = o texto atual da confirmação, `textoConfirmar="Confirmar exclusão"`, `perigosa`, `ocupado={excluindo}`); sucesso: `toast.sucesso("Ocorrência excluída.")` — **ler o arquivo**: se já existir texto de sucesso, usar o existente; erro: `toast.erro(mensagemDeErro(e, "Não foi possível excluir a ocorrência. Tente novamente."))`.
  - Editar ocorrência (formulário que hoje abre dentro do item; botões "Salvar"/"Cancelar") → `Modal` com `titulo="Editar ocorrência"`, o mesmo formulário como `children` e os botões como `acoes` (`Salvar` com `carregando={salvando}`), `bloqueado={salvando}`; sucesso fecha o modal + `toast.sucesso("Ocorrência atualizada.")` (ou o texto existente, se houver); erro `toast.erro(mensagemDeErro(e, "Não foi possível salvar a alteração. Tente novamente."))` mantendo o modal aberto. Validação de campo do formulário continua inline dentro do modal.
  - Remover `refEditar`/`refExcluir`/`refCancelarExclusao` e efeitos de foco que só serviam às versões inline.
  - Carregamento inicial → `Skeleton item ×3`; "Carregar mais" com `carregando`.
  - Testes: aplicar as regras desta tarefa; manter um teste de "editar salva e avisa" e um de "editar falha mantém modal", e os dois de exclusão (sucesso/falha) no formato do Step 1.

- [ ] **Step 3: `ExcluirConta`**
  - O botão "Excluir conta" abre `ModalConfirmacao` com `titulo="Excluir conta"`, `mensagem` = o texto de aviso atual da seção, `textoConfirmar="Excluir minha conta definitivamente"`, `perigosa`, `ocupado={excluindo}`, e o campo de senha atual (`id="excluir-senha"`) como `children`.
  - "Informe sua senha." continua inline (é validação do campo), dentro do modal; o foco vai ao campo como hoje.
  - Falha de servidor (`MENSAGEM_SEM_CONEXAO` ou mensagem do backend) → `toast.erro`, modal continua aberto.
  - Sucesso: segue chamando `encerrarSessao("Sua conta foi excluída.")` (o aviso aparece como toast no Login pela Task 3).
  - Testes: abrir o modal, validação inline, erro como aviso, sucesso chamando `encerrarSessao`.

- [ ] **Step 4: `AlterarSenha`, `DadosConta`, `FotoPerfil`**
  - `AlterarSenha`: `sucesso` → `toast.sucesso("Senha alterada.")`; `erroServidor` → `toast.erro(erroServidor)`; botão com `carregando={salvando}`. Remover o `<div>` de mensagens se ficar vazio. Validações de campo inalteradas.
  - `DadosConta`: `salvo` → `toast.sucesso("Perfil atualizado.")`; `erroServidor` → `toast.erro(...)`; botão `carregando={salvando}`.
  - `FotoPerfil`: `setSucesso(mensagem)` → `toast.sucesso(mensagem)` ("Foto atualizada." / "Foto removida."); erros → `toast.erro(...)`; botões com `carregando={ocupado}`.
  - Testes: mesmos textos, agora na região "Avisos".

- [ ] **Step 5: Gates** — `npm test`, `npm run lint`, `npm run build`. Conferir também `src/pages/Perfil.test.jsx` (renderiza esses componentes): envolver com `ToastProvider` se quebrar por `useToast`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/perfil frontend/src/pages/Perfil.test.jsx
git commit -m "Leva as confirmacoes e edicoes do perfil para modais e os avisos para toasts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Mapa — exclusão em modal, toasts, véu de carregamento e pré-permissão de localização

**Files:**
- Modify: `frontend/src/components/mapa/FormularioAvaliacao.jsx`, `frontend/src/components/mapa/PainelDetalheTrecho.jsx`, `frontend/src/components/mapa/PainelNovoTrecho.jsx`, `frontend/src/components/ocorrencia/FormularioOcorrencia.jsx`, `frontend/src/pages/Mapa.jsx`
- Create: `frontend/src/hooks/useExplicacaoLocalizacao.js`, `frontend/src/hooks/useExplicacaoLocalizacao.test.js`, `frontend/src/components/mapa/ModalExplicacaoLocalizacao.jsx`
- Test: `FormularioAvaliacao.test.jsx`, `PainelDetalheTrecho.test.jsx`, `FormularioOcorrencia.test.jsx`

**Interfaces:**
- Consumes: `useToast`, `renderComToast`, `Modal`, `ModalConfirmacao`, `Button carregando`.
- Produces: `useExplicacaoLocalizacao(aoPermitir: () => void) → { pedir(): void, aberto: boolean, permitir(): void, recusar(): void }` e a constante `CHAVE_EXPLICACAO_LOCALIZACAO = "perimetro.localizacaoExplicada"`.
- Produces: `ModalExplicacaoLocalizacao({ aberto, onPermitir, onRecusar })`.

- [ ] **Step 1: Hook da pré-permissão (TDD)**

`frontend/src/hooks/useExplicacaoLocalizacao.test.js`:

```js
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAVE_EXPLICACAO_LOCALIZACAO, useExplicacaoLocalizacao } from "./useExplicacaoLocalizacao";

describe("useExplicacaoLocalizacao", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    delete navigator.permissions;
    vi.restoreAllMocks();
  });

  it("na primeira vez abre a explicação em vez de pedir a localização", async () => {
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    expect(result.current.aberto).toBe(true);
    expect(ativar).not.toHaveBeenCalled();
  });

  it("permitir fecha, lembra a escolha e ativa", async () => {
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    act(() => result.current.permitir());
    expect(result.current.aberto).toBe(false);
    expect(ativar).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(CHAVE_EXPLICACAO_LOCALIZACAO)).toBe("1");
  });

  it("recusar fecha sem ativar e sem lembrar", async () => {
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    act(() => result.current.recusar());
    expect(result.current.aberto).toBe(false);
    expect(ativar).not.toHaveBeenCalled();
    expect(localStorage.getItem(CHAVE_EXPLICACAO_LOCALIZACAO)).toBeNull();
  });

  it("com a explicação já aceita, pede direto", async () => {
    localStorage.setItem(CHAVE_EXPLICACAO_LOCALIZACAO, "1");
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    expect(result.current.aberto).toBe(false);
    expect(ativar).toHaveBeenCalledTimes(1);
  });

  it("com permissão já concedida no navegador, pede direto", async () => {
    navigator.permissions = { query: vi.fn().mockResolvedValue({ state: "granted" }) };
    const ativar = vi.fn();
    const { result } = renderHook(() => useExplicacaoLocalizacao(ativar));
    await act(async () => result.current.pedir());
    await waitFor(() => expect(ativar).toHaveBeenCalledTimes(1));
    expect(result.current.aberto).toBe(false);
  });
});
```

Rodar → FAIL. Implementar `frontend/src/hooks/useExplicacaoLocalizacao.js`:

```js
import { useCallback, useState } from "react";

export const CHAVE_EXPLICACAO_LOCALIZACAO = "perimetro.localizacaoExplicada";

function explicacaoJaAceita() {
  try {
    return localStorage.getItem(CHAVE_EXPLICACAO_LOCALIZACAO) === "1";
  } catch {
    return false;
  }
}

async function permissaoJaConcedida() {
  try {
    const status = await navigator.permissions?.query({ name: "geolocation" });
    return status?.state === "granted";
  } catch {
    return false;
  }
}

// Antes do pedido nativo do navegador, explica no estilo do site por que usamos a localização.
export function useExplicacaoLocalizacao(aoPermitir) {
  const [aberto, setAberto] = useState(false);

  const pedir = useCallback(async () => {
    if (explicacaoJaAceita() || (await permissaoJaConcedida())) {
      aoPermitir();
      return;
    }
    setAberto(true);
  }, [aoPermitir]);

  const permitir = useCallback(() => {
    try {
      localStorage.setItem(CHAVE_EXPLICACAO_LOCALIZACAO, "1");
    } catch {
      // sem localStorage (modo privado restrito): só não lembra a escolha
    }
    setAberto(false);
    aoPermitir();
  }, [aoPermitir]);

  const recusar = useCallback(() => setAberto(false), []);

  return { pedir, aberto, permitir, recusar };
}
```

Rodar → PASS (5).

- [ ] **Step 2: Modal da explicação e ligação em `Mapa.jsx`**

`frontend/src/components/mapa/ModalExplicacaoLocalizacao.jsx`:

```jsx
import Button from "../ui/Button";
import Modal from "../ui/Modal";

export default function ModalExplicacaoLocalizacao({ aberto, onPermitir, onRecusar }) {
  return (
    <Modal
      aberto={aberto}
      titulo="Usar sua localização?"
      onFechar={onRecusar}
      acoes={
        <>
          <Button type="button" variante="secundario" onClick={onRecusar}>
            Agora não
          </Button>
          <Button type="button" onClick={onPermitir}>
            Permitir
          </Button>
        </>
      }
    >
      <p>
        Mostramos seu ponto no mapa para facilitar avaliar os trechos perto de você. A localização fica só no seu
        navegador e não é enviada ao servidor.
      </p>
    </Modal>
  );
}
```

Em `pages/Mapa.jsx`, a função `aoLocalizar` atual (centraliza se já ativo; senão marca `aguardandoPrimeiroFix` e chama `ativar()`) passa a:

```jsx
  const iniciarLocalizacao = useCallback(() => {
    aguardandoPrimeiroFix.current = true;
    ativar();
  }, [ativar]);
  const explicacao = useExplicacaoLocalizacao(iniciarLocalizacao);

  function aoLocalizar() {
    if (estadoLocalizacao === "ativo" && posicaoUsuario) {
      setPedidoCentralizar((atual) => atual + 1);
      return;
    }
    explicacao.pedir();
  }
```

e, dentro do JSX da página (no mesmo nível dos outros painéis):

```jsx
      <ModalExplicacaoLocalizacao
        aberto={explicacao.aberto}
        onPermitir={explicacao.permitir}
        onRecusar={explicacao.recusar}
      />
```

(importar `useCallback`, o hook e o componente; conferir que `ativar` vem estável de `useLocalizacao` — é um `useCallback` lá).

- [ ] **Step 3: `FormularioAvaliacao` e `PainelDetalheTrecho`**
  - `FormularioAvaliacao`: a confirmação inline "Excluir sua avaliação deste trecho? …" (linhas ~140-170) → `ModalConfirmacao` com `titulo="Excluir avaliação"`, `mensagem` = o texto atual, `textoConfirmar="Confirmar exclusão"`, `perigosa`, `ocupado={excluindo}`. Falha de exclusão e de envio (`mensagemDeErro(falha)` / "Não foi possível excluir a avaliação. Tente novamente.") → `toast.erro(...)`. Remover o `<p role="alert">` de erro de ação e a lógica de foco/Escape da confirmação inline. O `<p role="status">` da linha ~91 (estado do formulário — **ler o que ele mostra**: se for resultado de ação, vira toast; se for contexto, ex.: "Você já avaliou este trecho em …", fica). Botão enviar com `carregando={enviando}`.
  - `PainelDetalheTrecho`: `setConfirmacao("Avaliação excluída." | "Avaliação atualizada. Obrigado!" | "Avaliação enviada. Obrigado!")` → `toast.sucesso(<mesmo texto>)`; "Ocorrência registrada. Obrigado!" → `toast.sucesso(...)`. Remover os estados `confirmacao`/`confirmacaoOcorrencia` e os dois `<p role="status">`.
  - Testes (`FormularioAvaliacao.test.jsx`, `PainelDetalheTrecho.test.jsx`): `renderComToast`; mesmos textos na região "Avisos"; exclusão via diálogo.

- [ ] **Step 4: `PainelNovoTrecho`/`Mapa.jsx` e `FormularioOcorrencia`**
  - `Mapa.jsx` `salvarTrecho`: sucesso → `toast.sucesso("Trecho criado.")`; falha → `toast.erro(falha.response?.data?.mensagem ?? "Não foi possível salvar o trecho. Verifique a conexão e tente novamente.")` e remover o estado `erroTrecho` e a prop correspondente do `PainelNovoTrecho` (o `<p role="alert">` dele sai). O `role="status"` do `PainelNovoTrecho` (contagem de pontos, ex.: "Nenhum ponto marcado ainda.") **fica** (é estado). Botão "Salvar trecho" com `carregando={salvando}`.
  - `FormularioOcorrencia`: falha de envio (`mensagemDeErro(falha)`) → `toast.erro`; validação "Escolha uma categoria" e erro de foto inválida (`setErroFoto`) continuam inline; o bloco "Ocorrência registrada, mas a foto … não foi enviada" com "Tentar de novo" **fica inline** (decisão 5); botão enviar com `carregando={enviando}`. Ler `pages/Ocorrencia.jsx`: se lá houver mensagem de sucesso inline, vira toast com o mesmo texto.
  - Carregamento do mapa (`pages/Mapa.jsx`, bloco `if (carregando && trechos.length === 0)` que hoje mostra um `Card` com "Carregando trechos..."): trocar por um placeholder do tamanho do mapa:

```jsx
  if (carregando && trechos.length === 0) {
    return (
      <div className="relative h-[calc(100dvh-8rem)] w-full overflow-hidden rounded-2xl bg-base-3">
        <div className="absolute inset-0 animate-pulse bg-base-4/40" aria-hidden="true" />
        <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-texto-mute">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          Carregando trechos...
        </div>
      </div>
    );
  }
```

(manter o resto do bloco atual se houver título `h1` — **ler o bloco** e preservar o `h1` "Mapa" se existir, como `sr-only`).
  - Testes: `FormularioOcorrencia.test.jsx` com `renderComToast`, falha de envio na região "Avisos".

- [ ] **Step 5: Gates** — `npm test`, `npm run lint`, `npm run build`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/mapa frontend/src/components/ocorrencia frontend/src/pages/Mapa.jsx frontend/src/pages/Ocorrencia.jsx frontend/src/hooks/useExplicacaoLocalizacao.js frontend/src/hooks/useExplicacaoLocalizacao.test.js
git commit -m "Leva avisos do mapa para toasts, exclusao de avaliacao para modal e explica a localizacao antes de pedir

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Moderação — confirmações e renomear em modais, toasts e skeletons

**Files:**
- Modify: `frontend/src/components/moderacao/ListaModeracao.jsx`, `frontend/src/components/moderacao/ListaModeracaoTrechos.jsx`
- Test: `ListaModeracao.test.jsx`, `ListaModeracaoTrechos.test.jsx`, `frontend/src/pages/Moderacao.test.jsx`

**Interfaces:** consome `useToast`, `renderComToast`, `Modal`, `ModalConfirmacao`, `Skeleton`, `Button carregando`.

- [ ] **Step 1: `ListaModeracao` (ocorrências)**
  - "Ocultar" passa a abrir `ModalConfirmacao` (`titulo="Ocultar ocorrência"`, `mensagem="Ocultar esta ocorrência? Ela deixa de aparecer no mapa e no Dashboard, e pode ser restaurada depois."`, `textoConfirmar="Ocultar"`, `textoOcupado="Ocultando..."`, **não** perigosa, `ocupado={enviando}`). "Restaurar" continua direto (é reversão segura).
  - Sucesso: `toast.sucesso("Ocorrência ocultada.")` / `toast.sucesso("Ocorrência restaurada.")` — **ler o arquivo**: se já houver textos de sucesso, usar os existentes. Falha: `toast.erro(mensagemDeErro(e, "Não foi possível alterar a visibilidade. Tente novamente."))`; remover o `<p role="alert">` de ação (linha ~83). O `role="alert"` de falha de carregamento (linha ~147) **fica**.
  - Carregamento inicial → `Skeleton item ×3`; "Carregar mais" com `carregando`.
  - Testes: ocultar pede confirmação no diálogo; restaurar é direto; erros na região "Avisos".

- [ ] **Step 2: `ListaModeracaoTrechos`**
  - "Inativar" → `ModalConfirmacao` (`titulo="Inativar trecho"`, `mensagem="Inativar este trecho? Ele deixa de poder ser avaliado e pode ser reativado depois."`, `textoConfirmar="Inativar"`, `textoOcupado="Inativando..."`, não perigosa). "Reativar" continua direto.
  - "Renomear" (formulário inline com "Salvar nome"/"Cancelar") → `Modal` `titulo="Renomear trecho"` com o mesmo campo; `acoes`: "Cancelar" e "Salvar nome" (`carregando={enviando}`); `bloqueado={enviando}`. Remover `refRenomear` e o efeito de foco que só servia ao formulário inline. Validação do nome continua inline no modal.
  - Sucesso de inativar/reativar/renomear: `toast.sucesso` com o texto existente no arquivo (se não houver, "Trecho inativado.", "Trecho reativado.", "Nome do trecho atualizado."). Falha: `toast.erro(mensagemDeErro(e, "Não foi possível alterar o trecho. Tente novamente."))`.
  - Carregamento inicial → `Skeleton item ×3`; "Carregar mais" com `carregando`.
  - Testes: no formato do Step 1; `Moderacao.test.jsx` envolvido com `ToastProvider` se precisar.

- [ ] **Step 3: Gates** — `npm test`, `npm run lint`, `npm run build`.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/moderacao frontend/src/pages/Moderacao.test.jsx
git commit -m "Confirma ocultar e inativar em modais, renomeia trecho em modal e avisa por toast na moderacao

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Dashboard — skeletons

**Files:**
- Modify: `frontend/src/pages/Dashboard.jsx`, `frontend/src/components/dashboard/TrechosCriticos.jsx`, `GraficoHistorico.jsx`, `OcorrenciasDoDashboard.jsx`
- Test: `frontend/src/pages/Dashboard.test.jsx` e os `.test.jsx` desses componentes

- [ ] **Step 1: Trocar os textos de carregamento**
  - `Dashboard.jsx`: `{carregando && !indicadores && <p ...>Carregando indicadores...</p>}` →
    ```jsx
    {carregando && !indicadores && (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton variante="cartao" quantidade={4} className="contents" />
      </div>
    )}
    ```
    Se o teste atual procura "Carregando indicadores...", trocar a busca por `screen.getByRole("status")` com texto "Carregando..." e registrar no relatório.
  - `TrechosCriticos`, `GraficoHistorico`, `OcorrenciasDoDashboard`: `<p ...>Carregando...</p>` → `<Skeleton variante="item" quantidade={3} className="mt-3" />` (no `GraficoHistorico`, `<Skeleton variante="cartao" className="mt-3" />`). As condições de exibição continuam as mesmas (só no primeiro carregamento). "Carregar mais" (se existir) com `carregando`.
  - Os testes que procuram `"Carregando..."` continuam passando (texto `sr-only`).

- [ ] **Step 2: Gates** — `npm test`, `npm run lint`, `npm run build`.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/Dashboard.jsx frontend/src/pages/Dashboard.test.jsx frontend/src/components/dashboard
git commit -m "Usa skeletons no primeiro carregamento do Dashboard

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Documentação no Vault (`c:\CLAUDE\PÉ-RÍMETRO`)

Seguir o `CLAUDE.md` do Vault (frontmatter, wikilinks, REGRA 06/07/09/10).

- [ ] **Step 1:** Criar `12 - Decisões/ADR-021 - Feedback, Modais e Transições.md` a partir de `Templates/Template - ADR.md`: contexto (os três incômodos e o pedido de notificações), decisão (abordagem A; regra toast × inline; `<dialog>` nativo; transição sutil; Layout único; pré-permissão de localização), alternativas B e C, consequências (decisões 1–5 deste plano; sem dependências novas). **`status: proposta`** até a verificação manual do Tech Lead no navegador; adicioná-la ao `Índice de Decisões`.
- [ ] **Step 2:** Atualizar `03 - UX-UI/Componentes.md` (Modal, ModalConfirmacao, Toast, Skeleton, Button perigo/carregando), `03 - UX-UI/Princípios de UX.md` (regra toast × inline), `03 - UX-UI/Acessibilidade.md` (foco do `<dialog>`, papéis dos toasts, foco no título ao trocar de página, `prefers-reduced-motion`), `00 - Sistema/Status do Projeto.md`, `10 - Tarefas/Backlog.md` (marcar como resolvidos — sem apagar, REGRA 10 — os itens de foco em diálogos que o `Modal` substituiu, **somente** os que a implementação de fato removeu, citando o commit) e `Diario/2026-12-09.md` (ou o diário do dia da implementação).
- [ ] **Step 3:** Conferir que todo wikilink novo resolve; commit no repositório do Vault só com os arquivos tocados (não incluir `.obsidian/workspace.json`), mensagem em português terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

---

## Verificação manual (Tech Lead, depois da Task 9)

`npm run dev` e, com cache desabilitado no DevTools:
1. Navegar Mapa → Avaliação → Ocorrência → Dashboard → Perfil → Moderação → Mapa: transição suave, navbar fixa, rolagem no topo, foco no título.
2. Cada modal: abrir pelo botão; fechar por Cancelar, `Esc` e clique no fundo; `Tab` não sai do modal; foco volta ao botão.
3. Durante "Excluindo..."/"Salvando...", o modal não fecha.
4. Toasts: sucesso some em ~4s; erro fica; passar o mouse pausa; 4 avisos seguidos mostram só 3; no celular aparecem no topo.
5. "Minha localização" na primeira vez abre a explicação; "Agora não" não pede; "Permitir" pede uma vez e não volta a explicar.
6. Skeletons no primeiro carregamento (Dashboard, Perfil, Moderação, Mapa).
7. Ligar "Reduzir movimento" no sistema: sem deslizes/escala; tudo continua funcionando.
8. Leitor de tela (Narrador do Windows): toasts anunciados; título do modal lido ao abrir.

## Self-Review

- **Cobertura da spec:** §3.1 (Task 5), §3.2–3.3 (Task 4), §3.4 (Task 2), §3.5 (Task 3), §3.6 (Task 1), §4 (Tasks 3, 6, 7, 8), §5 (Tasks 6, 7, 8), §5.1 (Task 7), §6 (Tasks 6–9), §7 (testes em cada tarefa + verificação manual), §9 (Task 10). Desvios registrados em "Decisões deste plano".
- **Tipos/nomes:** `useToast().sucesso/erro/info/fechar`, `renderComToast(ui, { rota })`, `Modal({ aberto, titulo, onFechar, children, acoes, bloqueado, focoInicialRef })`, `ModalConfirmacao({ …, textoOcupado, perigosa, ocupado, onConfirmar, onCancelar, children })`, `Skeleton({ variante, quantidade, className })`, `Button({ variante, carregando })`, `useExplicacaoLocalizacao(aoPermitir) → { pedir, aberto, permitir, recusar }` — iguais em todas as tarefas.
- **Pontos que dependem de ler o arquivo na execução** (marcados no texto): textos de sucesso já existentes em `MinhasOcorrencias`/`ListaModeracao*`/`Ocorrencia.jsx`, o `role="status"` da linha ~91 do `FormularioAvaliacao`, o bloco de carregamento do `Mapa.jsx` e os campos usados por `RotaProtegida` — cada um com a regra de decisão explícita.
