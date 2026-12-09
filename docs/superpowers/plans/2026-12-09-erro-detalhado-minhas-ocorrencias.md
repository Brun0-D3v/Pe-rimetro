# Erro detalhado em "Minhas ocorrências" — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quando a lista de "Minhas ocorrências" falha ao carregar, mostrar o **motivo** provável da falha e uma **solução** sugerida, em vez da frase única "Não foi possível carregar suas ocorrências."

**Architecture:** Uma função pura `descreverFalhaDeCarga(erro)` (em `utils/`) traduz o erro do axios em `{ titulo, motivo, solucao, acao }`. O hook `useMinhasOcorrencias` passa a guardar o objeto de erro (hoje guarda `true`). Um componente de apresentação `FalhaDeCarregamento` renderiza título + motivo + solução + botão (Tentar de novo, ou Entrar quando a sessão expirou). `MinhasOcorrencias` troca o bloco de erro antigo por esse componente.

**Tech Stack:** React 19, React Router 7, axios, Tailwind 4, Vitest 5 + Testing Library + jsdom 29.

**Spec:** Não há documento de spec; o requisito é o pedido do usuário: *"dentro da área de ocorrências ele mostra apenas uma mensagem, 'não foi possível carregar suas ocorrências'; quero algo indicando o motivo de não conseguir e dando uma solução também"*. Código atual: `frontend/src/components/perfil/MinhasOcorrencias.jsx:267-274` e `frontend/src/hooks/useMinhasOcorrencias.js`.

## Global Constraints

- Nenhuma dependência nova no `package.json`.
- Português brasileiro em textos, comentários e mensagens de commit; commits terminam com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- O bloco de erro continua com `role="alert"` e o botão com o nome exato **"Tentar de novo"** (padrão das outras telas e dos testes existentes).
- Cores só por tokens do projeto (`indice-ruim`, `texto`, `texto-mute`, `base-4`); componentes reutilizados de `components/ui/` (`Button`).
- Não alterar `api.js` nem `usuarioService.js`: a classificação usa só `erro.response?.status` e `erro.code`, que o axios já fornece.
- Escopo: apenas "Minhas ocorrências". Outras telas com "Tentar de novo" (Dashboard, Minhas avaliações, moderação) ficam fora; a função da Task 1 é genérica para elas reaproveitarem depois (YAGNI: não migrar agora).
- Rodar testes e lint a partir de `frontend/`: `npm test`, `npm run lint`.

## Mapa de causas (fonte da verdade dos textos)

| Situação do erro | Como detectar | Título | Motivo | Solução | Ação |
|---|---|---|---|---|---|
| Sem conexão / servidor fora do ar | sem `response` e `code` ∈ `ERR_NETWORK`, `ECONNABORTED`, `ETIMEDOUT` | Sem conexão com o servidor | Não conseguimos falar com o servidor. Sua internet pode ter caído ou o servidor pode estar fora do ar. | Confira sua conexão e tente de novo. Se continuar, aguarde alguns minutos. | tentar |
| Sessão expirada | status 401 | Sua sessão expirou | Por segurança, sua sessão terminou e o servidor não reconhece mais o seu acesso. | Entre novamente para ver suas ocorrências. | entrar |
| Sem permissão | status 403 | Acesso negado | Sua conta não tem permissão para ver essas ocorrências. | Saia e entre de novo com a conta correta. Se continuar, avise a equipe. | tentar |
| Muitas requisições | status 429 | Muitas tentativas seguidas | Foram feitos pedidos demais em pouco tempo e o servidor pediu uma pausa. | Aguarde cerca de um minuto e tente de novo. | tentar |
| Erro do servidor | status ≥ 500 | O servidor teve um problema | O erro foi do nosso lado, não da sua conexão. | Aguarde alguns instantes e tente de novo. Se continuar, avise a equipe. | tentar |
| Qualquer outro | demais casos (inclui outros 4xx e erro sem `response` e sem código de rede) | Não foi possível carregar suas ocorrências | O pedido falhou por um motivo inesperado (código: `<status>` ou "sem resposta"). | Recarregue a página e tente de novo. Se continuar, avise a equipe. | tentar |

