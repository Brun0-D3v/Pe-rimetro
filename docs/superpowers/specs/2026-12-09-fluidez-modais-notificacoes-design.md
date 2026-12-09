# Fluidez, modais e notificações — Design

**Data:** 2026-12-09
**Status:** aprovado em conversa com o Tech Lead (Partes 1 a 4), aguardando revisão desta spec escrita.
**Escopo:** frontend (`frontend/src`), React 19 + Vite + Tailwind 4 + `framer-motion` 13 (já instalado).
**Ramo:** novo ramo a partir de `main`, **depois** do merge local de `maplibre-openfreemap` (decisão do Tech Lead).

## 1. Problema

O Tech Lead apontou três incômodos no app:

1. **Troca de página seca:** ao navegar (Mapa → Perfil → Dashboard) a página some e aparece, sem transição.
2. **Confirmações inline:** excluir avaliação/ocorrência/conta abre um bloco dentro da lista ou do painel e empurra o conteúdo.
3. **Carregamentos:** textos soltos ("Carregando...", "Atualizando...") em vez de estados com a forma do conteúdo.

E pediu **notificações no estilo do site**: (a) os avisos de sucesso/erro, hoje ~33 mensagens `role="status"`/`role="alert"` inline, e (b) janelas nativas do navegador. O código não usa `alert()`/`confirm()`/`prompt()`; a única janela nativa é o **pedido de permissão de localização**, que o navegador não deixa estilizar.

## 2. Abordagem escolhida (A)

Componentes próprios com `framer-motion` (transição de página e toasts) e o elemento nativo `<dialog>` (modais). Nenhuma dependência nova. Alternativas descartadas: (B) `sonner` + Radix Dialog — duas dependências e estilo a sobrescrever; (C) View Transitions API + `<dialog>` — suporte desigual entre navegadores e menos controle.

**Intensidade de movimento: sutil.** Fade + deslize de 8px; entradas ~250ms, saídas ~150ms; curva `--ease-reveal` (`cubic-bezier(0.16, 1, 0.3, 1)`) e durações dos tokens existentes (`--transition-duration-fast` 150ms, `--transition-duration-base` 300ms). Tudo respeita `prefers-reduced-motion` (já tratado em `styles/index.css`; no JS, `useReducedMotion` do `framer-motion`).

## 3. Peças novas

Todas em `frontend/src/components/ui/`, exceto o contexto.

### 3.1 `TransicaoPagina`
- Envolve o `<Outlet />` do `Layout` com `AnimatePresence mode="wait"`, chaveado pelo `pathname`.
- Entrada: `opacity 0→1`, `y 8→0`, ~250ms, `ease-reveal`. Saída: `opacity 1→0`, ~150ms.
- A cada troca: rolagem volta ao topo e o foco vai para o primeiro `h1` da nova página (com `tabIndex={-1}`), para leitores de tela.
- Usa o padrão de "outlet congelado" (`useOutlet()` guardado por chave) para a página que sai continuar renderizada durante a saída.
- A landing (`/`) fica fora (tem animações próprias).

**Pré-requisito — um único Layout:** hoje `App.jsx` tem **duas** rotas com `<Layout />` (uma para `/app` + filhas; outra para entrar/cadastrar/perfil/dashboard/moderação). Navegar entre elas desmonta e remonta o Layout inteiro (navbar inclusive), o que impede a animação de saída. As duas passam a ser filhas de **um** `<Route element={<Layout />}>`, com **as mesmas URLs e a mesma proteção** (`RotaProtegida`, `RotaProtegida apenasAdmin`).

### 3.2 `Modal`
- Baseado em `<dialog>` aberto com `showModal()` (top layer, fundo inerte, foco preso e `Esc` nativos).
- Props: `aberto`, `titulo`, `onFechar`, `children`, `acoes` (rodapé), `bloqueado` (impede fechar por `Esc`/fundo enquanto uma ação está em andamento), `focoInicialRef` (opcional).
- Visual: superfície `bg-base-3`, borda `border-base-4`, `rounded-2xl`, sombra; fundo (`::backdrop`) escurecido com desfoque leve. Entrada: fade + escala `0.97→1` (~200ms). Saída: fade (~150ms).
- Fecha com `Esc` e clique no fundo (exceto `bloqueado`). Ao fechar, devolve o foco ao elemento que estava focado ao abrir.
- Título ligado por `aria-labelledby`.