## File Structure

- Create: `frontend/src/utils/falhaDeCarga.js` — função pura que classifica o erro (sem React).
- Create: `frontend/src/utils/falhaDeCarga.test.js` — teste unitário da classificação.
- Create: `frontend/src/components/perfil/FalhaDeCarregamento.jsx` — apresentação do bloco de erro.
- Modify: `frontend/src/hooks/useMinhasOcorrencias.js` — guardar o objeto de erro.
- Modify: `frontend/src/hooks/useMinhasOcorrencias.test.js` — teste de que `erro` expõe a falha.
- Modify: `frontend/src/components/perfil/MinhasOcorrencias.jsx` — usar o novo componente.
- Modify: `frontend/src/components/perfil/MinhasOcorrencias.test.jsx` — testes de tela por tipo de falha.

---

### Task 1: Classificar a falha (função pura)

**Files:**
- Create: `frontend/src/utils/falhaDeCarga.js`
- Test: `frontend/src/utils/falhaDeCarga.test.js`

**Interfaces:**
- Produces: `export function descreverFalhaDeCarga(erro: unknown): { titulo: string, motivo: string, solucao: string, acao: "tentar" | "entrar" }`. Nunca lança, aceita `undefined`/`null`/qualquer valor. As Tasks 3 e 4 dependem desses nomes de campo.

- [ ] **Step 1: Escrever o teste que falha**

Criar `frontend/src/utils/falhaDeCarga.test.js`:

```js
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
```

- [ ] **Step 2: Rodar e ver falhar**

Run (em `frontend/`): `npx vitest run src/utils/falhaDeCarga.test.js`
Expected: FAIL — não resolve o import `./falhaDeCarga`.

- [ ] **Step 3: Implementação mínima**

Criar `frontend/src/utils/falhaDeCarga.js`:

```js
const CODIGOS_DE_REDE = ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"];

const SEM_CONEXAO = {
  titulo: "Sem conexão com o servidor",
  motivo: "Não conseguimos falar com o servidor. Sua internet pode ter caído ou o servidor pode estar fora do ar.",
  solucao: "Confira sua conexão e tente de novo. Se continuar, aguarde alguns minutos.",
  acao: "tentar",
};

const SESSAO_EXPIRADA = {
  titulo: "Sua sessão expirou",
  motivo: "Por segurança, sua sessão terminou e o servidor não reconhece mais o seu acesso.",
  solucao: "Entre novamente para ver suas ocorrências.",
  acao: "entrar",
};

const ACESSO_NEGADO = {
  titulo: "Acesso negado",
  motivo: "Sua conta não tem permissão para ver essas ocorrências.",
  solucao: "Saia e entre de novo com a conta correta. Se continuar, avise a equipe.",
  acao: "tentar",
};

const MUITAS_TENTATIVAS = {
  titulo: "Muitas tentativas seguidas",
  motivo: "Foram feitos pedidos demais em pouco tempo e o servidor pediu uma pausa.",
  solucao: "Aguarde cerca de um minuto e tente de novo.",
  acao: "tentar",
};

const ERRO_DO_SERVIDOR = {
  titulo: "O servidor teve um problema",
  motivo: "O erro foi do nosso lado, não da sua conexão.",
  solucao: "Aguarde alguns instantes e tente de novo. Se continuar, avise a equipe.",
  acao: "tentar",
};

function inesperado(codigo) {
  return {
    titulo: "Não foi possível carregar suas ocorrências",
    motivo: `O pedido falhou por um motivo inesperado (código: ${codigo}).`,
    solucao: "Recarregue a página e tente de novo. Se continuar, avise a equipe.",
    acao: "tentar",
  };
}

// Traduz o erro do axios em motivo + solução para quem usa o app. Nunca lança.
export function descreverFalhaDeCarga(erro) {
  const status = erro?.response?.status;
  if (status === 401) return SESSAO_EXPIRADA;
  if (status === 403) return ACESSO_NEGADO;
  if (status === 429) return MUITAS_TENTATIVAS;
  if (status >= 500) return ERRO_DO_SERVIDOR;
  if (status === undefined && CODIGOS_DE_REDE.includes(erro?.code)) return SEM_CONEXAO;
  return inesperado(status ?? "sem resposta");
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/utils/falhaDeCarga.test.js`
Expected: PASS (todos os casos).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/utils/falhaDeCarga.js frontend/src/utils/falhaDeCarga.test.js
git commit -m "Classifica a falha de carregamento em motivo e solução

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Hook guarda o objeto de erro

**Files:**
- Modify: `frontend/src/hooks/useMinhasOcorrencias.js:32` e `:60`
- Test: `frontend/src/hooks/useMinhasOcorrencias.test.js`

**Interfaces:**
- Consumes: nada novo.
- Produces: `useMinhasOcorrencias().erro` passa de `boolean` para `false | <objeto do erro rejeitado>` (continua *truthy* quando há falha e `false` quando não há). Valor rejeitado `undefined`/`null` vira `new Error("falha desconhecida")` para continuar *truthy*. A Task 4 passa `erro` para `descreverFalhaDeCarga`.

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar dentro do `describe` em `frontend/src/hooks/useMinhasOcorrencias.test.js` (antes do `});` final):

```js
  it("expõe o erro rejeitado da primeira página para classificar a falha", async () => {
    const falha = { response: { status: 503 } };
    buscarMinhasOcorrencias.mockRejectedValueOnce(falha);

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.erro).toBe(falha));
    expect(result.current.carregando).toBe(false);
  });

  it("expõe o erro de carregar mais e limpa ao tentar de novo com sucesso", async () => {
    const falha = { code: "ERR_NETWORK" };
    buscarMinhasOcorrencias
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockRejectedValueOnce(falha)
      .mockResolvedValueOnce(pagina(["b"], 2));

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    await act(async () => result.current.carregarMais());
    expect(result.current.erro).toBe(falha);

    await act(async () => result.current.tentarNovamente());
    expect(result.current.erro).toBe(false);
    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("rejeição sem valor continua sendo um erro truthy", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce(undefined);

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.erro).toBeTruthy());
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/hooks/useMinhasOcorrencias.test.js`
Expected: FAIL nos 2 primeiros novos testes (`erro` é `true`, não o objeto). O terceiro já passa.

- [ ] **Step 3: Implementação mínima**

Em `frontend/src/hooks/useMinhasOcorrencias.js`, adicionar acima de `export function useMinhasOcorrencias()`:

```js
// Guarda o erro rejeitado (para a tela explicar o motivo); valor vazio ainda conta como falha.
function comoErro(falha) {
  return falha ?? new Error("falha desconhecida");
}
```

Trocar as duas linhas de `.catch` (a da primeira página, linha 32, e a de `carregarMais`, linha 60), ambas iguais:

```js
      .catch(() => minha === geracao.current && setErro(true))
```

por:

```js
      .catch((falha) => minha === geracao.current && setErro(comoErro(falha)))
```