### 3.3 `ModalConfirmacao`
- Composição de `Modal`. Props: `aberto`, `titulo`, `mensagem`, `textoConfirmar`, `textoOcupado` (ex.: "Excluindo..."), `perigosa`, `ocupado`, `onConfirmar`, `onCancelar`, `children` (para conteúdo extra, ex.: campo de senha).
- `perigosa`: botão de confirmar na nova variante `perigo` do `Button`; foco inicial em **Cancelar**.
- `ocupado`: confirmar desabilitado mostrando `textoOcupado` e spinner; `Modal` `bloqueado`.

### 3.4 `Skeleton`
- Bloco `bg-base-4` com `animate-pulse` (desligado por `prefers-reduced-motion` via CSS existente), `rounded`.
- Variantes: `linha` (texto), `cartao`, `item` (item de lista). Prop `quantidade` para repetir. `aria-hidden="true"`; o contêiner que o usa anuncia `aria-busy="true"`.

### 3.5 `ToastProvider` + `useToast()`
- Arquivo `context/ToastContext.jsx`; `ToastProvider` entra em `main.jsx` junto dos providers existentes; os toasts são renderizados em **portal** fora do `<main>` (não sofrem a transição de página).
- API: `toast.sucesso(texto)`, `toast.erro(texto)`, `toast.info(texto)`; cada chamada devolve um id; `toast.fechar(id)`.
- Fila: **no máximo 3 visíveis**; o mais antigo sai quando entra o 4º.
- Posição: canto inferior direito no desktop; no celular, topo, largura total com margem.
- Visual: superfície `bg-base-3`, borda à esquerda na cor do tipo — sucesso `--color-indice-bom`, erro `--color-indice-ruim`, info `--color-accent-tech` — ícone do `lucide-react` (`CheckCircle2`, `AlertCircle`, `Info`), botão fechar (`X`, `aria-label="Fechar aviso"`).
- Tempo: sucesso/info somem em **4s**; **erro fica até fechar**; o temporizador pausa com o mouse por cima ou com foco dentro do toast.
- Acessibilidade: região `role="region" aria-label="Avisos"`; sucesso/info com `role="status"` (`aria-live="polite"`), erro com `role="alert"`.
- Animação: entrada deslizando 8px + fade; saída fade; reordenação com `layout` do `framer-motion`.

### 3.6 Ajuste no `Button`
- Nova variante `perigo` (fundo `--color-indice-ruim`, texto escuro legível).
- Nova prop `carregando`: desabilita o botão e mostra um spinner pequeno (`Loader2` do lucide, `animate-spin`) antes do texto, mantendo a largura estável. `aria-busy` quando carregando.

## 4. Regra: o que vira toast e o que continua inline

**Toast = resultado de uma ação que o usuário disparou. Inline = o que precisa ficar junto do lugar que o causou.**

Viram toast (mesmos textos de hoje):
- Sucessos: avaliação registrada/atualizada/excluída; ocorrência registrada e foto enviada; trecho criado; senha alterada; dados salvos; foto de perfil atualizada/removida; moderação — ocultar/restaurar ocorrência, inativar/reativar/renomear trecho.
- Falhas de ação sem campo específico (recusa do servidor, rede, `429`), com a mensagem do backend quando houver.
- Avisos de sessão ("Sua sessão expirou", "Sua conta foi excluída") — toast `info` ao chegar à tela de entrada, no lugar do aviso inline do `Login` (o `aviso` continua vindo do `AuthContext`).

Continuam inline:
- Erros de validação de campo.
- Erro de credenciais no login (acima do botão Entrar).
- Falha ao carregar uma seção, com "Tentar de novo".
- Estado da localização no mapa (`AvisoLocalizacao`) e o convite para entrar (`ConviteLogin`).

## 5. Onde os modais entram

| Onde | Ação | Peça |
|---|---|---|
| Mapa — `FormularioAvaliacao` | Excluir minha avaliação | `ModalConfirmacao` perigosa |
| Perfil — `MinhasAvaliacoes` | Excluir avaliação | `ModalConfirmacao` perigosa |
| Perfil — `MinhasOcorrencias` | Excluir ocorrência | `ModalConfirmacao` perigosa |
| Perfil — `MinhasOcorrencias` | Editar ocorrência | `Modal` com o formulário atual |
| Perfil — `ExcluirConta` | Excluir minha conta definitivamente (campo de senha dentro do modal) | `ModalConfirmacao` perigosa com `children` |
| Moderação — `ListaModeracaoTrechos` | Inativar trecho (hoje clique direto) | `ModalConfirmacao` |
| Moderação — `ListaModeracaoTrechos` | Renomear trecho | `Modal` com o formulário atual |
| Moderação — `ListaModeracao` | Ocultar ocorrência (hoje clique direto) | `ModalConfirmacao` |

Sucesso fecha o modal e dispara toast; falha mantém o modal aberto e dispara toast de erro. Enquanto ocupado, o modal não fecha.

**Ficam como estão:** o painel "Novo trecho" e o formulário de avaliação no mapa (a pessoa precisa ver o mapa).

A lógica de foco escrita à mão nas confirmações inline (refs, `useEffect` de foco, `onKeyDown` de `Escape`) **é removida** onde o `Modal` passa a cuidar disso.

### 5.1 Pré-permissão de localização
- Na **primeira** vez que a pessoa aciona "Minha localização", abre um `Modal`:
  - Título: "Usar sua localização?"
  - Texto: "Mostramos seu ponto no mapa para facilitar avaliar os trechos perto de você. A localização fica só no seu navegador e não é enviada ao servidor." (fato: ADR-012, geolocalização só no navegador).
  - Ações: **Permitir** (chama o fluxo atual de `useLocalizacao`, e então o navegador pergunta) e **Agora não** (fecha sem pedir).
- A escolha **Permitir** é lembrada em `localStorage` (chave `perimetro.localizacaoExplicada`); o modal não volta.
- Se `navigator.permissions` existir e o estado de `geolocation` já for `granted`, o modal não aparece.
- Hoje a localização só começa pelo botão (`aoLocalizar` em `pages/Mapa.jsx` chama `ativar` de `useLocalizacao`; não há início automático). O modal intercepta esse clique: com a explicação já aceita ou permissão `granted`, `aoLocalizar` segue direto como hoje.

## 6. Carregamentos

| Onde | Hoje | Passa a ser |
|---|---|---|
| Dashboard — indicadores | "Carregando indicadores..." | `Skeleton cartao` ×4 |
| Dashboard — trechos críticos, histórico, ocorrências | "Carregando..." | `Skeleton item`/`linha` |
| Perfil — Minhas avaliações, Minhas ocorrências | textos de carregamento | `Skeleton item` ×3 |
| Moderação — duas listas | "Carregando..." | `Skeleton item` ×3 |
| Mapa — "Carregando trechos..." | texto | véu translúcido sobre o mapa com spinner discreto |
| Botões em ação ("Salvando...", "Excluindo...", "Enviando...") e "Carregar mais" | texto | mesmo texto + `Button carregando` |

O skeleton só aparece no **primeiro** carregamento (quando ainda não há dados); recargas com dados na tela mantêm os dados (comportamento atual).

## 7. Testes

- **TDD das peças novas:** `Modal` (abre/fecha; `Esc`; clique no fundo; `bloqueado`; devolução de foco), `ModalConfirmacao` (confirmar/cancelar; `ocupado`; foco inicial em Cancelar quando perigosa), `ToastProvider` (tipos e papéis ARIA; fila de 3; some em 4s com fake timers; erro persiste; fechar; pausa no hover), `Skeleton`, `Button` (`perigo`, `carregando`), pré-permissão de localização (aparece só na primeira vez; lembrada; não aparece com permissão `granted`), `App`/rotas (mesmas URLs e proteção após unificar o Layout).
- **Testes existentes:** os que procuram mensagens inline passam a procurá-las no toast; os de confirmação, dentro do modal. **Os textos não mudam.**
- **Ambiente de teste:** criar `src/test/setup.js` (registrado em `vite.config.js` → `test.setupFiles`) com `MotionGlobalConfig.skipAnimations = true` e, **se** o jsdom 29 não implementar `HTMLDialogElement.prototype.showModal/close`, um polyfill mínimo só para testes (verificado na primeira tarefa).
- **Gates:** `npm test`, `npm run lint` (só os 3 avisos antigos), `npm run build`.
- **Verificação manual no navegador** pelo Tech Lead (animações não são testáveis no jsdom): navegar entre todas as páginas; abrir/fechar cada modal por botão, `Esc` e fundo; tab dentro do modal; toasts de sucesso/erro empilhando; leitor de tela anunciando toasts; "Reduzir movimento" do sistema ligado; skeletons no primeiro carregamento; pré-permissão de localização.

## 8. Fora do escopo

Animação de itens entrando/saindo de listas, gestos de arrastar, sons, notificações push do sistema, mudanças na landing, redesenho visual de páginas, troca de textos das mensagens.

## 9. Documentação (Vault)

Após a implementação: ADR nova para o padrão de feedback (toast × inline, modais com `<dialog>`, transição de página) com status conforme a verificação manual; atualizar `03 - UX-UI/Componentes.md`, `Princípios de UX.md`, `Acessibilidade.md` e o Backlog (fechar os itens de foco que o `Modal` resolve, se a verificação confirmar).