(São duas ocorrências idênticas; use `replace_all` ou edite cada uma com contexto, pois `old_string` precisa ser único.)

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/hooks/useMinhasOcorrencias.test.js`
Expected: PASS (os 2 testes antigos e os 3 novos).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useMinhasOcorrencias.js frontend/src/hooks/useMinhasOcorrencias.test.js
git commit -m "Guarda o erro rejeitado em useMinhasOcorrencias

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Componente `FalhaDeCarregamento`

**Files:**
- Create: `frontend/src/components/perfil/FalhaDeCarregamento.jsx`

**Interfaces:**
- Consumes: `descreverFalhaDeCarga(erro)` da Task 1 (`{ titulo, motivo, solucao, acao }`); `Button` de `../ui/Button` (props usadas: `variante="secundario"`, `onClick`); `Link` de `react-router-dom`.
- Produces: `export default function FalhaDeCarregamento({ erro, aoTentarNovamente })`. Renderiza `<div role="alert">` com título, motivo, "O que fazer: …" e: se `acao === "entrar"` um `<Link to="/entrar">Entrar novamente</Link>`; senão um `<Button>Tentar de novo</Button>` que chama `aoTentarNovamente`. Sem teste próprio: é coberto pelos testes de tela da Task 4 (puro repasse de props, sem lógica).

- [ ] **Step 1: Criar o componente**

Criar `frontend/src/components/perfil/FalhaDeCarregamento.jsx`:

```jsx
import { Link } from "react-router-dom";
import { descreverFalhaDeCarga } from "../../utils/falhaDeCarga";
import Button from "../ui/Button";

// Explica por que a lista não carregou e o que a pessoa pode fazer a respeito.
export default function FalhaDeCarregamento({ erro, aoTentarNovamente }) {
  const { titulo, motivo, solucao, acao } = descreverFalhaDeCarga(erro);

  return (
    <div role="alert" className="mt-4 flex flex-col gap-2 rounded-xl border border-base-4 p-4 text-sm">
      <p className="font-medium text-indice-ruim">{titulo}</p>
      <p className="text-texto">{motivo}</p>
      <p className="text-texto-mute">
        <span className="font-medium text-texto">O que fazer:</span> {solucao}
      </p>
      <div className="mt-1">
        {acao === "entrar" ? (
          <Link to="/entrar" className="font-medium text-primary-light hover:underline">
            Entrar novamente
          </Link>
        ) : (
          <Button variante="secundario" onClick={aoTentarNovamente}>
            Tentar de novo
          </Button>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Conferir que compila**

Run: `npm run lint`
Expected: sem erros novos (o arquivo ainda não é importado por ninguém; isso é esperado até a Task 4).

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/perfil/FalhaDeCarregamento.jsx
git commit -m "Cria FalhaDeCarregamento com motivo, solução e ação

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Usar o componente em "Minhas ocorrências"

**Files:**
- Modify: `frontend/src/components/perfil/MinhasOcorrencias.jsx:8-14` (imports) e `:267-274` (bloco de erro)
- Test: `frontend/src/components/perfil/MinhasOcorrencias.test.jsx`

**Interfaces:**
- Consumes: `useMinhasOcorrencias().erro` (Task 2, objeto de erro ou `false`) e `tentarNovamente`; `FalhaDeCarregamento({ erro, aoTentarNovamente })` (Task 3).
- Produces: tela final. Nada depende dela.

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar dentro do `describe("MinhasOcorrencias", ...)` em `frontend/src/components/perfil/MinhasOcorrencias.test.jsx`, antes do `});` final (o `renderComToast` já fornece o Router, então `Link` funciona; `Rota`/texto de `/entrar` não precisa existir, basta o `href`):

```jsx
  it("sem conexão explica o motivo e sugere a solução, com Tentar de novo", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ code: "ERR_NETWORK" });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Sem conexão com o servidor");
    expect(alerta.textContent).toContain("internet pode ter caído");
    expect(alerta.textContent).toContain("O que fazer:");
    expect(alerta.textContent).toContain("Confira sua conexão");

    buscarMinhasOcorrencias.mockResolvedValueOnce(respostaCom([visivel]));
    fireEvent.click(within(alerta).getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Rua da Aurora")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("erro 500 diz que o problema é do servidor", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ response: { status: 500 } });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("O servidor teve um problema");
    expect(alerta.textContent).toContain("nosso lado");
    expect(within(alerta).getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });

  it("sessão expirada oferece Entrar novamente em vez de Tentar de novo", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ response: { status: 401 } });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Sua sessão expirou");
    const link = within(alerta).getByRole("link", { name: "Entrar novamente" });
    expect(link.getAttribute("href")).toBe("/entrar");
    expect(within(alerta).queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("erro desconhecido mostra o texto genérico com o código recebido", async () => {
    buscarMinhasOcorrencias.mockRejectedValueOnce({ response: { status: 418 } });
    montar();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Não foi possível carregar suas ocorrências");
    expect(alerta.textContent).toContain("418");
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/perfil/MinhasOcorrencias.test.jsx`
Expected: FAIL nos 4 novos (o alerta atual só tem a frase única, sem "O que fazer:" etc.); os testes antigos continuam passando.

- [ ] **Step 3: Implementação**

Em `frontend/src/components/perfil/MinhasOcorrencias.jsx`, adicionar o import junto aos outros de `../ui/…` / locais (ordem alfabética do arquivo; colocar logo antes de `import Badge`):

```jsx
import FalhaDeCarregamento from "./FalhaDeCarregamento";
```

Substituir o bloco (linhas 267-274):

```jsx
      {erro && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar suas ocorrências.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}
```

por:

```jsx
      {erro && <FalhaDeCarregamento erro={erro} aoTentarNovamente={tentarNovamente} />}
```

`Button` continua importado e usado em outros pontos do arquivo; não remover o import.

- [ ] **Step 4: Rodar a suíte inteira, lint e build**

Run (em `frontend/`):
```
npm test
npm run lint
npm run build
```
Expected: todos os testes PASS (incluindo `MinhasOcorrencias.test.jsx` e `useMinhasOcorrencias.test.js`), lint sem erros novos, build conclui.

- [ ] **Step 5: Verificação manual no navegador**

1. `npm run dev` em `frontend/` e, com o backend ligado, abrir o Perfil → "Minhas ocorrências": a lista carrega normalmente (sem regressão).
2. Desligar o backend e recarregar o Perfil: deve aparecer **"Sem conexão com o servidor"**, o motivo, "O que fazer: …" e o botão **Tentar de novo**. Religar o backend e clicar no botão: a lista aparece.
3. Opcional: no DevTools → Network, "Offline" gera o mesmo caso; bloquear a URL `/usuarios/me/ocorrencias` com resposta 500 gera "O servidor teve um problema".

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/perfil/MinhasOcorrencias.jsx frontend/src/components/perfil/MinhasOcorrencias.test.jsx
git commit -m "Explica o motivo e a solução quando Minhas ocorrências não carrega

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Self-Review

- **Cobertura do pedido:** "indicar o motivo" → campos `titulo`/`motivo` (Tasks 1, 3); "dar uma solução" → `solucao` + ação (botão Tentar de novo ou Entrar novamente) (Tasks 1, 3, 4). Os casos reais do app estão no Mapa de causas: rede/servidor desligado, sessão expirada (o interceptor de `api.js` já limpa a sessão em 401), permissão, rate limit (existe no projeto, Sprint 05), erro 5xx e fallback.
- **Placeholders:** nenhum; todo passo tem código ou comando completo.
- **Consistência de tipos:** `descreverFalhaDeCarga` → `{ titulo, motivo, solucao, acao }` usado igual nas Tasks 1 e 3; `acao` ∈ `"tentar" | "entrar"`; `FalhaDeCarregamento({ erro, aoTentarNovamente })` igual nas Tasks 3 e 4; `erro` do hook é `false | objeto` nas Tasks 2 e 4.
- **Risco conhecido:** em 401 o interceptor dispara `EVENTO_SESSAO_EXPIRADA`, e a rota protegida pode redirecionar antes de o aviso ser visto; o texto "Sua sessão expirou" cobre o caso em que a tela permanece.
- **Documentação (Vault):** `CLAUDE.md` pede registrar o progresso no Diário do Vault (`Diario/YYYY-MM-DD.md`) e checar o Status do Projeto ao fim da sessão. Isso é feito no repositório do Vault, fora deste plano de código.
