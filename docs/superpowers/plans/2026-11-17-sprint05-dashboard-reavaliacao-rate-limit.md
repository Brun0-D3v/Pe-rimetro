# Sprint 05 — Dashboard, Reavaliação e Limite de Login — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o Dashboard de indicadores (com filtros, trechos críticos, ocorrências com fotos e histórico por trecho), a reavaliação (uma avaliação por usuário e trecho) e o limite de tentativas no login.

**Architecture:** O backend ganha um `DashboardController`/`DashboardService` somente de leitura, com agregações feitas por queries JPQL e pela classificação já existente (`Classificacao.de`), de modo que o frontend nunca decide faixa. A reavaliação vira um *upsert* dentro da transação que já trava o trecho, apoiado por um índice único parcial (V10). O limite de login é um componente em memória chamado pelo `AutenticacaoController`. O frontend desenha os gráficos com SVG/CSS próprios, sem biblioteca nova.

**Tech Stack:** Spring Boot 4.1.1 (Java), Spring Security (JWT), JPA/Hibernate, Flyway, Testcontainers (PostgreSQL 17, exige Docker em execução), MockMvc; React 19, react-router, axios, Tailwind, Vitest + Testing Library, oxlint.

**Spec:** Notas do Vault em `c:\CLAUDE\PÉ-RÍMETRO` (fora do repositório de código): `09 - Sprints/Sprint 05 - Dashboard.md`, `03 - UX-UI/Dashboard - UX.md`, `07 - API/Dashboard.md`, `02 - Produto/Jornada do Usuário.md` (jornada do gestor), `01 - Visão do Projeto/Público-Alvo.md`. A decisão D6 (reavaliação) está descrita em `docs/superpowers/plans/2026-11-05-sprint04-autenticacao-e-ocorrencias.md`. Onde o Vault diverge deste plano, **vale este plano** (ver "Decisões da sprint"); a divergência é corrigida no Vault na Tarefa 11.

## Decisões da sprint

| # | Decisão | Origem |
|---|---|---|
| D16 | **Quem vê o Dashboard:** qualquer usuário logado (cidadão ou administrador). Sem login: 401. Isto substitui "só administrador" da API proposta e encerra a dúvida "Gestor = Administrador" (continua sendo um papel só). | Tech Lead, 2026-11-17 |
| D17 | Entram na sprint: Dashboard, histórico de avaliações por trecho, limite de tentativas no login e reavaliação (Fase 5, D6). Exportar relatório (CSV) fica **fora**. | Tech Lead, 2026-11-17 |
| D6 | Reavaliação: uma avaliação por usuário e trecho; reenviar **substitui** a anterior e o índice é recalculado. Avaliações anônimas antigas (sem autor) não são tocadas. | Plano da Sprint 04, adotada agora |
| R1 | **Ruling:** sem biblioteca de gráficos. Barras e linha em CSS/SVG, com tabela alternativa acessível. Custo se errado: trocar por uma biblioteca depois, isolado em `components/dashboard/`. | Controlador |
| R2 | **Ruling:** limite de login em memória, sem dependência nova: 5 falhas por e-mail e 20 por IP em 15 minutos → 429 com `Retry-After`. Reinicia com o servidor e vale para uma instância só. O IP é `getRemoteAddr()` (não confia em `X-Forwarded-For`). Custo se errado: quem souber o e-mail de alguém consegue travar o login dela por 15 min; atrás de proxy o IP precisa ser configurado na publicação. | Controlador |
| R3 | **Ruling:** "filtrar por categoria" (RF11) vale para as duas coisas: **dimensão** do índice (Calçada, Iluminação...) nos trechos críticos e **categoria de ocorrência** na lista de ocorrências. Ambas combinam com o filtro de região. | Controlador |
| R4 | **Ruling:** o histórico de um trecho é a média acumulada das avaliações *atuais*, ordenadas pela data da **primeira** avaliação de cada usuário. Com a reavaliação, quem muda de nota reescreve o ponto dele; o histórico não guarda versões antigas. Custo se errado: uma tabela de versões (nova ADR). | Controlador |
| R5 | **Ruling:** a V10 apaga duplicatas antigas do mesmo usuário e trecho (fica a mais recente) e recalcula `total_avaliacoes` e `indice_atual` dos trechos. É destrutiva, aceitável porque o sistema ainda não foi publicado; deve constar na ADR-017. | Controlador |

## Global Constraints

- Todo texto, nome de teste e mensagem ao usuário em **português brasileiro**; identificadores Java/JS seguem o padrão existente (português sem acento).
- Rotas da API sob `/api/v1`. Erros devolvem `ErroResponseDto(mensagem, LocalDateTime)`; handlers novos vão em `GlobalExceptionHandler`.
- A faixa (`BOM`/`MEDIO`/`RUIM`) é decidida só no backend por `Classificacao.de(BigDecimal)`; o frontend só apresenta (cores/rótulos em `config/indiceConfig.js`).
- Regras de segurança: as regras específicas ficam **antes** de `.requestMatchers(HttpMethod.GET, ROTAS_API).permitAll()` em `SegurancaConfig`.
- DTOs novos são `record`. Controllers só delegam; regra de negócio nos services.
- Todo código novo nasce por TDD (teste falhando primeiro). Testes de backend de integração estendem `IntegracaoBase` e exigem o Docker Desktop em execução.
- Frontend: `npm run lint` sem avisos além dos 3 já existentes; `npm test` e `npm run build` verdes. Cores só pelos tokens (`text-texto`, `text-texto-mute`, `bg-base-1..4`, `border-base-4`, `text-indice-bom|medio|ruim`, `text-primary-light`) e por `config/indiceConfig.js`.
- Commits em português, sem acento, no estilo do repositório (`Adiciona ...`, `Corrige ...`), terminando com a linha `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. **Nunca** `git push` nem commitar `backend_main.log` (arquivo de log com alteração local; não faz parte da sprint).
- Comandos: backend em `backend/` com `.\mvnw.cmd test` (um teste: `.\mvnw.cmd test -Dtest=NomeDaClasse`); frontend em `frontend/` com `npx vitest run <arquivo>`, `npm run lint`, `npm run build`.

## Estrutura de fases

| Fase | Entrega | Tarefas |
|---|---|---|
| 1 | Limite de tentativas no login | 1 |
| 2 | Reavaliação (backend e frontend) | 2, 3 |
| 3 | Backend do Dashboard (indicadores, trechos críticos, histórico, ocorrências) | 4, 5, 6 |
| 4 | Frontend do Dashboard | 7, 8, 9, 10 |
| 5 | Fechamento: verificação, ADR-017, Vault | 11 |

Fora da sprint: exportação de relatório, região de atuação/foto de perfil/excluir conta (Fase 5B), recuperação de senha, HTTPS e rate limit distribuído (publicação).

## Mapa de arquivos

**Backend (`backend/src/main/java/br/com/perimetro/`)**
- Criar: `service/LimitadorDeLogin.java`, `exception/MuitasTentativasException.java`, `exception/AvaliacaoNaoEncontradaException.java`, `service/Dimensao.java`, `service/DashboardService.java`, `controller/DashboardController.java`, `dto/IndicadoresDto.java`, `dto/TrechoCriticoDto.java`, `dto/HistoricoTrechoDto.java`, `resources/db/migration/V10__unica_avaliacao_por_usuario_e_trecho.sql`
- Modificar: `controller/AutenticacaoController.java`, `exception/GlobalExceptionHandler.java`, `entity/Avaliacao.java`, `repository/AvaliacaoRepository.java`, `repository/OcorrenciaRepository.java`, `repository/TrechoRepository.java`, `service/AvaliacaoService.java`, `service/UsuarioService.java`, `service/OcorrenciaService.java`, `controller/AvaliacaoController.java`, `controller/UsuarioController.java`, `dto/AvaliacaoResponseDto.java`, `config/SegurancaConfig.java`

**Backend (testes, `backend/src/test/java/br/com/perimetro/`)**
- Criar: `service/LimitadorDeLoginTest.java`, `integracao/LoginLimiteIntegracaoTest.java`, `integracao/ReavaliacaoIntegracaoTest.java`, `integracao/MigracaoV10Test.java`, `integracao/DashboardIntegracaoTest.java`
- Modificar: `IntegracaoBase.java`, `controller/AvaliacaoControllerTest.java`, `integracao/AvaliacaoIntegracaoTest.java` (se reutilizar o mesmo token em várias avaliações)

**Frontend (`frontend/src/`)**
- Criar: `services/dashboardService.js`, `config/dashboardConfig.js`, `hooks/useDadosRemotos.js`, `hooks/useIndicadores.js`, `hooks/useTrechosCriticos.js`, `hooks/useHistoricoTrecho.js`, `hooks/useOcorrenciasDoDashboard.js`, `components/dashboard/{FiltrosDashboard,CartaoIndicador,DistribuicaoFaixas,BarrasPorItem,TrechosCriticos,GraficoHistorico,OcorrenciasDoDashboard}.jsx` (+ um `.test.jsx` para cada), `pages/Dashboard.test.jsx`, `components/mapa/FormularioAvaliacao.test.jsx`
- Modificar: `pages/Dashboard.jsx`, `App.jsx`, `services/avaliacaoService.js`, `components/mapa/FormularioAvaliacao.jsx`, `components/mapa/PainelDetalheTrecho.jsx`
- Remover: `hooks/useStatusSaude.js`, `services/healthService.js` (só usados pelo placeholder do Dashboard; confirmar com grep na Tarefa 7)

---

## Fase 1 — Limite de tentativas no login

### Task 1: Limitador de login (429 com Retry-After)

**Files:**
- Create: `backend/src/main/java/br/com/perimetro/service/LimitadorDeLogin.java`
- Create: `backend/src/main/java/br/com/perimetro/exception/MuitasTentativasException.java`
- Modify: `backend/src/main/java/br/com/perimetro/controller/AutenticacaoController.java`
- Modify: `backend/src/main/java/br/com/perimetro/exception/GlobalExceptionHandler.java`
- Modify: `backend/src/test/java/br/com/perimetro/IntegracaoBase.java`
- Test: `backend/src/test/java/br/com/perimetro/service/LimitadorDeLoginTest.java`, `backend/src/test/java/br/com/perimetro/integracao/LoginLimiteIntegracaoTest.java`

**Interfaces:**
- Consumes: `AutenticacaoService.normalizarEmail(String)`, `AutenticacaoService.login(LoginRequestDto)`, `CredenciaisInvalidasException`.
- Produces: `LimitadorDeLogin#verificar(String email, String ip)` (lança `MuitasTentativasException`), `#registrarFalha(String email, String ip)`, `#registrarSucesso(String email)`, `#reiniciar()`; `MuitasTentativasException#getSegundos()`.

- [ ] **Step 1: Escrever o teste unitário que falha**

`backend/src/test/java/br/com/perimetro/service/LimitadorDeLoginTest.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.exception.MuitasTentativasException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LimitadorDeLoginTest {

    private static final class RelogioAjustavel extends Clock {
        private Instant agora = Instant.parse("2026-11-17T12:00:00Z");

        void avancar(Duration duracao) {
            agora = agora.plus(duracao);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zona) {
            return this;
        }

        @Override
        public Instant instant() {
            return agora;
        }
    }

    private final RelogioAjustavel relogio = new RelogioAjustavel();
    private final LimitadorDeLogin limitador = new LimitadorDeLogin(relogio);

    private void falhar(int vezes, String email, String ip) {
        for (int i = 0; i < vezes; i++) {
            limitador.registrarFalha(email, ip);
        }
    }

    @Test
    void quatroFalhasDoMesmoEmailAindaNaoBloqueiam() {
        falhar(4, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void cincoFalhasDoMesmoEmailBloqueiamPorQuinzeMinutos() {
        falhar(5, "ana@teste.com", "10.0.0.1");

        assertThatThrownBy(() -> limitador.verificar("ana@teste.com", "10.0.0.2"))
                .isInstanceOfSatisfying(MuitasTentativasException.class, e -> {
                    assertThat(e.getSegundos()).isEqualTo(900);
                    assertThat(e.getMessage()).contains("15 minutos");
                });
    }

    @Test
    void bloqueioDeUmEmailNaoAfetaOutroEmail() {
        falhar(5, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.verificar("bia@teste.com", "10.0.0.9")).doesNotThrowAnyException();
    }

    @Test
    void bloqueioExpiraDepoisDaJanela() {
        falhar(5, "ana@teste.com", "10.0.0.1");
        relogio.avancar(Duration.ofMinutes(15));

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void loginComSucessoZeraAContagemDoEmail() {
        falhar(4, "ana@teste.com", "10.0.0.1");
        limitador.registrarSucesso("ana@teste.com");
        falhar(4, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void vinteFalhasDoMesmoIpBloqueiamQualquerEmail() {
        for (int i = 0; i < 20; i++) {
            limitador.registrarFalha("pessoa" + i + "@teste.com", "10.0.0.1");
        }

        assertThatThrownBy(() -> limitador.verificar("nova@teste.com", "10.0.0.1"))
                .isInstanceOf(MuitasTentativasException.class);
    }

    @Test
    void reiniciarLimpaTodoOEstado() {
        falhar(5, "ana@teste.com", "10.0.0.1");
        limitador.reiniciar();

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }
}
```

- [ ] **Step 2: Rodar e ver falhar**

Run (em `backend/`): `.\mvnw.cmd test -Dtest=LimitadorDeLoginTest`
Expected: FAIL de compilação (`LimitadorDeLogin` e `MuitasTentativasException` não existem).

- [ ] **Step 3: Implementar a exceção e o limitador**

`backend/src/main/java/br/com/perimetro/exception/MuitasTentativasException.java`:

```java
package br.com.perimetro.exception;

/** Login bloqueado temporariamente por excesso de falhas. Responde 429 com Retry-After. */
public class MuitasTentativasException extends RuntimeException {

    private final long segundos;

    public MuitasTentativasException(long segundos) {
        super(montarMensagem(segundos));
        this.segundos = segundos;
    }

    public long getSegundos() {
        return segundos;
    }

    private static String montarMensagem(long segundos) {
        long minutos = Math.max(1, (long) Math.ceil(segundos / 60.0));
        String unidade = minutos == 1 ? "minuto" : "minutos";
        return "Muitas tentativas de login. Tente novamente em " + minutos + " " + unidade + ".";
    }
}
```

`backend/src/main/java/br/com/perimetro/service/LimitadorDeLogin.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.exception.MuitasTentativasException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limita falhas de login: 5 por e-mail e 20 por IP a cada 15 minutos. Fica em memória (uma
 * instância só) e zera ao reiniciar o servidor.
 */
@Component
public class LimitadorDeLogin {

    static final int MAXIMO_POR_EMAIL = 5;
    static final int MAXIMO_POR_IP = 20;
    static final Duration JANELA = Duration.ofMinutes(15);
    private static final int LIMITE_DE_CHAVES = 10_000;

    private final Clock relogio;
    private final Map<String, Deque<Instant>> falhas = new ConcurrentHashMap<>();

    @Autowired
    public LimitadorDeLogin() {
        this(Clock.systemUTC());
    }

    LimitadorDeLogin(Clock relogio) {
        this.relogio = relogio;
    }

    public void verificar(String email, String ip) {
        long espera = Math.max(
                esperaEmSegundos("email:" + email, MAXIMO_POR_EMAIL),
                esperaEmSegundos("ip:" + ip, MAXIMO_POR_IP));
        if (espera > 0) {
            throw new MuitasTentativasException(espera);
        }
    }

    public void registrarFalha(String email, String ip) {
        if (falhas.size() > LIMITE_DE_CHAVES) {
            descartarChavesVencidas();
        }
        Instant agora = relogio.instant();
        adicionar("email:" + email, agora);
        adicionar("ip:" + ip, agora);
    }

    public void registrarSucesso(String email) {
        falhas.remove("email:" + email);
    }

    /** Usado pelos testes de integração para isolar um teste do outro. */
    public void reiniciar() {
        falhas.clear();
    }

    private void adicionar(String chave, Instant agora) {
        Deque<Instant> fila = falhas.computeIfAbsent(chave, k -> new ArrayDeque<>());
        synchronized (fila) {
            fila.addLast(agora);
        }
    }

    private long esperaEmSegundos(String chave, int maximo) {
        Deque<Instant> fila = falhas.get(chave);
        if (fila == null) {
            return 0;
        }
        Instant agora = relogio.instant();
        synchronized (fila) {
            descartarVencidas(fila, agora);
            if (fila.size() < maximo) {
                return 0;
            }
            Instant libera = fila.peekFirst().plus(JANELA);
            return Math.max(1, Duration.between(agora, libera).toSeconds());
        }
    }

    private void descartarVencidas(Deque<Instant> fila, Instant agora) {
        while (!fila.isEmpty() && !fila.peekFirst().plus(JANELA).isAfter(agora)) {
            fila.pollFirst();
        }
    }

    private void descartarChavesVencidas() {
        Instant agora = relogio.instant();
        falhas.entrySet().removeIf(entrada -> {
            synchronized (entrada.getValue()) {
                descartarVencidas(entrada.getValue(), agora);
                return entrada.getValue().isEmpty();
            }
        });
    }
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=LimitadorDeLoginTest`
Expected: PASS (7 testes).

- [ ] **Step 5: Escrever o teste de integração que falha**

`backend/src/test/java/br/com/perimetro/integracao/LoginLimiteIntegracaoTest.java`:

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LoginLimiteIntegracaoTest extends IntegracaoBase {

    private static String corpo(String email) {
        return "{\"email\":\"" + email + "\",\"senha\":\"SenhaErrada@1\"}";
    }

    private void tentar(String email, int esperado) throws Exception {
        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(corpo(email)))
                .andExpect(status().is(esperado));
    }

    @Test
    void sextaTentativaErradaDoMesmoEmailDevolve429ComRetryAfter() throws Exception {
        for (int i = 0; i < 5; i++) {
            tentar("ana@teste.com", 401);
        }

        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(corpo("ana@teste.com")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.mensagem", containsString("Muitas tentativas")));
    }

    @Test
    void bloquearUmEmailNaoImpedeOutroEmail() throws Exception {
        for (int i = 0; i < 5; i++) {
            tentar("ana@teste.com", 401);
        }

        tentar("bia@teste.com", 401);
    }
}
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=LoginLimiteIntegracaoTest`
Expected: FAIL (a sexta tentativa devolve 401 em vez de 429).

- [ ] **Step 7: Ligar o limitador ao controller, ao handler e ao isolamento dos testes**

Em `AutenticacaoController.java`, trocar o construtor e o método `login` (e adicionar os imports `br.com.perimetro.exception.CredenciaisInvalidasException`, `br.com.perimetro.service.LimitadorDeLogin`, `jakarta.servlet.http.HttpServletRequest`):

```java
    private final AutenticacaoService autenticacaoService;
    private final LimitadorDeLogin limitador;

    public AutenticacaoController(AutenticacaoService autenticacaoService, LimitadorDeLogin limitador) {
        this.autenticacaoService = autenticacaoService;
        this.limitador = limitador;
    }
```

```java
    @PostMapping("/login")
    public TokenResponseDto login(@Valid @RequestBody LoginRequestDto dto, HttpServletRequest requisicao) {
        String ip = requisicao.getRemoteAddr();
        String email = AutenticacaoService.normalizarEmail(dto.getEmail());
        limitador.verificar(email, ip);
        try {
            TokenResponseDto token = autenticacaoService.login(dto);
            limitador.registrarSucesso(email);
            return token;
        } catch (CredenciaisInvalidasException excecao) {
            limitador.registrarFalha(email, ip);
            throw excecao;
        }
    }
```

Em `GlobalExceptionHandler.java`, adicionar o import `org.springframework.http.HttpHeaders` e o handler (antes do `@ExceptionHandler(Exception.class)`):

```java
    @ExceptionHandler(MuitasTentativasException.class)
    public ResponseEntity<ErroResponseDto> tratarMuitasTentativas(MuitasTentativasException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(excecao.getSegundos()))
                .body(corpo);
    }
```

Em `IntegracaoBase.java`, injetar o limitador e zerá-lo a cada teste (import `br.com.perimetro.service.LimitadorDeLogin`):

```java
    @Autowired
    private LimitadorDeLogin limitadorDeLogin;
```

e, como primeira linha de `limparBanco()`: `limitadorDeLogin.reiniciar();`

- [ ] **Step 8: Rodar e ver passar (incluindo os testes de autenticação já existentes)**

Run: `.\mvnw.cmd test -Dtest="LoginLimiteIntegracaoTest,LimitadorDeLoginTest,AutenticacaoIntegracaoTest,AutenticacaoServiceTest"`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add backend/src/main/java/br/com/perimetro/service/LimitadorDeLogin.java backend/src/main/java/br/com/perimetro/exception/MuitasTentativasException.java backend/src/main/java/br/com/perimetro/controller/AutenticacaoController.java backend/src/main/java/br/com/perimetro/exception/GlobalExceptionHandler.java backend/src/test/java/br/com/perimetro/IntegracaoBase.java backend/src/test/java/br/com/perimetro/service/LimitadorDeLoginTest.java backend/src/test/java/br/com/perimetro/integracao/LoginLimiteIntegracaoTest.java
git commit -m "Limita tentativas de login por e-mail e por IP (429 com Retry-After)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 2 — Reavaliação

### Task 2: Backend da reavaliação (V10, upsert e "minha avaliação do trecho")

**Files:**
- Create: `backend/src/main/resources/db/migration/V10__unica_avaliacao_por_usuario_e_trecho.sql`
- Create: `backend/src/main/java/br/com/perimetro/exception/AvaliacaoNaoEncontradaException.java`
- Modify: `entity/Avaliacao.java`, `repository/AvaliacaoRepository.java`, `service/AvaliacaoService.java`, `service/UsuarioService.java`, `controller/AvaliacaoController.java`, `controller/UsuarioController.java`, `dto/AvaliacaoResponseDto.java`, `exception/GlobalExceptionHandler.java`
- Modify (testes): `controller/AvaliacaoControllerTest.java`, `integracao/AvaliacaoIntegracaoTest.java` se necessário
- Test: `integracao/ReavaliacaoIntegracaoTest.java`, `integracao/MigracaoV10Test.java`

**Interfaces:**
- Consumes: `AvaliacaoService.criar(UUID trechoId, AvaliacaoRequestDto, UUID usuarioId)`, `TrechoRepository.buscarParaAtualizacao`, `MinhaAvaliacaoDto(Avaliacao)`.
- Produces: `AvaliacaoRepository#findByTrechoIdAndUsuarioId(UUID, UUID): Optional<Avaliacao>`; `AvaliacaoResponseDto#isSubstituida()`; `POST /trechos/{id}/avaliacoes` devolve **201** (nova) ou **200** (substituída), com campo JSON `substituida`; `GET /usuarios/me/avaliacoes/trecho/{trechoId}` → `MinhaAvaliacaoDto` ou 404.

- [ ] **Step 1: Escrever os testes de integração que falham**

`backend/src/test/java/br/com/perimetro/integracao/ReavaliacaoIntegracaoTest.java`:

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.dto.PontoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Avaliacao;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ReavaliacaoIntegracaoTest extends IntegracaoBase {

    private Trecho novoTrecho() {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        return trechoRepository.save(new Trecho(
                "Rua da Aurora", List.of(new PontoDto(-8.06, -34.87)), -8.06, -34.87, AtivoInativo.ATIVO, regiao));
    }

    private static String corpo(int nota) {
        return "{\"notaCalcada\":" + nota + ",\"notaAcessibilidade\":" + nota + ",\"notaIluminacao\":" + nota
                + ",\"notaArborizacao\":" + nota + ",\"notaTravessias\":" + nota + ",\"notaMobiliario\":" + nota + "}";
    }

    private void avaliar(Trecho trecho, String autorizacao, int nota, int statusEsperado) throws Exception {
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", autorizacao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(nota)))
                .andExpect(status().is(statusEsperado));
    }

    @Test
    void segundaAvaliacaoDoMesmoUsuarioSubstituiAPrimeira() throws Exception {
        Trecho trecho = novoTrecho();
        String ana = autorizacao(Perfil.CIDADAO);

        avaliar(trecho, ana, 4, 201);
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(8)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.substituida").value(true))
                .andExpect(jsonPath("$.trecho.totalAvaliacoes").value(1));

        assertThat(avaliacaoRepository.count()).isEqualTo(1);
        Trecho atualizado = trechoRepository.findById(trecho.getId()).orElseThrow();
        assertThat(atualizado.getIndiceAtual()).isEqualByComparingTo("8.00");
        assertThat(atualizado.getTotalAvaliacoes()).isEqualTo(1);
    }

    @Test
    void primeiraAvaliacaoNaoEhMarcadaComoSubstituida() throws Exception {
        Trecho trecho = novoTrecho();

        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(6)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.substituida").value(false));
    }

    @Test
    void outroUsuarioSomaNormalmente() throws Exception {
        Trecho trecho = novoTrecho();

        avaliar(trecho, autorizacao(Perfil.CIDADAO), 4, 201);
        avaliar(trecho, autorizacao(Perfil.CIDADAO), 8, 201);

        Trecho atualizado = trechoRepository.findById(trecho.getId()).orElseThrow();
        assertThat(atualizado.getTotalAvaliacoes()).isEqualTo(2);
        assertThat(atualizado.getIndiceAtual()).isEqualByComparingTo("6.00");
    }

    @Test
    void avaliacaoAnonimaAntigaNaoEhSubstituida() throws Exception {
        Trecho trecho = novoTrecho();
        avaliacaoRepository.save(new Avaliacao(trecho, 2, 2, 2, 2, 2, 2));

        avaliar(trecho, autorizacao(Perfil.CIDADAO), 8, 201);

        assertThat(avaliacaoRepository.count()).isEqualTo(2);
    }

    @Test
    void minhaAvaliacaoDoTrechoDevolve404AntesDeAvaliarE200Depois() throws Exception {
        Trecho trecho = novoTrecho();
        String ana = autorizacao(Perfil.CIDADAO);

        mockMvc.perform(get("/api/v1/usuarios/me/avaliacoes/trecho/{id}", trecho.getId()).header("Authorization", ana))
                .andExpect(status().isNotFound());

        avaliar(trecho, ana, 7, 201);

        mockMvc.perform(get("/api/v1/usuarios/me/avaliacoes/trecho/{id}", trecho.getId()).header("Authorization", ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notaCalcada").value(7))
                .andExpect(jsonPath("$.trechoId").value(trecho.getId().toString()));
    }

    @Test
    void minhaAvaliacaoDoTrechoExigeLoginENaoMostraDeOutroUsuario() throws Exception {
        Trecho trecho = novoTrecho();
        avaliar(trecho, autorizacao(Perfil.CIDADAO), 7, 201);

        mockMvc.perform(get("/api/v1/usuarios/me/avaliacoes/trecho/{id}", trecho.getId()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/usuarios/me/avaliacoes/trecho/{id}", UUID.randomUUID())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/usuarios/me/avaliacoes/trecho/{id}", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());
    }
}
```

`backend/src/test/java/br/com/perimetro/integracao/MigracaoV10Test.java`:

```java
package br.com.perimetro.integracao;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
class MigracaoV10Test {

    @Container
    static final PostgreSQLContainer BANCO = new PostgreSQLContainer("postgres:17");

    private static final String REGIAO = "00000000-0000-0000-0000-0000000000a1";
    private static final String TRECHO = "00000000-0000-0000-0000-0000000000b1";
    private static final String USUARIO = "00000000-0000-0000-0000-0000000000c1";

    private Flyway flyway(String alvo) {
        var configuracao = Flyway.configure()
                .dataSource(BANCO.getJdbcUrl(), BANCO.getUsername(), BANCO.getPassword());
        if (alvo != null) {
            configuracao.target(alvo);
        }
        return configuracao.load();
    }

    private Connection conectar() throws SQLException {
        return DriverManager.getConnection(BANCO.getJdbcUrl(), BANCO.getUsername(), BANCO.getPassword());
    }

    private void avaliacao(Statement s, String usuario, int nota, String criadoEm) throws SQLException {
        String autor = usuario == null ? "NULL" : "'" + usuario + "'";
        s.execute("INSERT INTO avaliacao (trecho_id, usuario_id, nota_calcada, nota_acessibilidade, nota_iluminacao,"
                + " nota_arborizacao, nota_travessias, nota_mobiliario, criado_em) VALUES ('" + TRECHO + "', " + autor
                + ", " + nota + ", " + nota + ", " + nota + ", " + nota + ", " + nota + ", " + nota
                + ", '" + criadoEm + "')");
    }

    @Test
    void mantemAMaisRecenteDeCadaUsuarioRecalculaOTrechoEImpedeNovasDuplicatas() throws Exception {
        flyway("9").migrate();
        try (Connection c = conectar(); Statement s = c.createStatement()) {
            s.execute("INSERT INTO regiao (id, nome) VALUES ('" + REGIAO + "', 'Centro')");
            s.execute("INSERT INTO trecho (id, nome, geometria, latitude, longitude, indice_atual, total_avaliacoes, regiao_id)"
                    + " VALUES ('" + TRECHO + "', 'Rua A', '[]'::jsonb, -8.0, -34.0, 4.67, 3, '" + REGIAO + "')");
            s.execute("INSERT INTO usuario (id, nome, email, senha_hash, perfil)"
                    + " VALUES ('" + USUARIO + "', 'Ana', 'ana@teste.com', 'x', 'CIDADAO')");
            avaliacao(s, USUARIO, 2, "2026-11-01T10:00:00Z");
            avaliacao(s, USUARIO, 8, "2026-11-02T10:00:00Z");
            avaliacao(s, null, 4, "2026-11-03T10:00:00Z");
        }

        flyway(null).migrate();

        try (Connection c = conectar(); Statement s = c.createStatement()) {
            ResultSet avaliacoes = s.executeQuery("SELECT count(*) FROM avaliacao");
            avaliacoes.next();
            assertThat(avaliacoes.getInt(1)).isEqualTo(2);

            ResultSet trecho = s.executeQuery("SELECT total_avaliacoes, indice_atual FROM trecho WHERE id = '" + TRECHO + "'");
            trecho.next();
            assertThat(trecho.getInt("total_avaliacoes")).isEqualTo(2);
            assertThat(trecho.getBigDecimal("indice_atual")).isEqualByComparingTo("6.00");

            ResultSet nulos = s.executeQuery("SELECT count(*) FROM avaliacao WHERE atualizado_em IS NULL");
            nulos.next();
            assertThat(nulos.getInt(1)).isZero();

            assertThatThrownBy(() -> s.execute(
                    "INSERT INTO avaliacao (trecho_id, usuario_id, nota_calcada, nota_acessibilidade, nota_iluminacao,"
                            + " nota_arborizacao, nota_travessias, nota_mobiliario, criado_em, atualizado_em)"
                            + " VALUES ('" + TRECHO + "', '" + USUARIO + "', 5, 5, 5, 5, 5, 5, now(), now())"))
                    .isInstanceOf(SQLException.class)
                    .hasMessageContaining("uq_avaliacao_usuario_trecho");
        }
    }
}
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest="ReavaliacaoIntegracaoTest,MigracaoV10Test"`
Expected: FAIL (sem V10, sem `substituida`, sem endpoint `/me/avaliacoes/trecho/{id}`).

- [ ] **Step 3: Migration V10**

`backend/src/main/resources/db/migration/V10__unica_avaliacao_por_usuario_e_trecho.sql`:

```sql
-- Uma avaliação por usuário e trecho (D6). Duplicatas antigas do mesmo usuário são removidas
-- (fica a mais recente); avaliações anônimas (usuario_id nulo) não são tocadas.
DELETE FROM avaliacao a
USING avaliacao b
WHERE a.usuario_id IS NOT NULL
  AND a.usuario_id = b.usuario_id
  AND a.trecho_id = b.trecho_id
  AND (a.criado_em < b.criado_em OR (a.criado_em = b.criado_em AND a.id < b.id));

-- Recalcula o que ficou desatualizado pela remoção (mesmos pesos de CalculadoraIndice).
UPDATE trecho t
SET total_avaliacoes = r.total,
    indice_atual = r.indice
FROM (
    SELECT trecho_id,
           COUNT(*) AS total,
           ROUND(AVG(nota_calcada) * 0.25 + AVG(nota_acessibilidade) * 0.25 + AVG(nota_iluminacao) * 0.15
                 + AVG(nota_arborizacao) * 0.15 + AVG(nota_travessias) * 0.10 + AVG(nota_mobiliario) * 0.10, 2) AS indice
    FROM avaliacao
    GROUP BY trecho_id
) r
WHERE t.id = r.trecho_id;

ALTER TABLE avaliacao ADD COLUMN atualizado_em TIMESTAMPTZ;
UPDATE avaliacao SET atualizado_em = criado_em;
ALTER TABLE avaliacao ALTER COLUMN atualizado_em SET NOT NULL;

CREATE UNIQUE INDEX uq_avaliacao_usuario_trecho
    ON avaliacao (usuario_id, trecho_id)
    WHERE usuario_id IS NOT NULL;
```

- [ ] **Step 4: Entidade, repository, exceção e DTO**

`Avaliacao.java`: adicionar o campo, a inicialização e os métodos.

```java
    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;
```

No construtor, depois de `this.criadoEm = Instant.now();`: `this.atualizadoEm = this.criadoEm;`

```java
    public void substituirNotas(int notaCalcada, int notaAcessibilidade, int notaIluminacao,
                                int notaArborizacao, int notaTravessias, int notaMobiliario) {
        this.notaCalcada = notaCalcada;
        this.notaAcessibilidade = notaAcessibilidade;
        this.notaIluminacao = notaIluminacao;
        this.notaArborizacao = notaArborizacao;
        this.notaTravessias = notaTravessias;
        this.notaMobiliario = notaMobiliario;
        this.atualizadoEm = Instant.now();
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
```

`AvaliacaoRepository.java`: adicionar `import java.util.Optional;` e

```java
    Optional<Avaliacao> findByTrechoIdAndUsuarioId(UUID trechoId, UUID usuarioId);
```

`exception/AvaliacaoNaoEncontradaException.java`:

```java
package br.com.perimetro.exception;

public class AvaliacaoNaoEncontradaException extends RuntimeException {

    public AvaliacaoNaoEncontradaException(String mensagem) {
        super(mensagem);
    }
}
```

`GlobalExceptionHandler.java` (antes do handler de `MuitasTentativasException`):

```java
    @ExceptionHandler(AvaliacaoNaoEncontradaException.class)
    public ResponseEntity<ErroResponseDto> tratarAvaliacaoNaoEncontrada(AvaliacaoNaoEncontradaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }
```

`AvaliacaoResponseDto.java`: acrescentar o campo e o getter, e mudar o construtor para receber `boolean substituida`:

```java
    private final boolean substituida;

    public AvaliacaoResponseDto(Avaliacao avaliacao, TrechoResponseDto trecho, boolean substituida) {
        // ...atribuições existentes...
        this.substituida = substituida;
    }

    public boolean isSubstituida() {
        return substituida;
    }
```

Em `AvaliacaoControllerTest.java:68`, trocar por `new AvaliacaoResponseDto(avaliacao, trechoDto, false)`.

- [ ] **Step 5: Service, controllers**

`AvaliacaoService.criar`: substituir o trecho que cria a avaliação (da linha `Avaliacao nova = new Avaliacao(` até `Avaliacao avaliacao = avaliacaoRepository.save(nova);`) por:

```java
        Optional<Avaliacao> anterior = avaliacaoRepository.findByTrechoIdAndUsuarioId(trechoId, usuarioId);
        boolean substituida = anterior.isPresent();
        Avaliacao avaliacao;
        if (substituida) {
            avaliacao = anterior.get();
            avaliacao.substituirNotas(
                    dto.getNotaCalcada(),
                    dto.getNotaAcessibilidade(),
                    dto.getNotaIluminacao(),
                    dto.getNotaArborizacao(),
                    dto.getNotaTravessias(),
                    dto.getNotaMobiliario());
        } else {
            Avaliacao nova = new Avaliacao(
                    trecho,
                    dto.getNotaCalcada(),
                    dto.getNotaAcessibilidade(),
                    dto.getNotaIluminacao(),
                    dto.getNotaArborizacao(),
                    dto.getNotaTravessias(),
                    dto.getNotaMobiliario());
            nova.registrarAutor(usuarioId);
            avaliacao = avaliacaoRepository.save(nova);
        }
```

e o `return` final para `return new AvaliacaoResponseDto(avaliacao, TrechoResponseDto.de(trecho), substituida);` (import `java.util.Optional`). Como o trecho está travado (`buscarParaAtualizacao`), duas requisições do mesmo usuário se serializam; o índice único é a rede de segurança.

`AvaliacaoController.criar`: trocar `@ResponseStatus(HttpStatus.CREATED)` e o retorno por

```java
    @PostMapping
    public ResponseEntity<AvaliacaoResponseDto> criar(@PathVariable UUID trechoId,
                                                      @Valid @RequestBody AvaliacaoRequestDto dto,
                                                      Authentication autenticacao) {
        AvaliacaoResponseDto resposta = avaliacaoService.criar(trechoId, dto, UUID.fromString(autenticacao.getName()));
        return ResponseEntity.status(resposta.isSubstituida() ? HttpStatus.OK : HttpStatus.CREATED).body(resposta);
    }
```

(importar `org.springframework.http.ResponseEntity` e remover o import de `ResponseStatus` se ficar sem uso).

`UsuarioService.java`: adicionar `import br.com.perimetro.exception.AvaliacaoNaoEncontradaException;` e

```java
    @Transactional(readOnly = true)
    public MinhaAvaliacaoDto minhaAvaliacaoDoTrecho(UUID usuarioId, UUID trechoId) {
        return avaliacaoRepository.findByTrechoIdAndUsuarioId(trechoId, usuarioId)
                .map(MinhaAvaliacaoDto::new)
                .orElseThrow(() -> new AvaliacaoNaoEncontradaException("Você ainda não avaliou este trecho"));
    }
```

`UsuarioController.java`, logo depois de `minhasAvaliacoes`:

```java
    @GetMapping("/me/avaliacoes/trecho/{trechoId}")
    public MinhaAvaliacaoDto minhaAvaliacaoDoTrecho(Authentication autenticacao, @PathVariable UUID trechoId) {
        return usuarioService.minhaAvaliacaoDoTrecho(idDe(autenticacao), trechoId);
    }
```

(confirmar os imports de `PathVariable` e `UUID` no arquivo; `/api/v1/usuarios/**` já exige login em `SegurancaConfig`, então nenhuma regra nova é necessária).

- [ ] **Step 6: Rodar os testes novos e a suíte de avaliações**

Run: `.\mvnw.cmd test -Dtest="ReavaliacaoIntegracaoTest,MigracaoV10Test,AvaliacaoIntegracaoTest,AvaliacaoControllerTest,AvaliacaoServiceTest,PerfilAvaliacoesIntegracaoTest"`
Expected: os novos passam. Se `AvaliacaoIntegracaoTest` ou `PerfilAvaliacoesIntegracaoTest` falharem porque reaproveitam o **mesmo** token em várias avaliações do mesmo trecho (agora é substituição), troque cada reuso por uma nova chamada a `autorizacao(Perfil.CIDADAO)` — são testes de média entre usuários distintos; não mude o comportamento do código para agradar o teste. Se `AvaliacaoServiceTest` (unitário, com mocks) falhar por causa do novo `findByTrechoIdAndUsuarioId`, devolva `Optional.empty()` no mock.

- [ ] **Step 7: Suíte completa do backend**

Run: `.\mvnw.cmd test`
Expected: PASS (nenhuma regressão; ~200 testes).

- [ ] **Step 8: Commit**

```bash
git add backend/src
git commit -m "Substitui a avaliacao do mesmo usuario no trecho (V10) e expoe a minha avaliacao do trecho" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

### Task 3: Frontend da reavaliação

**Files:**
- Modify: `frontend/src/services/avaliacaoService.js`, `frontend/src/components/mapa/FormularioAvaliacao.jsx`, `frontend/src/components/mapa/PainelDetalheTrecho.jsx`
- Test: `frontend/src/components/mapa/FormularioAvaliacao.test.jsx` (novo), `frontend/src/components/mapa/PainelDetalheTrecho.test.jsx` (ajustar)

**Interfaces:**
- Consumes: `GET /usuarios/me/avaliacoes/trecho/{id}` (404 = ainda não avaliou), `POST /trechos/{id}/avaliacoes` → `{ ..., substituida, trecho }`.
- Produces: `buscarMinhaAvaliacao(trechoId): Promise<object|null>`; `FormularioAvaliacao` chama `aoConcluir(trecho, { substituida })`.

- [ ] **Step 1: Escrever o teste que falha**

`frontend/src/components/mapa/FormularioAvaliacao.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarMinhaAvaliacao, enviarAvaliacao } from "../../services/avaliacaoService";
import FormularioAvaliacao from "./FormularioAvaliacao";

vi.mock("../../services/avaliacaoService", () => ({
  buscarMinhaAvaliacao: vi.fn(),
  enviarAvaliacao: vi.fn(),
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

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Enviar avaliação" })).toBeTruthy();
    expect(screen.queryByText(/substitui a sua avaliação anterior/i)).toBeNull();
  });

  it("com avaliação anterior preenche as notas e avisa que vai substituir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    expect(await screen.findByRole("button", { name: "Atualizar avaliação" })).toBeTruthy();
    expect(screen.getByText(/substitui a sua avaliação anterior/i)).toBeTruthy();
    expect(screen.getByLabelText("Calçada").value).toBe("9");
    expect(screen.getByLabelText("Mobiliário urbano").value).toBe("4");
  });

  it("ao enviar repassa o trecho e se a avaliação foi substituída", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    enviarAvaliacao.mockResolvedValue({ substituida: true, trecho: { id: "t1", indiceAtual: 7 } });
    const aoConcluir = vi.fn();

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={aoConcluir} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Atualizar avaliação" }));

    await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith({ id: "t1", indiceAtual: 7 }, { substituida: true }));
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run (em `frontend/`): `npx vitest run src/components/mapa/FormularioAvaliacao.test.jsx`
Expected: FAIL (`buscarMinhaAvaliacao` não existe no service).

- [ ] **Step 3: Service**

`frontend/src/services/avaliacaoService.js` (arquivo completo):

```js
import api from "./api";

export async function enviarAvaliacao(trechoId, notas) {
  const resposta = await api.post(`/trechos/${trechoId}/avaliacoes`, notas);
  return resposta.data;
}

// Devolve null quando a pessoa ainda não avaliou o trecho (404 é o caminho normal).
export async function buscarMinhaAvaliacao(trechoId) {
  try {
    const resposta = await api.get(`/usuarios/me/avaliacoes/trecho/${trechoId}`);
    return resposta.data;
  } catch (erro) {
    if (erro.response?.status === 404) return null;
    throw erro;
  }
}
```

- [ ] **Step 4: Formulário**

Em `FormularioAvaliacao.jsx`: importar `useEffect` e `buscarMinhaAvaliacao`; adicionar os estados e o efeito, o aviso e o texto do botão.

```jsx
import { useEffect, useState } from "react";
import { DIMENSOES, NOTA_INICIAL, NOTA_MAXIMA, NOTA_MINIMA } from "../../config/dimensoes";
import { buscarMinhaAvaliacao, enviarAvaliacao } from "../../services/avaliacaoService";
```

Dentro do componente, depois dos `useState` existentes:

```jsx
  const [anterior, setAnterior] = useState(null);
  const [carregandoAnterior, setCarregandoAnterior] = useState(true);

  useEffect(() => {
    let ativo = true;
    buscarMinhaAvaliacao(trechoId)
      .then((minha) => {
        if (!ativo || !minha) return;
        setAnterior(minha);
        setNotas(Object.fromEntries(DIMENSOES.map(({ chave }) => [chave, minha[chave]])));
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setCarregandoAnterior(false);
      });
    return () => {
      ativo = false;
    };
  }, [trechoId]);
```

Em `enviar`, trocar `aoConcluir(resposta.trecho);` por `aoConcluir(resposta.trecho, { substituida: resposta.substituida });`.

No JSX, logo depois da abertura de `<form ...>` e antes do `.map` das dimensões:

```jsx
      {anterior && (
        <p role="status" className="rounded-lg bg-base-2 px-3 py-2 text-sm text-texto">
          Você já avaliou este trecho. Enviar de novo substitui a sua avaliação anterior.
        </p>
      )}
```

Nos `<input type="range">` trocar `disabled={enviando}` por `disabled={enviando || carregandoAnterior}`; no botão de envio:

```jsx
        <Button type="submit" disabled={enviando || carregandoAnterior}>
          {enviando ? "Enviando..." : anterior ? "Atualizar avaliação" : "Enviar avaliação"}
        </Button>
```

- [ ] **Step 5: Painel do trecho mostra a mensagem certa**

Em `PainelDetalheTrecho.jsx`: trocar o estado `confirmacao` de booleano para texto.

- `const [confirmacao, setConfirmacao] = useState(false);` → `const [confirmacao, setConfirmacao] = useState(null);`
- Todos os `setConfirmacao(false)` → `setConfirmacao(null)` (são dois, nos `onClick` dos botões).
- `concluirAvaliacao`:

```jsx
  function concluirAvaliacao(trechoAtualizado, { substituida = false } = {}) {
    aoAvaliado(trechoAtualizado);
    setAvaliando(false);
    setConfirmacao(substituida ? "Avaliação atualizada. Obrigado!" : "Avaliação enviada. Obrigado!");
  }
```

- No JSX, o bloco `{confirmacao && (<p ...>Avaliação enviada. Obrigado!</p>)}` passa a exibir `{confirmacao}`:

```jsx
      {confirmacao && (
        <p role="status" className="mt-3 text-sm text-texto">
          {confirmacao}
        </p>
      )}
```

- [ ] **Step 6: Rodar e ver passar; ajustar o teste do painel se preciso**

Run: `npx vitest run src/components/mapa`
Expected: PASS. Se `PainelDetalheTrecho.test.jsx` quebrar porque renderiza o formulário real sem mockar `avaliacaoService`, adicione ali `vi.mock("../../services/avaliacaoService", () => ({ buscarMinhaAvaliacao: vi.fn().mockResolvedValue(null), enviarAvaliacao: vi.fn() }));` (o painel passa a depender do novo método). Acrescente um teste: com `enviarAvaliacao` resolvendo `{ substituida: true, trecho }`, o painel mostra "Avaliação atualizada. Obrigado!".

- [ ] **Step 7: Lint, suíte e commit**

Run: `npm run lint` (somente os 3 avisos antigos) e `npm test`.

```bash
git add frontend/src
git commit -m "Pre-preenche a avaliacao anterior e avisa quando o envio a substitui" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 3 — Backend do Dashboard

Convenções desta fase: todas as rotas ficam em `/api/v1/dashboard/**` e exigem login (qualquer papel, D16). A classificação vem de `Classificacao.de`. Os testes criam os dados pela **API real** (avaliações e ocorrências), então os índices conferidos passam por `CalculadoraIndice`.

### Task 4: Indicadores gerais e segurança da rota

**Files:**
- Create: `service/Dimensao.java`, `service/DashboardService.java`, `controller/DashboardController.java`, `dto/IndicadoresDto.java`
- Modify: `repository/AvaliacaoRepository.java`, `repository/OcorrenciaRepository.java`, `repository/TrechoRepository.java`, `config/SegurancaConfig.java`
- Test: `integracao/DashboardIntegracaoTest.java`

**Interfaces:**
- Consumes: `Classificacao.de(BigDecimal)`, `Trecho#getIndiceAtual()/getRegiao()/getStatus()`, `AvaliacaoRepository.MediasPorDimensao` (projeção existente).
- Produces: `GET /api/v1/dashboard/indicadores?regiaoId=` → `IndicadoresDto`; `Dimensao` (enum `CALCADA, ACESSIBILIDADE, ILUMINACAO, ARBORIZACAO, TRAVESSIAS, MOBILIARIO`); `DashboardService#indicadores(UUID regiaoId)`.

- [ ] **Step 1: Escrever os testes que falham**

`backend/src/test/java/br/com/perimetro/integracao/DashboardIntegracaoTest.java` (esta classe cresce nas Tarefas 5 e 6; aqui entram os testes de indicadores e de segurança):

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.dto.PontoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.repository.CategoriaOcorrenciaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DashboardIntegracaoTest extends IntegracaoBase {

    @Autowired
    private CategoriaOcorrenciaRepository categoriaRepository;

    private Regiao regiao(String nome) {
        return regiaoRepository.save(new Regiao(nome));
    }

    private Trecho trecho(String nome, Regiao regiao) {
        return trechoRepository.save(new Trecho(
                nome, List.of(new PontoDto(-8.06, -34.87)), -8.06, -34.87, AtivoInativo.ATIVO, regiao));
    }

    private static String notas(int nota) {
        return "{\"notaCalcada\":" + nota + ",\"notaAcessibilidade\":" + nota + ",\"notaIluminacao\":" + nota
                + ",\"notaArborizacao\":" + nota + ",\"notaTravessias\":" + nota + ",\"notaMobiliario\":" + nota + "}";
    }

    private void avaliar(Trecho trecho, int nota) throws Exception {
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(notas(nota)))
                .andExpect(status().isCreated());
    }

    private UUID categoriaId(int posicao) {
        return categoriaRepository.findAllByOrderByNomeAsc().get(posicao).getId();
    }

    private String reportar(Trecho trecho, int categoria) throws Exception {
        String resposta = mockMvc.perform(post("/api/v1/trechos/{id}/ocorrencias", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoriaId\":\"" + categoriaId(categoria) + "\",\"descricao\":\"Problema\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(resposta, "$.id");
    }

    @Test
    void anonimoNaoAcessaNenhumEndpointDoDashboard() throws Exception {
        UUID qualquer = UUID.randomUUID();
        for (String rota : List.of("/api/v1/dashboard/indicadores", "/api/v1/dashboard/trechos-criticos",
                "/api/v1/dashboard/ocorrencias", "/api/v1/dashboard/trechos/" + qualquer + "/historico")) {
            mockMvc.perform(get(rota)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void cidadaoLogadoPodeVerOsIndicadores() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard/indicadores").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTrechos").value(0))
                .andExpect(jsonPath("$.indiceMedio").doesNotExist())
                .andExpect(jsonPath("$.mediasPorDimensao.length()").value(6));
    }

    @Test
    void indicadoresAgregamTrechosAvaliacoesEOcorrencias() throws Exception {
        Regiao centro = regiao("Centro");
        Trecho ruim = trecho("Rua A", centro);
        Trecho bom = trecho("Rua B", centro);
        trecho("Rua C", centro);
        avaliar(ruim, 2);
        avaliar(bom, 8);
        reportar(ruim, 0);
        String oculta = reportar(bom, 1);
        mockMvc.perform(patch("/api/v1/ocorrencias/{id}", oculta)
                        .header("Authorization", autorizacao(Perfil.ADMINISTRADOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"OCULTA\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/dashboard/indicadores").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTrechos").value(3))
                .andExpect(jsonPath("$.trechosAvaliados").value(2))
                .andExpect(jsonPath("$.totalAvaliacoes").value(2))
                .andExpect(jsonPath("$.indiceMedio").value(5.0))
                .andExpect(jsonPath("$.distribuicao.ruim").value(1))
                .andExpect(jsonPath("$.distribuicao.medio").value(0))
                .andExpect(jsonPath("$.distribuicao.bom").value(1))
                .andExpect(jsonPath("$.distribuicao.semAvaliacao").value(1))
                .andExpect(jsonPath("$.mediasPorDimensao[?(@.dimensao == 'CALCADA')].media").value(5.0))
                .andExpect(jsonPath("$.totalOcorrencias").value(1))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria.length()").value(1))
                .andExpect(jsonPath("$.regioes.length()").value(1))
                .andExpect(jsonPath("$.regioes[0].nome").value("Centro"))
                .andExpect(jsonPath("$.regioes[0].trechosAvaliados").value(2));
    }

    @Test
    void filtroDeRegiaoRestringeOsIndicadores() throws Exception {
        Regiao centro = regiao("Centro");
        Regiao norte = regiao("Zona Norte");
        trecho("Rua A", centro);
        trecho("Rua B", centro);
        Trecho unico = trecho("Rua C", norte);
        avaliar(unico, 10);

        mockMvc.perform(get("/api/v1/dashboard/indicadores").param("regiaoId", centro.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.totalTrechos").value(2))
                .andExpect(jsonPath("$.trechosAvaliados").value(0));
        mockMvc.perform(get("/api/v1/dashboard/indicadores").param("regiaoId", norte.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.totalTrechos").value(1))
                .andExpect(jsonPath("$.indiceMedio").value(10.0));
    }
}
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=DashboardIntegracaoTest`
Expected: FAIL (rotas inexistentes: o anônimo recebe 401 só depois da regra de segurança; os demais, 404).

- [ ] **Step 3: Enum e DTO**

`service/Dimensao.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.repository.AvaliacaoRepository.MediasPorDimensao;

import java.util.function.Function;

/** As 6 dimensões do índice, para filtrar e ordenar o Dashboard. */
public enum Dimensao {
    CALCADA(MediasPorDimensao::getCalcada),
    ACESSIBILIDADE(MediasPorDimensao::getAcessibilidade),
    ILUMINACAO(MediasPorDimensao::getIluminacao),
    ARBORIZACAO(MediasPorDimensao::getArborizacao),
    TRAVESSIAS(MediasPorDimensao::getTravessias),
    MOBILIARIO(MediasPorDimensao::getMobiliario);

    private final Function<MediasPorDimensao, Double> extrator;

    Dimensao(Function<MediasPorDimensao, Double> extrator) {
        this.extrator = extrator;
    }

    public Double mediaDe(MediasPorDimensao medias) {
        return extrator.apply(medias);
    }
}
```

`dto/IndicadoresDto.java`:

```java
package br.com.perimetro.dto;

import br.com.perimetro.entity.Classificacao;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record IndicadoresDto(
        long totalTrechos,
        long trechosAvaliados,
        long totalAvaliacoes,
        BigDecimal indiceMedio,
        Classificacao classificacaoMedia,
        Distribuicao distribuicao,
        List<MediaDimensao> mediasPorDimensao,
        long totalOcorrencias,
        List<OcorrenciasPorCategoria> ocorrenciasPorCategoria,
        List<IndicadorRegiao> regioes) {

    public record Distribuicao(long bom, long medio, long ruim, long semAvaliacao) {
    }

    public record MediaDimensao(String dimensao, BigDecimal media, Classificacao classificacao) {
    }

    public record OcorrenciasPorCategoria(UUID categoriaId, String nome, long total) {
    }

    public record IndicadorRegiao(UUID regiaoId, String nome, long totalTrechos, long trechosAvaliados,
                                  BigDecimal indiceMedio, Classificacao classificacao) {
    }
}
```

- [ ] **Step 4: Queries**

`TrechoRepository.java`: adicionar `import br.com.perimetro.entity.Trecho;` (já existe) e

```java
    @Query("""
            select t from Trecho t join fetch t.regiao
            where t.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or t.regiao.id = :regiaoId)
            """)
    List<Trecho> buscarAtivos(@Param("regiaoId") UUID regiaoId);
```

`AvaliacaoRepository.java`:

```java
    @Query("""
            select avg(a.notaCalcada) as calcada,
                   avg(a.notaAcessibilidade) as acessibilidade,
                   avg(a.notaIluminacao) as iluminacao,
                   avg(a.notaArborizacao) as arborizacao,
                   avg(a.notaTravessias) as travessias,
                   avg(a.notaMobiliario) as mobiliario
            from Avaliacao a
            where a.trecho.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or a.trecho.regiao.id = :regiaoId)
            """)
    MediasPorDimensao mediasGerais(@Param("regiaoId") UUID regiaoId);

    @Query("""
            select count(a) from Avaliacao a
            where a.trecho.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or a.trecho.regiao.id = :regiaoId)
            """)
    long contarAtivas(@Param("regiaoId") UUID regiaoId);
```

`OcorrenciaRepository.java`:

```java
    @Query("""
            select o.categoria.id as categoriaId, o.categoria.nome as categoriaNome, count(o) as total
            from Ocorrencia o
            where o.status = br.com.perimetro.entity.StatusOcorrencia.VISIVEL
              and (:regiaoId is null or o.trecho.regiao.id = :regiaoId)
            group by o.categoria.id, o.categoria.nome
            order by count(o) desc, o.categoria.nome
            """)
    List<ContagemPorCategoria> contarVisiveisPorCategoria(@Param("regiaoId") UUID regiaoId);

    interface ContagemPorCategoria {
        UUID getCategoriaId();

        String getCategoriaNome();

        long getTotal();
    }
```

Se o Postgres reclamar de `could not determine data type of parameter $1` no `:regiaoId is null` (parâmetro `UUID` nulo), use o mesmo padrão que `buscarParaModeracao` já usa com `:moderador`; só se o erro aparecer de fato, troque o teste por `cast(:regiaoId as uuid) is null`.

- [ ] **Step 5: Service**

`service/DashboardService.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.dto.IndicadoresDto;
import br.com.perimetro.dto.IndicadoresDto.Distribuicao;
import br.com.perimetro.dto.IndicadoresDto.IndicadorRegiao;
import br.com.perimetro.dto.IndicadoresDto.MediaDimensao;
import br.com.perimetro.dto.IndicadoresDto.OcorrenciasPorCategoria;
import br.com.perimetro.entity.Classificacao;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.repository.AvaliacaoRepository;
import br.com.perimetro.repository.AvaliacaoRepository.MediasPorDimensao;
import br.com.perimetro.repository.OcorrenciaRepository;
import br.com.perimetro.repository.TrechoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DashboardService {

    private final TrechoRepository trechoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final OcorrenciaRepository ocorrenciaRepository;

    public DashboardService(TrechoRepository trechoRepository, AvaliacaoRepository avaliacaoRepository,
                            OcorrenciaRepository ocorrenciaRepository) {
        this.trechoRepository = trechoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.ocorrenciaRepository = ocorrenciaRepository;
    }

    @Transactional(readOnly = true)
    public IndicadoresDto indicadores(UUID regiaoId) {
        List<Trecho> trechos = trechoRepository.buscarAtivos(regiaoId);
        List<Trecho> avaliados = trechos.stream().filter(t -> t.getIndiceAtual() != null).toList();

        BigDecimal indiceMedio = media(avaliados);
        List<OcorrenciasPorCategoria> porCategoria = ocorrenciaRepository.contarVisiveisPorCategoria(regiaoId).stream()
                .map(c -> new OcorrenciasPorCategoria(c.getCategoriaId(), c.getCategoriaNome(), c.getTotal()))
                .toList();

        return new IndicadoresDto(
                trechos.size(),
                avaliados.size(),
                avaliacaoRepository.contarAtivas(regiaoId),
                indiceMedio,
                Classificacao.de(indiceMedio),
                distribuicao(trechos),
                mediasPorDimensao(regiaoId),
                porCategoria.stream().mapToLong(OcorrenciasPorCategoria::total).sum(),
                porCategoria,
                regioes(trechos));
    }

    private static BigDecimal media(List<Trecho> avaliados) {
        if (avaliados.isEmpty()) {
            return null;
        }
        BigDecimal soma = avaliados.stream().map(Trecho::getIndiceAtual).reduce(BigDecimal.ZERO, BigDecimal::add);
        return soma.divide(BigDecimal.valueOf(avaliados.size()), 2, RoundingMode.HALF_UP);
    }

    private static Distribuicao distribuicao(List<Trecho> trechos) {
        long bom = 0;
        long medio = 0;
        long ruim = 0;
        long sem = 0;
        for (Trecho trecho : trechos) {
            Classificacao faixa = Classificacao.de(trecho.getIndiceAtual());
            if (faixa == null) {
                sem++;
            } else if (faixa == Classificacao.BOM) {
                bom++;
            } else if (faixa == Classificacao.MEDIO) {
                medio++;
            } else {
                ruim++;
            }
        }
        return new Distribuicao(bom, medio, ruim, sem);
    }

    private List<MediaDimensao> mediasPorDimensao(UUID regiaoId) {
        MediasPorDimensao medias = avaliacaoRepository.mediasGerais(regiaoId);
        List<MediaDimensao> resultado = new ArrayList<>();
        for (Dimensao dimensao : Dimensao.values()) {
            Double valor = medias == null ? null : dimensao.mediaDe(medias);
            BigDecimal media = valor == null ? null : BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP);
            resultado.add(new MediaDimensao(dimensao.name(), media, Classificacao.de(media)));
        }
        return resultado;
    }

    private static List<IndicadorRegiao> regioes(List<Trecho> trechos) {
        Map<UUID, List<Trecho>> porRegiao = new LinkedHashMap<>();
        for (Trecho trecho : trechos) {
            porRegiao.computeIfAbsent(trecho.getRegiao().getId(), id -> new ArrayList<>()).add(trecho);
        }
        List<IndicadorRegiao> resultado = new ArrayList<>();
        for (List<Trecho> doGrupo : porRegiao.values()) {
            Regiao regiao = doGrupo.get(0).getRegiao();
            List<Trecho> avaliados = doGrupo.stream().filter(t -> t.getIndiceAtual() != null).toList();
            BigDecimal indice = media(avaliados);
            resultado.add(new IndicadorRegiao(regiao.getId(), regiao.getNome(), doGrupo.size(), avaliados.size(),
                    indice, Classificacao.de(indice)));
        }
        // Piores primeiro; regiões sem nenhuma avaliação vão para o fim.
        resultado.sort(Comparator
                .comparing(IndicadorRegiao::indiceMedio, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(IndicadorRegiao::nome));
        return resultado;
    }
}
```

- [ ] **Step 6: Controller e segurança**

`controller/DashboardController.java` (cresce nas Tarefas 5 e 6):

```java
package br.com.perimetro.controller;

import br.com.perimetro.dto.IndicadoresDto;
import br.com.perimetro.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/indicadores")
    public IndicadoresDto indicadores(@RequestParam(required = false) UUID regiaoId) {
        return dashboardService.indicadores(regiaoId);
    }
}
```

`SegurancaConfig.java`: inserir logo depois da linha de `/api/v1/usuarios/**` (portanto **antes** do `GET ROTAS_API permitAll`):

```java
                        .requestMatchers("/api/v1/dashboard/**").authenticated()
```

- [ ] **Step 7: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=DashboardIntegracaoTest`
Expected: PASS em `cidadaoLogado...`, `indicadoresAgregam...`, `filtroDeRegiao...`. O teste de anônimo ainda falha para as rotas das Tarefas 5 e 6 só no sentido de que elas devolvem 401 de qualquer jeito (a regra cobre `/dashboard/**`), então ele já passa.

- [ ] **Step 8: Commit**

```bash
git add backend/src
git commit -m "Adiciona os indicadores do Dashboard (/dashboard/indicadores) para qualquer usuario logado" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

### Task 5: Trechos críticos e histórico por trecho

**Files:**
- Create: `dto/TrechoCriticoDto.java`, `dto/HistoricoTrechoDto.java`
- Modify: `repository/AvaliacaoRepository.java`, `service/DashboardService.java`, `controller/DashboardController.java`
- Test: `integracao/DashboardIntegracaoTest.java` (acrescentar)

**Interfaces:**
- Consumes: `Dimensao`, `CalculadoraIndice.indice(...)`, `TrechoNaoEncontradoException`, `AvaliacaoRepository.MediasPorDimensao`.
- Produces: `GET /dashboard/trechos-criticos?dimensao=&regiaoId=&limite=` → `List<TrechoCriticoDto>`; `GET /dashboard/trechos/{trechoId}/historico` → `HistoricoTrechoDto`.

- [ ] **Step 1: Acrescentar os testes que falham** (dentro de `DashboardIntegracaoTest`)

```java
    @Test
    void trechosCriticosOrdenamDoPiorParaOMelhorEPermitemFiltrarPorDimensao() throws Exception {
        Regiao centro = regiao("Centro");
        Trecho ruim = trecho("Rua A", centro);
        Trecho bom = trecho("Rua B", centro);
        avaliar(ruim, 2);
        avaliar(bom, 8);

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].nome").value("Rua A"))
                .andExpect(jsonPath("$[0].regiaoNome").value("Centro"))
                .andExpect(jsonPath("$[0].valor").value(2.0))
                .andExpect(jsonPath("$[0].classificacao").value("RUIM"))
                .andExpect(jsonPath("$[1].nome").value("Rua B"));

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("dimensao", "ILUMINACAO").param("limite", "1")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Rua A"))
                .andExpect(jsonPath("$[0].valor").value(2.0));
    }

    @Test
    void dimensaoInvalidaDevolve400() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("dimensao", "BARULHO")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void historicoAcumulaOIndiceAvaliacaoAAvaliacao() throws Exception {
        Trecho trecho = trecho("Rua A", regiao("Centro"));
        avaliar(trecho, 2);
        avaliar(trecho, 8);

        mockMvc.perform(get("/api/v1/dashboard/trechos/{id}/historico", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trechoNome").value("Rua A"))
                .andExpect(jsonPath("$.pontos.length()").value(2))
                .andExpect(jsonPath("$.pontos[0].indice").value(2.0))
                .andExpect(jsonPath("$.pontos[0].totalAvaliacoes").value(1))
                .andExpect(jsonPath("$.pontos[1].indice").value(5.0))
                .andExpect(jsonPath("$.pontos[1].totalAvaliacoes").value(2));
    }

    @Test
    void historicoDeTrechoInexistenteDevolve404() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard/trechos/{id}/historico", UUID.randomUUID())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());
    }
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=DashboardIntegracaoTest`
Expected: FAIL nos 4 novos (404 nas rotas).

- [ ] **Step 3: DTOs**

`dto/TrechoCriticoDto.java`:

```java
package br.com.perimetro.dto;

import br.com.perimetro.entity.Classificacao;

import java.math.BigDecimal;
import java.util.UUID;

/** `valor` é o índice do trecho ou, se uma dimensão foi pedida, a média das notas dessa dimensão. */
public record TrechoCriticoDto(UUID trechoId, String nome, String regiaoNome, BigDecimal valor,
                               Classificacao classificacao, long totalAvaliacoes) {
}
```

`dto/HistoricoTrechoDto.java`:

```java
package br.com.perimetro.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record HistoricoTrechoDto(UUID trechoId, String trechoNome, List<Ponto> pontos) {

    /** Índice acumulado depois desta avaliação, na ordem em que cada usuário avaliou pela primeira vez. */
    public record Ponto(Instant criadoEm, BigDecimal indice, int totalAvaliacoes) {
    }
}
```

- [ ] **Step 4: Queries**

`AvaliacaoRepository.java`: adicionar `import java.util.List;` e

```java
    List<Avaliacao> findByTrechoIdOrderByCriadoEmAscIdAsc(UUID trechoId);

    @Query("""
            select t.id as trechoId, t.nome as trechoNome, r.nome as regiaoNome, t.indiceAtual as indice,
                   avg(a.notaCalcada) as calcada,
                   avg(a.notaAcessibilidade) as acessibilidade,
                   avg(a.notaIluminacao) as iluminacao,
                   avg(a.notaArborizacao) as arborizacao,
                   avg(a.notaTravessias) as travessias,
                   avg(a.notaMobiliario) as mobiliario,
                   count(a) as total
            from Avaliacao a join a.trecho t join t.regiao r
            where t.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or r.id = :regiaoId)
            group by t.id, t.nome, r.nome, t.indiceAtual
            """)
    List<ResumoDoTrecho> resumirTrechosAvaliados(@Param("regiaoId") UUID regiaoId);

    interface ResumoDoTrecho extends MediasPorDimensao {
        UUID getTrechoId();

        String getTrechoNome();

        String getRegiaoNome();

        java.math.BigDecimal getIndice();

        long getTotal();
    }
```

- [ ] **Step 5: Service**

Em `DashboardService.java`: adicionar imports (`br.com.perimetro.dto.HistoricoTrechoDto`, `br.com.perimetro.dto.TrechoCriticoDto`, `br.com.perimetro.entity.Avaliacao`, `br.com.perimetro.exception.TrechoNaoEncontradoException`, `br.com.perimetro.repository.AvaliacaoRepository.ResumoDoTrecho`) e os métodos:

```java
    private static final int LIMITE_PADRAO = 10;
    private static final int LIMITE_MAXIMO = 50;
    private static final int MAXIMO_DE_PONTOS = 200;

    @Transactional(readOnly = true)
    public List<TrechoCriticoDto> trechosCriticos(Dimensao dimensao, UUID regiaoId, int limite) {
        int tamanho = limite < 1 ? LIMITE_PADRAO : Math.min(limite, LIMITE_MAXIMO);
        return avaliacaoRepository.resumirTrechosAvaliados(regiaoId).stream()
                .map(resumo -> paraCritico(resumo, dimensao))
                .sorted(Comparator.comparing(TrechoCriticoDto::valor).thenComparing(TrechoCriticoDto::nome))
                .limit(tamanho)
                .toList();
    }

    private static TrechoCriticoDto paraCritico(ResumoDoTrecho resumo, Dimensao dimensao) {
        BigDecimal valor = dimensao == null
                ? resumo.getIndice()
                : BigDecimal.valueOf(dimensao.mediaDe(resumo)).setScale(2, RoundingMode.HALF_UP);
        return new TrechoCriticoDto(resumo.getTrechoId(), resumo.getTrechoNome(), resumo.getRegiaoNome(), valor,
                Classificacao.de(valor), resumo.getTotal());
    }

    @Transactional(readOnly = true)
    public HistoricoTrechoDto historico(UUID trechoId) {
        Trecho trecho = trechoRepository.findById(trechoId)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + trechoId));
        List<Avaliacao> avaliacoes = avaliacaoRepository.findByTrechoIdOrderByCriadoEmAscIdAsc(trechoId);

        double calcada = 0;
        double acessibilidade = 0;
        double iluminacao = 0;
        double arborizacao = 0;
        double travessias = 0;
        double mobiliario = 0;
        List<HistoricoTrechoDto.Ponto> pontos = new ArrayList<>();
        for (int i = 0; i < avaliacoes.size(); i++) {
            Avaliacao a = avaliacoes.get(i);
            calcada += a.getNotaCalcada();
            acessibilidade += a.getNotaAcessibilidade();
            iluminacao += a.getNotaIluminacao();
            arborizacao += a.getNotaArborizacao();
            travessias += a.getNotaTravessias();
            mobiliario += a.getNotaMobiliario();
            int n = i + 1;
            pontos.add(new HistoricoTrechoDto.Ponto(a.getCriadoEm(),
                    CalculadoraIndice.indice(calcada / n, acessibilidade / n, iluminacao / n,
                            arborizacao / n, travessias / n, mobiliario / n),
                    n));
        }
        List<HistoricoTrechoDto.Ponto> recentes = pontos.size() > MAXIMO_DE_PONTOS
                ? pontos.subList(pontos.size() - MAXIMO_DE_PONTOS, pontos.size())
                : pontos;
        return new HistoricoTrechoDto(trecho.getId(), trecho.getNome(), List.copyOf(recentes));
    }
```

- [ ] **Step 6: Controller**

Em `DashboardController.java` (imports: `HistoricoTrechoDto`, `TrechoCriticoDto`, `Dimensao`, `java.util.List`, `PathVariable`):

```java
    @GetMapping("/trechos-criticos")
    public List<TrechoCriticoDto> trechosCriticos(@RequestParam(required = false) Dimensao dimensao,
                                                  @RequestParam(required = false) UUID regiaoId,
                                                  @RequestParam(defaultValue = "10") int limite) {
        return dashboardService.trechosCriticos(dimensao, regiaoId, limite);
    }

    @GetMapping("/trechos/{trechoId}/historico")
    public HistoricoTrechoDto historico(@PathVariable UUID trechoId) {
        return dashboardService.historico(trechoId);
    }
```

- [ ] **Step 7: Rodar e ver passar; commit**

Run: `.\mvnw.cmd test -Dtest=DashboardIntegracaoTest`
Expected: PASS.

```bash
git add backend/src
git commit -m "Adiciona trechos criticos e historico de avaliacoes por trecho ao Dashboard" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

### Task 6: Ocorrências do Dashboard (com fotos, filtros e sem autor)

**Files:**
- Modify: `repository/OcorrenciaRepository.java`, `service/OcorrenciaService.java`, `controller/DashboardController.java`
- Test: `integracao/DashboardIntegracaoTest.java` (acrescentar)

**Interfaces:**
- Consumes: `OcorrenciaService` (métodos privados `montar(Page<Ocorrencia>, Map<UUID,String>)` e `pedido(int, int)`, já usados por `listarPublicasDoTrecho`), `OcorrenciaResponseDto`, `PaginaDto`.
- Produces: `OcorrenciaService#listarPublicas(UUID regiaoId, UUID categoriaId, int pagina, int tamanho): PaginaDto<OcorrenciaResponseDto>`; `GET /dashboard/ocorrencias?regiaoId=&categoriaId=&pagina=&tamanho=`.

- [ ] **Step 1: Acrescentar o teste que falha** (em `DashboardIntegracaoTest`)

```java
    @Test
    void ocorrenciasDoDashboardFiltramPorCategoriaERegiaoEOcultamOcultasEAutor() throws Exception {
        Regiao centro = regiao("Centro");
        Regiao norte = regiao("Zona Norte");
        Trecho a = trecho("Rua A", centro);
        Trecho b = trecho("Rua B", norte);
        reportar(a, 0);
        reportar(a, 1);
        reportar(b, 0);
        String oculta = reportar(a, 0);
        mockMvc.perform(patch("/api/v1/ocorrencias/{id}", oculta)
                        .header("Authorization", autorizacao(Perfil.ADMINISTRADOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"OCULTA\"}"))
                .andExpect(status().isOk());
        String cidadao = autorizacao(Perfil.CIDADAO);

        mockMvc.perform(get("/api/v1/dashboard/ocorrencias").header("Authorization", cidadao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.itens[0].autorNome").doesNotExist())
                .andExpect(jsonPath("$.itens[0].trechoNome").exists());

        mockMvc.perform(get("/api/v1/dashboard/ocorrencias").param("regiaoId", centro.getId().toString())
                        .header("Authorization", cidadao))
                .andExpect(jsonPath("$.total").value(2));

        mockMvc.perform(get("/api/v1/dashboard/ocorrencias").param("categoriaId", categoriaId(0).toString())
                        .header("Authorization", cidadao))
                .andExpect(jsonPath("$.total").value(2));

        mockMvc.perform(get("/api/v1/dashboard/ocorrencias")
                        .param("regiaoId", centro.getId().toString())
                        .param("categoriaId", categoriaId(0).toString())
                        .param("tamanho", "1")
                        .header("Authorization", cidadao))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.itens.length()").value(1));
    }
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=DashboardIntegracaoTest`
Expected: FAIL no novo teste (404).

- [ ] **Step 3: Query, service e controller**

`OcorrenciaRepository.java`:

```java
    @EntityGraph(attributePaths = {"trecho", "categoria"})
    @Query("""
            select o from Ocorrencia o
            where o.status = br.com.perimetro.entity.StatusOcorrencia.VISIVEL
              and (:regiaoId is null or o.trecho.regiao.id = :regiaoId)
              and (:categoriaId is null or o.categoria.id = :categoriaId)
            """)
    Page<Ocorrencia> buscarVisiveis(@Param("regiaoId") UUID regiaoId, @Param("categoriaId") UUID categoriaId,
                                    Pageable pageable);
```

`OcorrenciaService.java`, ao lado de `listarPublicasDoTrecho`:

```java
    @Transactional(readOnly = true)
    public PaginaDto<OcorrenciaResponseDto> listarPublicas(UUID regiaoId, UUID categoriaId, int pagina, int tamanho) {
        Page<Ocorrencia> pag = ocorrenciaRepository.buscarVisiveis(regiaoId, categoriaId, pedido(pagina, tamanho));
        return montar(pag, Map.of());
    }
```

`DashboardController.java`: injetar também `OcorrenciaService` (construtor: `DashboardController(DashboardService dashboardService, OcorrenciaService ocorrenciaService)`), imports `OcorrenciaResponseDto`, `PaginaDto`, `OcorrenciaService`:

```java
    @GetMapping("/ocorrencias")
    public PaginaDto<OcorrenciaResponseDto> ocorrencias(@RequestParam(required = false) UUID regiaoId,
                                                        @RequestParam(required = false) UUID categoriaId,
                                                        @RequestParam(defaultValue = "0") int pagina,
                                                        @RequestParam(defaultValue = "10") int tamanho) {
        return ocorrenciaService.listarPublicas(regiaoId, categoriaId, pagina, tamanho);
    }
```

(`pedido()` já limita o tamanho da página como nas outras listas; confirme ao abrir o método e, se ele não limitar, aplique o mesmo teto de 50 usado em `trechosCriticos`.)

- [ ] **Step 4: Rodar, suíte completa do backend e commit**

Run: `.\mvnw.cmd test`
Expected: PASS (suíte inteira; nenhuma regressão).

```bash
git add backend/src
git commit -m "Lista ocorrencias visiveis no Dashboard com filtro de regiao e categoria" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 4 — Frontend do Dashboard

Convenções: componentes de apresentação recebem dados por props e não chamam a API; os hooks de dados encapsulam a chamada. Textos em português; cores só por tokens e por `indiceConfig`. Cada componente tem um teste que usa só asserções simples (`toBeTruthy`, `toBeNull`, `toBe`).

### Task 7: Casca do Dashboard — service, hooks, rota protegida, filtros e indicadores

**Files:**
- Create: `services/dashboardService.js`, `config/dashboardConfig.js`, `hooks/useDadosRemotos.js`, `hooks/useIndicadores.js`, `hooks/useTrechosCriticos.js`, `hooks/useHistoricoTrecho.js`, `components/dashboard/FiltrosDashboard.jsx`, `components/dashboard/CartaoIndicador.jsx`
- Modify: `pages/Dashboard.jsx`, `App.jsx`
- Remove: `hooks/useStatusSaude.js`, `services/healthService.js`
- Test: `services/dashboardService.test.js`, `components/dashboard/FiltrosDashboard.test.jsx`, `components/dashboard/CartaoIndicador.test.jsx`, `pages/Dashboard.test.jsx`

**Interfaces:**
- Consumes: `api`, `useRegioes()` → `{ regioes, carregando, erro }`, `useCategorias()` → `{ categorias, carregando, erro }`, `DIMENSOES` (`chave: "notaCalcada"`...), `RotaProtegida`.
- Produces:
  - `buscarIndicadores({ regiaoId })`, `buscarTrechosCriticos({ regiaoId, dimensao, limite })`, `buscarOcorrenciasDoDashboard({ regiaoId, categoriaId, pagina, tamanho })`, `buscarHistoricoDoTrecho(trechoId)`.
  - `DIMENSOES_DASHBOARD = [{ enumerado: "CALCADA", campo: "calcada", rotulo: "Calçada" }, ...]`.
  - `useDadosRemotos(buscar)` → `{ dados, carregando, erro, tentarNovamente }` (o `buscar` precisa ser estável, via `useCallback`).
  - `useIndicadores(regiaoId)`, `useTrechosCriticos({ regiaoId, dimensao })`, `useHistoricoTrecho(trechoId)`, todos devolvendo o formato de `useDadosRemotos`.
  - `FiltrosDashboard({ regioes, categorias, valores, aoMudar })` com `valores = { regiaoId, dimensao, categoriaId }` e `aoMudar(campo, valor)`.
  - `CartaoIndicador({ titulo, valor, detalhe, tom })`.

- [ ] **Step 1: Escrever os testes que falham**

`frontend/src/services/dashboardService.test.js`:

```js
import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import {
  buscarHistoricoDoTrecho,
  buscarIndicadores,
  buscarOcorrenciasDoDashboard,
  buscarTrechosCriticos,
} from "./dashboardService";

vi.mock("./api", () => ({ default: { get: vi.fn() } }));

afterEach(() => vi.clearAllMocks());

describe("dashboardService", () => {
  it("indicadores envia a região só quando há uma", async () => {
    api.get.mockResolvedValue({ data: { totalTrechos: 1 } });

    const resultado = await buscarIndicadores({ regiaoId: "r1" });
    await buscarIndicadores({ regiaoId: "" });

    expect(resultado).toEqual({ totalTrechos: 1 });
    expect(api.get).toHaveBeenNthCalledWith(1, "/dashboard/indicadores", { params: { regiaoId: "r1" } });
    expect(api.get).toHaveBeenNthCalledWith(2, "/dashboard/indicadores", { params: { regiaoId: undefined } });
  });

  it("trechos críticos envia dimensão, região e limite", async () => {
    api.get.mockResolvedValue({ data: [] });

    await buscarTrechosCriticos({ regiaoId: "r1", dimensao: "ILUMINACAO", limite: 5 });

    expect(api.get).toHaveBeenCalledWith("/dashboard/trechos-criticos", {
      params: { regiaoId: "r1", dimensao: "ILUMINACAO", limite: 5 },
    });
  });

  it("ocorrências paginam e filtram", async () => {
    api.get.mockResolvedValue({ data: { itens: [], total: 0 } });

    await buscarOcorrenciasDoDashboard({ regiaoId: "r1", categoriaId: "", pagina: 2, tamanho: 10 });

    expect(api.get).toHaveBeenCalledWith("/dashboard/ocorrencias", {
      params: { regiaoId: "r1", categoriaId: undefined, pagina: 2, tamanho: 10 },
    });
  });

  it("histórico usa o id do trecho", async () => {
    api.get.mockResolvedValue({ data: { pontos: [] } });

    await buscarHistoricoDoTrecho("t1");

    expect(api.get).toHaveBeenCalledWith("/dashboard/trechos/t1/historico");
  });
});
```

`frontend/src/components/dashboard/CartaoIndicador.test.jsx`:

```jsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CartaoIndicador from "./CartaoIndicador";

afterEach(cleanup);

describe("CartaoIndicador", () => {
  it("mostra título, valor e detalhe", () => {
    render(<CartaoIndicador titulo="Trechos avaliados" valor="2 de 3" detalhe="67% do total" />);

    expect(screen.getByText("Trechos avaliados")).toBeTruthy();
    expect(screen.getByText("2 de 3")).toBeTruthy();
    expect(screen.getByText("67% do total")).toBeTruthy();
  });

  it("mostra o selo de faixa quando recebe um tom", () => {
    render(<CartaoIndicador titulo="Índice médio" valor="5,0" tom="medio" rotuloTom="Médio" />);

    expect(screen.getByText("Médio")).toBeTruthy();
  });
});
```

`frontend/src/components/dashboard/FiltrosDashboard.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FiltrosDashboard from "./FiltrosDashboard";

afterEach(cleanup);

const regioes = [{ id: "r1", nome: "Centro" }];
const categorias = [{ id: "c1", nome: "Buraco na calçada" }];

describe("FiltrosDashboard", () => {
  it("lista regiões, dimensões e categorias", () => {
    render(
      <FiltrosDashboard
        regioes={regioes}
        categorias={categorias}
        valores={{ regiaoId: "", dimensao: "", categoriaId: "" }}
        aoMudar={vi.fn()}
      />
    );

    expect(screen.getByRole("option", { name: "Centro" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Iluminação" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Buraco na calçada" })).toBeTruthy();
  });

  it("avisa qual filtro mudou", () => {
    const aoMudar = vi.fn();
    render(
      <FiltrosDashboard
        regioes={regioes}
        categorias={categorias}
        valores={{ regiaoId: "", dimensao: "", categoriaId: "" }}
        aoMudar={aoMudar}
      />
    );

    fireEvent.change(screen.getByLabelText("Região"), { target: { value: "r1" } });
    fireEvent.change(screen.getByLabelText("Dimensão do índice"), { target: { value: "ILUMINACAO" } });
    fireEvent.change(screen.getByLabelText("Categoria de ocorrência"), { target: { value: "c1" } });

    expect(aoMudar).toHaveBeenCalledWith("regiaoId", "r1");
    expect(aoMudar).toHaveBeenCalledWith("dimensao", "ILUMINACAO");
    expect(aoMudar).toHaveBeenCalledWith("categoriaId", "c1");
  });
});
```

`frontend/src/pages/Dashboard.test.jsx`:

```jsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCategorias } from "../hooks/useCategorias";
import { useIndicadores } from "../hooks/useIndicadores";
import { useRegioes } from "../hooks/useRegioes";
import Dashboard from "./Dashboard";

vi.mock("../hooks/useIndicadores", () => ({ useIndicadores: vi.fn() }));
vi.mock("../hooks/useRegioes", () => ({ useRegioes: vi.fn() }));
vi.mock("../hooks/useCategorias", () => ({ useCategorias: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const indicadores = {
  totalTrechos: 3,
  trechosAvaliados: 2,
  totalAvaliacoes: 4,
  indiceMedio: 5,
  classificacaoMedia: "MEDIO",
  distribuicao: { bom: 1, medio: 0, ruim: 1, semAvaliacao: 1 },
  mediasPorDimensao: [],
  totalOcorrencias: 2,
  ocorrenciasPorCategoria: [],
  regioes: [],
};

function preparar(sobrescrever = {}) {
  useRegioes.mockReturnValue({ regioes: [], carregando: false, erro: null });
  useCategorias.mockReturnValue({ categorias: [], carregando: false, erro: null });
  useIndicadores.mockReturnValue({
    dados: indicadores,
    carregando: false,
    erro: false,
    tentarNovamente: vi.fn(),
    ...sobrescrever,
  });
}

describe("Dashboard", () => {
  it("mostra os cartões com os totais", () => {
    preparar();

    render(<Dashboard />);

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByText("2 de 3")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
  });

  it("mostra erro com botão de tentar de novo quando os indicadores falham", () => {
    preparar({ dados: null, erro: true });

    render(<Dashboard />);

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/services/dashboardService.test.js src/components/dashboard src/pages/Dashboard.test.jsx`
Expected: FAIL (arquivos inexistentes).

- [ ] **Step 3: Service e config**

`frontend/src/services/dashboardService.js`:

```js
import api from "./api";

// Parâmetros vazios ("") viram `undefined` e não vão na URL.
const ou = (valor) => (valor === "" || valor === null ? undefined : valor);

export async function buscarIndicadores({ regiaoId } = {}) {
  return (await api.get("/dashboard/indicadores", { params: { regiaoId: ou(regiaoId) } })).data;
}

export async function buscarTrechosCriticos({ regiaoId, dimensao, limite = 10 } = {}) {
  return (
    await api.get("/dashboard/trechos-criticos", {
      params: { regiaoId: ou(regiaoId), dimensao: ou(dimensao), limite },
    })
  ).data;
}

export async function buscarOcorrenciasDoDashboard({ regiaoId, categoriaId, pagina = 0, tamanho = 10 } = {}) {
  return (
    await api.get("/dashboard/ocorrencias", {
      params: { regiaoId: ou(regiaoId), categoriaId: ou(categoriaId), pagina, tamanho },
    })
  ).data;
}

export async function buscarHistoricoDoTrecho(trechoId) {
  return (await api.get(`/dashboard/trechos/${trechoId}/historico`)).data;
}
```

`frontend/src/config/dashboardConfig.js`:

```js
import { DIMENSOES } from "./dimensoes";

// `chave` é "notaCalcada": o enum do backend é "CALCADA" e o campo das médias é "calcada".
export const DIMENSOES_DASHBOARD = DIMENSOES.map(({ chave, rotulo }) => ({
  enumerado: chave.slice(4).toUpperCase(),
  campo: chave.slice(4).toLowerCase(),
  rotulo,
}));

export function rotuloDaDimensao(enumerado) {
  return DIMENSOES_DASHBOARD.find((d) => d.enumerado === enumerado)?.rotulo ?? enumerado;
}
```

- [ ] **Step 4: Hooks**

`frontend/src/hooks/useDadosRemotos.js`:

```js
import { useEffect, useState } from "react";

// `buscar` precisa ser estável (useCallback): quando ele muda, a busca é refeita e a resposta
// da busca anterior é descartada, para um filtro lento nunca sobrescrever um mais novo.
export function useDadosRemotos(buscar) {
  const [estado, setEstado] = useState({ dados: null, carregando: true, erro: false });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setEstado((atual) => ({ ...atual, carregando: true, erro: false }));
    buscar()
      .then((dados) => {
        if (ativo) setEstado({ dados, carregando: false, erro: false });
      })
      .catch(() => {
        if (ativo) setEstado({ dados: null, carregando: false, erro: true });
      });
    return () => {
      ativo = false;
    };
  }, [buscar, tentativa]);

  return { ...estado, tentarNovamente: () => setTentativa((t) => t + 1) };
}
```

`frontend/src/hooks/useIndicadores.js`:

```js
import { useCallback } from "react";
import { buscarIndicadores } from "../services/dashboardService";
import { useDadosRemotos } from "./useDadosRemotos";

export function useIndicadores(regiaoId) {
  const buscar = useCallback(() => buscarIndicadores({ regiaoId }), [regiaoId]);
  return useDadosRemotos(buscar);
}
```

`frontend/src/hooks/useTrechosCriticos.js`:

```js
import { useCallback } from "react";
import { buscarTrechosCriticos } from "../services/dashboardService";
import { useDadosRemotos } from "./useDadosRemotos";

export function useTrechosCriticos({ regiaoId, dimensao }) {
  const buscar = useCallback(() => buscarTrechosCriticos({ regiaoId, dimensao }), [regiaoId, dimensao]);
  return useDadosRemotos(buscar);
}
```

`frontend/src/hooks/useHistoricoTrecho.js`:

```js
import { useCallback } from "react";
import { buscarHistoricoDoTrecho } from "../services/dashboardService";
import { useDadosRemotos } from "./useDadosRemotos";

// Sem trecho escolhido não há o que buscar: devolve `dados: null` sem chamar a API.
export function useHistoricoTrecho(trechoId) {
  const buscar = useCallback(
    () => (trechoId ? buscarHistoricoDoTrecho(trechoId) : Promise.resolve(null)),
    [trechoId]
  );
  return useDadosRemotos(buscar);
}
```

- [ ] **Step 5: Componentes `FiltrosDashboard` e `CartaoIndicador`**

`frontend/src/components/dashboard/CartaoIndicador.jsx`:

```jsx
import Badge from "../ui/Badge";
import Card from "../ui/Card";

export default function CartaoIndicador({ titulo, valor, detalhe, tom, rotuloTom }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-texto-mute">{titulo}</p>
      <p className="mt-1 text-3xl font-semibold text-texto">{valor}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-texto-mute">
        {tom && <Badge tom={tom}>{rotuloTom}</Badge>}
        {detalhe && <span>{detalhe}</span>}
      </div>
    </Card>
  );
}
```

`frontend/src/components/dashboard/FiltrosDashboard.jsx`:

```jsx
import { DIMENSOES_DASHBOARD } from "../../config/dashboardConfig";

const classeSelect =
  "rounded-xl border border-base-4 bg-base-1 px-3 py-2 text-sm text-texto focus:outline-none focus:ring-2 focus:ring-primary-light";

function Campo({ id, rotulo, valor, aoMudar, children }) {
  return (
    <div className="flex min-w-44 flex-1 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-texto-mute">
        {rotulo}
      </label>
      <select id={id} value={valor} onChange={(evento) => aoMudar(evento.target.value)} className={classeSelect}>
        {children}
      </select>
    </div>
  );
}

export default function FiltrosDashboard({ regioes, categorias, valores, aoMudar }) {
  return (
    <form
      aria-label="Filtros do Dashboard"
      onSubmit={(evento) => evento.preventDefault()}
      className="flex flex-wrap gap-3"
    >
      <Campo id="filtro-regiao" rotulo="Região" valor={valores.regiaoId} aoMudar={(v) => aoMudar("regiaoId", v)}>
        <option value="">Todas as regiões</option>
        {regioes.map((regiao) => (
          <option key={regiao.id} value={regiao.id}>
            {regiao.nome}
          </option>
        ))}
      </Campo>
      <Campo
        id="filtro-dimensao"
        rotulo="Dimensão do índice"
        valor={valores.dimensao}
        aoMudar={(v) => aoMudar("dimensao", v)}
      >
        <option value="">Índice geral</option>
        {DIMENSOES_DASHBOARD.map((dimensao) => (
          <option key={dimensao.enumerado} value={dimensao.enumerado}>
            {dimensao.rotulo}
          </option>
        ))}
      </Campo>
      <Campo
        id="filtro-categoria"
        rotulo="Categoria de ocorrência"
        valor={valores.categoriaId}
        aoMudar={(v) => aoMudar("categoriaId", v)}
      >
        <option value="">Todas as categorias</option>
        {categorias.map((categoria) => (
          <option key={categoria.id} value={categoria.id}>
            {categoria.nome}
          </option>
        ))}
      </Campo>
    </form>
  );
}
```

- [ ] **Step 6: Página (versão inicial: filtros + cartões; as demais seções entram nas Tarefas 8 a 10)**

`frontend/src/pages/Dashboard.jsx` (substitui o placeholder inteiro):

```jsx
import { useState } from "react";
import CartaoIndicador from "../components/dashboard/CartaoIndicador";
import FiltrosDashboard from "../components/dashboard/FiltrosDashboard";
import Button from "../components/ui/Button";
import { formatarIndice, rotuloDaClassificacao, tomDaClassificacao } from "../config/indiceConfig";
import { useCategorias } from "../hooks/useCategorias";
import { useIndicadores } from "../hooks/useIndicadores";
import { useRegioes } from "../hooks/useRegioes";

const FILTROS_INICIAIS = { regiaoId: "", dimensao: "", categoriaId: "" };

export default function Dashboard() {
  const [filtros, setFiltros] = useState(FILTROS_INICIAIS);
  const { regioes } = useRegioes();
  const { categorias } = useCategorias();
  const { dados: indicadores, carregando, erro, tentarNovamente } = useIndicadores(filtros.regiaoId);

  function mudarFiltro(campo, valor) {
    setFiltros((atuais) => ({ ...atuais, [campo]: valor }));
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12">
      <header>
        <h1 className="text-2xl font-semibold text-texto">Dashboard</h1>
        <p className="mt-1 text-sm text-texto-mute">
          Indicadores do Índice de Caminhabilidade a partir das avaliações e dos problemas reportados.
        </p>
      </header>

      <FiltrosDashboard regioes={regioes} categorias={categorias} valores={filtros} aoMudar={mudarFiltro} />

      {erro && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os indicadores.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {carregando && !indicadores && <p className="text-sm text-texto-mute">Carregando indicadores...</p>}

      {indicadores && (
        <section aria-label="Resumo" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CartaoIndicador
            titulo="Índice médio"
            valor={formatarIndice(indicadores.indiceMedio)}
            tom={tomDaClassificacao(indicadores.classificacaoMedia)}
            rotuloTom={rotuloDaClassificacao(indicadores.classificacaoMedia)}
            detalhe="média dos trechos avaliados"
          />
          <CartaoIndicador
            titulo="Trechos avaliados"
            valor={`${indicadores.trechosAvaliados} de ${indicadores.totalTrechos}`}
          />
          <CartaoIndicador titulo="Avaliações" valor={String(indicadores.totalAvaliacoes)} />
          <CartaoIndicador titulo="Problemas reportados" valor={String(indicadores.totalOcorrencias)} />
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 7: Rota protegida e remoção do placeholder de saúde**

Em `App.jsx`: remover `<Route path="dashboard" element={<Dashboard />} />` do grupo público `app` e adicionar dentro de `<Route element={<RotaProtegida />}>`, ao lado de `app/perfil`:

```jsx
            <Route path="app/dashboard" element={<Dashboard />} />
```

Confirmar que `useStatusSaude`/`healthService` não são usados em mais nenhum lugar e apagá-los:

Run: `git grep -n "useStatusSaude\|healthService" -- frontend/src` (deve listar só os próprios arquivos), depois `git rm frontend/src/hooks/useStatusSaude.js frontend/src/services/healthService.js`.

- [ ] **Step 8: Rodar e ver passar; lint; commit**

Run: `npx vitest run src/services/dashboardService.test.js src/components/dashboard src/pages/Dashboard.test.jsx`, depois `npm run lint` e `npm test`.
Expected: PASS; lint só com os 3 avisos antigos.

```bash
git add frontend/src
git commit -m "Troca o placeholder do Dashboard por filtros e indicadores gerais (rota protegida)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

### Task 8: Distribuição por faixa, médias por dimensão e regiões

**Files:**
- Create: `components/dashboard/DistribuicaoFaixas.jsx`, `components/dashboard/BarrasPorItem.jsx`
- Modify: `pages/Dashboard.jsx`
- Test: `components/dashboard/DistribuicaoFaixas.test.jsx`, `components/dashboard/BarrasPorItem.test.jsx`

**Interfaces:**
- Consumes: `indicadores.distribuicao`, `indicadores.mediasPorDimensao[{dimensao, media, classificacao}]`, `indicadores.regioes[{nome, indiceMedio, classificacao, trechosAvaliados, totalTrechos}]`, `indicadores.ocorrenciasPorCategoria[{categoriaId, nome, total}]`, `corDoTrecho(classificacao)`.
- Produces: `DistribuicaoFaixas({ distribuicao })`; `BarrasPorItem({ titulo, itens, maximo })` com `itens = [{ id, rotulo, valor, texto, cor }]`.

- [ ] **Step 1: Escrever os testes que falham**

`frontend/src/components/dashboard/DistribuicaoFaixas.test.jsx`:

```jsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DistribuicaoFaixas from "./DistribuicaoFaixas";

afterEach(cleanup);

describe("DistribuicaoFaixas", () => {
  it("lista a contagem de cada faixa", () => {
    render(<DistribuicaoFaixas distribuicao={{ bom: 1, medio: 2, ruim: 3, semAvaliacao: 4 }} />);

    expect(screen.getByText("Bom: 1")).toBeTruthy();
    expect(screen.getByText("Médio: 2")).toBeTruthy();
    expect(screen.getByText("Ruim: 3")).toBeTruthy();
    expect(screen.getByText("Sem avaliações: 4")).toBeTruthy();
  });

  it("sem trechos mostra uma mensagem em vez da barra", () => {
    render(<DistribuicaoFaixas distribuicao={{ bom: 0, medio: 0, ruim: 0, semAvaliacao: 0 }} />);

    expect(screen.getByText("Nenhum trecho cadastrado neste filtro.")).toBeTruthy();
  });
});
```

`frontend/src/components/dashboard/BarrasPorItem.test.jsx`:

```jsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import BarrasPorItem from "./BarrasPorItem";

afterEach(cleanup);

const itens = [
  { id: "a", rotulo: "Calçada", valor: 5, texto: "5,0", cor: "#fbbf24" },
  { id: "b", rotulo: "Iluminação", valor: 0, texto: "sem dados", cor: "#60a5fa" },
];

describe("BarrasPorItem", () => {
  it("mostra rótulo e texto de cada item", () => {
    render(<BarrasPorItem titulo="Médias por dimensão" itens={itens} maximo={10} />);

    expect(screen.getByRole("heading", { name: "Médias por dimensão" })).toBeTruthy();
    expect(screen.getByText("Calçada")).toBeTruthy();
    expect(screen.getByText("5,0")).toBeTruthy();
    expect(screen.getByText("sem dados")).toBeTruthy();
  });

  it("a largura da barra é proporcional ao máximo", () => {
    render(<BarrasPorItem titulo="Médias" itens={itens} maximo={10} />);

    expect(screen.getByTestId("barra-a").style.width).toBe("50%");
    expect(screen.getByTestId("barra-b").style.width).toBe("0%");
  });

  it("sem itens mostra o aviso", () => {
    render(<BarrasPorItem titulo="Médias" itens={[]} maximo={10} vazio="Nada por aqui." />);

    expect(screen.getByText("Nada por aqui.")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/dashboard/DistribuicaoFaixas.test.jsx src/components/dashboard/BarrasPorItem.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Componentes**

`frontend/src/components/dashboard/BarrasPorItem.jsx`:

```jsx
import Card from "../ui/Card";

// Barras horizontais em CSS. O valor sempre aparece também em texto (não depende só da cor).
export default function BarrasPorItem({ titulo, itens, maximo, vazio = "Sem dados para este filtro." }) {
  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">{titulo}</h2>
      {itens.length === 0 ? (
        <p className="mt-3 text-sm text-texto-mute">{vazio}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {itens.map((item) => {
            const percentual = maximo > 0 ? Math.min(100, (item.valor / maximo) * 100) : 0;
            return (
              <li key={item.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-texto">{item.rotulo}</span>
                  <span className="font-medium text-texto">{item.texto}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-base-4" aria-hidden="true">
                  <div
                    data-testid={`barra-${item.id}`}
                    className="h-full rounded-full"
                    style={{ width: `${percentual}%`, backgroundColor: item.cor }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
```

`frontend/src/components/dashboard/DistribuicaoFaixas.jsx`:

```jsx
import { corDoTrecho } from "../../config/indiceConfig";
import Card from "../ui/Card";

const FAIXAS = [
  { chave: "ruim", rotulo: "Ruim", classificacao: "RUIM" },
  { chave: "medio", rotulo: "Médio", classificacao: "MEDIO" },
  { chave: "bom", rotulo: "Bom", classificacao: "BOM" },
  { chave: "semAvaliacao", rotulo: "Sem avaliações", classificacao: null },
];

export default function DistribuicaoFaixas({ distribuicao }) {
  const total = FAIXAS.reduce((soma, faixa) => soma + distribuicao[faixa.chave], 0);

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">Trechos por faixa do índice</h2>
      {total === 0 ? (
        <p className="mt-3 text-sm text-texto-mute">Nenhum trecho cadastrado neste filtro.</p>
      ) : (
        <>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-base-4" aria-hidden="true">
            {FAIXAS.map((faixa) => (
              <div
                key={faixa.chave}
                style={{
                  width: `${(distribuicao[faixa.chave] / total) * 100}%`,
                  backgroundColor: corDoTrecho(faixa.classificacao),
                }}
              />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-texto">
            {FAIXAS.map((faixa) => (
              <li key={faixa.chave} className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: corDoTrecho(faixa.classificacao) }}
                  aria-hidden="true"
                />
                <span>{`${faixa.rotulo}: ${distribuicao[faixa.chave]}`}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
```

- [ ] **Step 4: Ligar na página**

Em `Dashboard.jsx`: importar `BarrasPorItem`, `DistribuicaoFaixas`, `corDoTrecho`, `rotuloDaDimensao` (de `../config/dashboardConfig`) e, dentro do bloco `{indicadores && (...)}`, trocar o fragmento por um `<>` que contém a seção de cartões já existente **mais**:

```jsx
          <section aria-label="Distribuição e médias" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DistribuicaoFaixas distribuicao={indicadores.distribuicao} />
            <BarrasPorItem
              titulo="Média por dimensão"
              maximo={10}
              vazio="Ainda não há avaliações neste filtro."
              itens={indicadores.mediasPorDimensao
                .filter((m) => m.media !== undefined && m.media !== null)
                .map((m) => ({
                  id: m.dimensao,
                  rotulo: rotuloDaDimensao(m.dimensao),
                  valor: Number(m.media),
                  texto: formatarIndice(m.media),
                  cor: corDoTrecho(m.classificacao),
                }))}
            />
            <BarrasPorItem
              titulo="Regiões, da pior para a melhor"
              maximo={10}
              vazio="Nenhuma região com trechos neste filtro."
              itens={indicadores.regioes.map((r) => ({
                id: r.regiaoId,
                rotulo: r.nome,
                valor: r.indiceMedio === undefined || r.indiceMedio === null ? 0 : Number(r.indiceMedio),
                texto:
                  r.indiceMedio === undefined || r.indiceMedio === null
                    ? `sem avaliações (${r.totalTrechos} trechos)`
                    : `${formatarIndice(r.indiceMedio)} · ${r.trechosAvaliados} de ${r.totalTrechos} avaliados`,
                cor: corDoTrecho(r.classificacao),
              }))}
            />
            <BarrasPorItem
              titulo="Problemas reportados por categoria"
              maximo={Math.max(1, ...indicadores.ocorrenciasPorCategoria.map((c) => c.total))}
              vazio="Nenhum problema reportado neste filtro."
              itens={indicadores.ocorrenciasPorCategoria.map((c) => ({
                id: c.categoriaId,
                rotulo: c.nome,
                valor: c.total,
                texto: String(c.total),
                cor: corDoTrecho(null),
              }))}
            />
          </section>
```

(O JSON omite campos nulos — `@JsonInclude(NON_NULL)` — por isso a checagem de `undefined`/`null`.) Mantenha o cabeçalho e os cartões; só envolva os dois blocos em `<>...</>`.

- [ ] **Step 5: Rodar, lint e commit**

Run: `npx vitest run src/components/dashboard src/pages/Dashboard.test.jsx`, `npm run lint`.
Expected: PASS. (Se o teste de página reclamar de `indicadores.regioes` sem `regiaoId`, ajuste o `indicadores` do teste para incluir os campos que o componente lê.)

```bash
git add frontend/src
git commit -m "Mostra distribuicao por faixa, medias por dimensao, regioes e ocorrencias por categoria" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

### Task 9: Trechos críticos e histórico do trecho

**Files:**
- Create: `components/dashboard/TrechosCriticos.jsx`, `components/dashboard/GraficoHistorico.jsx`
- Modify: `pages/Dashboard.jsx`
- Test: `components/dashboard/TrechosCriticos.test.jsx`, `components/dashboard/GraficoHistorico.test.jsx`

**Interfaces:**
- Consumes: `useTrechosCriticos({ regiaoId, dimensao })`, `useHistoricoTrecho(trechoId)` → `{ dados: { trechoNome, pontos:[{criadoEm, indice, totalAvaliacoes}] } | null, carregando, erro, tentarNovamente }`, `rotuloDaDimensao`.
- Produces: `TrechosCriticos({ trechos, dimensao, carregando, erro, aoTentarNovamente, aoEscolher, escolhidoId })`; `GraficoHistorico({ historico, carregando, erro, aoTentarNovamente, aoFechar })`.

- [ ] **Step 1: Escrever os testes que falham**

`frontend/src/components/dashboard/TrechosCriticos.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrechosCriticos from "./TrechosCriticos";

afterEach(cleanup);

const trechos = [
  { trechoId: "t1", nome: "Rua da Aurora", regiaoNome: "Centro", valor: 2, classificacao: "RUIM", totalAvaliacoes: 3 },
  { trechoId: "t2", nome: "Rua Nova", regiaoNome: "Centro", valor: 8, classificacao: "BOM", totalAvaliacoes: 1 },
];

function renderizar(sobrescrever = {}) {
  return render(
    <TrechosCriticos
      trechos={trechos}
      dimensao=""
      carregando={false}
      erro={false}
      aoTentarNovamente={vi.fn()}
      aoEscolher={vi.fn()}
      escolhidoId={null}
      {...sobrescrever}
    />
  );
}

describe("TrechosCriticos", () => {
  it("lista os trechos do pior para o melhor, com faixa e total de avaliações", () => {
    renderizar();

    expect(screen.getByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getByText("2,0 · Ruim")).toBeTruthy();
    expect(screen.getByText(/· 3 avaliações$/)).toBeTruthy();
    expect(screen.getByText(/· 1 avaliação$/)).toBeTruthy();
  });

  it("o título indica a dimensão filtrada", () => {
    renderizar({ dimensao: "ILUMINACAO" });

    expect(screen.getByRole("heading", { name: "Trechos mais críticos em Iluminação" })).toBeTruthy();
  });

  it("escolher um trecho pede o histórico dele", () => {
    const aoEscolher = vi.fn();
    renderizar({ aoEscolher });

    fireEvent.click(screen.getAllByRole("button", { name: /Ver histórico/ })[0]);

    expect(aoEscolher).toHaveBeenCalledWith("t1");
  });

  it("sem trechos avaliados mostra o aviso", () => {
    renderizar({ trechos: [] });

    expect(screen.getByText("Nenhum trecho avaliado neste filtro.")).toBeTruthy();
  });

  it("erro oferece tentar de novo", () => {
    const aoTentarNovamente = vi.fn();
    renderizar({ trechos: null, erro: true, aoTentarNovamente });

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(aoTentarNovamente).toHaveBeenCalled();
  });
});
```

`frontend/src/components/dashboard/GraficoHistorico.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GraficoHistorico from "./GraficoHistorico";

afterEach(cleanup);

const historico = {
  trechoNome: "Rua da Aurora",
  pontos: [
    { criadoEm: "2026-11-01T10:00:00Z", indice: 2, totalAvaliacoes: 1 },
    { criadoEm: "2026-11-05T10:00:00Z", indice: 5, totalAvaliacoes: 2 },
  ],
};

function renderizar(sobrescrever = {}) {
  return render(
    <GraficoHistorico
      historico={historico}
      carregando={false}
      erro={false}
      aoTentarNovamente={vi.fn()}
      aoFechar={vi.fn()}
      {...sobrescrever}
    />
  );
}

describe("GraficoHistorico", () => {
  it("mostra o nome do trecho e uma descrição acessível do gráfico", () => {
    renderizar();

    expect(screen.getByRole("heading", { name: "Histórico: Rua da Aurora" })).toBeTruthy();
    expect(screen.getByRole("img", { name: /de 2,0 para 5,0/ })).toBeTruthy();
  });

  it("oferece a mesma informação em tabela", () => {
    renderizar();

    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByText("5,0")).toBeTruthy();
  });

  it("com um único ponto explica que ainda não há evolução", () => {
    renderizar({ historico: { trechoNome: "Rua A", pontos: [historico.pontos[0]] } });

    expect(screen.getByText(/Só há uma avaliação/)).toBeTruthy();
  });

  it("fechar chama aoFechar", () => {
    const aoFechar = vi.fn();
    renderizar({ aoFechar });

    fireEvent.click(screen.getByRole("button", { name: "Fechar histórico" }));

    expect(aoFechar).toHaveBeenCalled();
  });

  it("mostra erro com nova tentativa", () => {
    const aoTentarNovamente = vi.fn();
    renderizar({ historico: null, erro: true, aoTentarNovamente });

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(aoTentarNovamente).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/dashboard/TrechosCriticos.test.jsx src/components/dashboard/GraficoHistorico.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Componentes**

`frontend/src/components/dashboard/TrechosCriticos.jsx`:

```jsx
import { rotuloDaDimensao } from "../../config/dashboardConfig";
import { formatarIndice, rotuloDaClassificacao, tomDaClassificacao } from "../../config/indiceConfig";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";

function textoAvaliacoes(total) {
  return total === 1 ? "1 avaliação" : `${total} avaliações`;
}

export default function TrechosCriticos({ trechos, dimensao, carregando, erro, aoTentarNovamente, aoEscolher, escolhidoId }) {
  const titulo = dimensao
    ? `Trechos mais críticos em ${rotuloDaDimensao(dimensao)}`
    : "Trechos mais críticos";

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">{titulo}</h2>

      {erro && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os trechos.</span>
          <Button variante="secundario" onClick={aoTentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {carregando && !trechos && !erro && <p className="mt-3 text-sm text-texto-mute">Carregando...</p>}

      {trechos && trechos.length === 0 && (
        <p className="mt-3 text-sm text-texto-mute">Nenhum trecho avaliado neste filtro.</p>
      )}

      {trechos && trechos.length > 0 && (
        <ol className="mt-3 flex flex-col gap-3">
          {trechos.map((trecho, posicao) => (
            <li
              key={trecho.trechoId}
              className={[
                "flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3",
                trecho.trechoId === escolhidoId ? "border-primary-light" : "border-base-4",
              ].join(" ")}
            >
              <div>
                <p className="text-sm font-semibold text-texto">
                  <span className="text-texto-mute">{posicao + 1}. </span>
                  {trecho.nome}
                </p>
                <p className="text-xs text-texto-mute">
                  {trecho.regiaoNome} · {textoAvaliacoes(trecho.totalAvaliacoes)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tom={tomDaClassificacao(trecho.classificacao)}>
                  {`${formatarIndice(trecho.valor)} · ${rotuloDaClassificacao(trecho.classificacao)}`}
                </Badge>
                <Button
                  variante="secundario"
                  onClick={() => aoEscolher(trecho.trechoId)}
                  aria-label={`Ver histórico de ${trecho.nome}`}
                >
                  Ver histórico
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
```

`frontend/src/components/dashboard/GraficoHistorico.jsx`:

```jsx
import { X } from "lucide-react";
import { COR_SEM_AVALIACAO, formatarIndice } from "../../config/indiceConfig";
import Button from "../ui/Button";
import Card from "../ui/Card";

const LARGURA = 560;
const ALTURA = 200;
const MARGEM = { topo: 12, direita: 16, baixo: 24, esquerda: 32 };

function formatarData(iso) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function coordenadas(pontos) {
  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.baixo;
  return pontos.map((ponto, i) => ({
    x: MARGEM.esquerda + (pontos.length === 1 ? larguraUtil / 2 : (i / (pontos.length - 1)) * larguraUtil),
    y: MARGEM.topo + alturaUtil - (Number(ponto.indice) / 10) * alturaUtil,
  }));
}

export default function GraficoHistorico({ historico, carregando, erro, aoTentarNovamente, aoFechar }) {
  const pontos = historico?.pontos ?? [];
  const posicoes = coordenadas(pontos);
  const descricao =
    pontos.length > 1
      ? `Índice acumulado de ${formatarIndice(pontos[0].indice)} para ${formatarIndice(pontos[pontos.length - 1].indice)} em ${pontos.length} avaliações`
      : "Índice com uma única avaliação";

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-texto">
          {historico ? `Histórico: ${historico.trechoNome}` : "Histórico do trecho"}
        </h2>
        <Button variante="fantasma" onClick={aoFechar} aria-label="Fechar histórico">
          <X size={16} />
          Fechar
        </Button>
      </div>

      {erro && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar o histórico.</span>
          <Button variante="secundario" onClick={aoTentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {carregando && !historico && !erro && <p className="mt-3 text-sm text-texto-mute">Carregando...</p>}

      {historico && pontos.length === 0 && (
        <p className="mt-3 text-sm text-texto-mute">Este trecho ainda não tem avaliações.</p>
      )}

      {historico && pontos.length > 0 && (
        <>
          {pontos.length === 1 && (
            <p className="mt-3 text-sm text-texto-mute">
              Só há uma avaliação: a evolução aparece a partir da segunda.
            </p>
          )}
          <svg
            role="img"
            aria-label={descricao}
            viewBox={`0 0 ${LARGURA} ${ALTURA}`}
            className="mt-3 w-full max-w-2xl text-texto-mute"
          >
            {[0, 5, 10].map((marca) => {
              const y = MARGEM.topo + (ALTURA - MARGEM.topo - MARGEM.baixo) * (1 - marca / 10);
              return (
                <g key={marca}>
                  <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.25" />
                  <text x={MARGEM.esquerda - 6} y={y + 4} textAnchor="end" fontSize="11" fill="currentColor">
                    {marca}
                  </text>
                </g>
              );
            })}
            <polyline
              fill="none"
              stroke={COR_SEM_AVALIACAO}
              strokeWidth="2"
              points={posicoes.map((p) => `${p.x},${p.y}`).join(" ")}
            />
            {posicoes.map((p, i) => (
              <circle key={pontos[i].criadoEm + i} cx={p.x} cy={p.y} r="3.5" fill={COR_SEM_AVALIACAO} />
            ))}
          </svg>

          <table className="mt-3 w-full max-w-2xl text-left text-sm">
            <caption className="sr-only">Índice acumulado a cada avaliação</caption>
            <thead>
              <tr className="text-xs text-texto-mute">
                <th scope="col" className="py-1 pr-4 font-medium">Data</th>
                <th scope="col" className="py-1 pr-4 font-medium">Índice</th>
                <th scope="col" className="py-1 font-medium">Avaliações</th>
              </tr>
            </thead>
            <tbody>
              {pontos.map((ponto, i) => (
                <tr key={ponto.criadoEm + i} className="border-t border-base-4 text-texto">
                  <td className="py-1 pr-4">{formatarData(ponto.criadoEm)}</td>
                  <td className="py-1 pr-4">{formatarIndice(ponto.indice)}</td>
                  <td className="py-1">{ponto.totalAvaliacoes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-texto-mute">
            O índice é recalculado a cada avaliação, na ordem em que cada pessoa avaliou pela primeira vez. Quem
            reavalia substitui a própria nota: versões antigas não ficam guardadas.
          </p>
        </>
      )}
    </Card>
  );
}
```

- [ ] **Step 4: Ligar na página**

Em `Dashboard.jsx`: importar `TrechosCriticos`, `GraficoHistorico`, `useTrechosCriticos`, `useHistoricoTrecho`; adicionar o estado `const [trechoEscolhido, setTrechoEscolhido] = useState(null);`, os hooks e as duas seções (depois da `<section aria-label="Distribuição e médias">`, ainda dentro do container, fora do `indicadores &&` porque são independentes):

```jsx
  const criticos = useTrechosCriticos({ regiaoId: filtros.regiaoId, dimensao: filtros.dimensao });
  const historico = useHistoricoTrecho(trechoEscolhido);
```

```jsx
      <section aria-label="Trechos críticos" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TrechosCriticos
          trechos={criticos.dados}
          dimensao={filtros.dimensao}
          carregando={criticos.carregando}
          erro={criticos.erro}
          aoTentarNovamente={criticos.tentarNovamente}
          aoEscolher={setTrechoEscolhido}
          escolhidoId={trechoEscolhido}
        />
        {trechoEscolhido && (
          <GraficoHistorico
            historico={historico.dados}
            carregando={historico.carregando}
            erro={historico.erro}
            aoTentarNovamente={historico.tentarNovamente}
            aoFechar={() => setTrechoEscolhido(null)}
          />
        )}
      </section>
```

Ao mudar o filtro de região, o trecho escolhido pode sair da lista; em `mudarFiltro`, quando `campo === "regiaoId"`, chame também `setTrechoEscolhido(null)`.

Em `pages/Dashboard.test.jsx`, a página passa a chamar dois hooks novos: adicione os imports `useTrechosCriticos` e `useHistoricoTrecho`, os mocks `vi.mock("../hooks/useTrechosCriticos", () => ({ useTrechosCriticos: vi.fn() }));` e `vi.mock("../hooks/useHistoricoTrecho", () => ({ useHistoricoTrecho: vi.fn() }));`, e dentro de `preparar()` as linhas `useTrechosCriticos.mockReturnValue({ dados: [], carregando: false, erro: false, tentarNovamente: vi.fn() });` e `useHistoricoTrecho.mockReturnValue({ dados: null, carregando: false, erro: false, tentarNovamente: vi.fn() });`.

- [ ] **Step 5: Rodar, lint e commit**

Run: `npx vitest run src/components/dashboard src/pages/Dashboard.test.jsx`, `npm run lint`.
Expected: PASS.

```bash
git add frontend/src
git commit -m "Lista os trechos mais criticos e mostra o historico de avaliacoes do trecho" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

### Task 10: Ocorrências com fotos no Dashboard

**Files:**
- Create: `hooks/useOcorrenciasDoDashboard.js`, `components/dashboard/OcorrenciasDoDashboard.jsx`
- Modify: `pages/Dashboard.jsx`, `pages/Dashboard.test.jsx`
- Test: `hooks/useOcorrenciasDoDashboard.test.js`, `components/dashboard/OcorrenciasDoDashboard.test.jsx`

**Interfaces:**
- Consumes: `buscarOcorrenciasDoDashboard`, `FotoOcorrencia({ fotoId, categoria })` (ocorrências visíveis têm fotos públicas), resposta `{ itens:[{id, trechoNome, categoria:{nome}, descricao, fotos:[{id}], criadoEm}], total }`.
- Produces: `useOcorrenciasDoDashboard({ regiaoId, categoriaId })` → `{ itens, total, carregando, erro, temMais, carregarMais, tentarNovamente }`; `OcorrenciasDoDashboard({ regiaoId, categoriaId })`.

- [ ] **Step 1: Escrever os testes que falham**

`frontend/src/hooks/useOcorrenciasDoDashboard.test.js`:

```js
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarOcorrenciasDoDashboard } from "../services/dashboardService";
import { useOcorrenciasDoDashboard } from "./useOcorrenciasDoDashboard";

vi.mock("../services/dashboardService", () => ({ buscarOcorrenciasDoDashboard: vi.fn() }));

afterEach(() => vi.clearAllMocks());

function pagina(ids, total) {
  return { itens: ids.map((id) => ({ id })), total, pagina: 0, tamanho: 10 };
}

describe("useOcorrenciasDoDashboard", () => {
  it("carrega a primeira página e soma a próxima ao carregar mais", async () => {
    buscarOcorrenciasDoDashboard
      .mockResolvedValueOnce(pagina(["a", "b"], 3))
      .mockResolvedValueOnce(pagina(["c"], 3));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));
    await waitFor(() => expect(result.current.itens).toHaveLength(2));
    expect(result.current.temMais).toBe(true);

    await act(async () => {
      result.current.carregarMais();
    });

    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b", "c"]));
    expect(result.current.temMais).toBe(false);
    expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 1 }));
  });

  it("ao mudar o filtro recomeça da primeira página", async () => {
    buscarOcorrenciasDoDashboard.mockResolvedValue(pagina(["a"], 1));

    const { result, rerender } = renderHook((filtros) => useOcorrenciasDoDashboard(filtros), {
      initialProps: { regiaoId: "", categoriaId: "" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    rerender({ regiaoId: "r1", categoriaId: "" });

    await waitFor(() =>
      expect(buscarOcorrenciasDoDashboard).toHaveBeenLastCalledWith(
        expect.objectContaining({ regiaoId: "r1", pagina: 0 })
      )
    );
  });

  it("sinaliza erro", async () => {
    buscarOcorrenciasDoDashboard.mockRejectedValue(new Error("falhou"));

    const { result } = renderHook(() => useOcorrenciasDoDashboard({ regiaoId: "", categoriaId: "" }));

    await waitFor(() => expect(result.current.erro).toBe(true));
  });
});
```

`frontend/src/components/dashboard/OcorrenciasDoDashboard.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useOcorrenciasDoDashboard } from "../../hooks/useOcorrenciasDoDashboard";
import OcorrenciasDoDashboard from "./OcorrenciasDoDashboard";

vi.mock("../../hooks/useOcorrenciasDoDashboard", () => ({ useOcorrenciasDoDashboard: vi.fn() }));
vi.mock("../../services/ocorrenciaService", () => ({ urlDaFoto: (id) => `http://api/fotos/${id}` }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const item = {
  id: "o1",
  trechoNome: "Rua da Aurora",
  categoria: { id: "c1", nome: "Calçada quebrada" },
  descricao: "Buraco perto do poste",
  fotos: [{ id: "f1" }],
  criadoEm: "2026-11-10T15:00:00Z",
};

function estado(sobrescrever = {}) {
  return {
    itens: [item],
    total: 1,
    carregando: false,
    erro: false,
    temMais: false,
    carregarMais: vi.fn(),
    tentarNovamente: vi.fn(),
    ...sobrescrever,
  };
}

describe("OcorrenciasDoDashboard", () => {
  it("mostra categoria, trecho, descrição, foto e total, sem autor", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado());

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);

    expect(screen.getByRole("heading", { name: "Problemas reportados (1)" })).toBeTruthy();
    expect(screen.getByText("Calçada quebrada")).toBeTruthy();
    expect(screen.getByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getByText("Buraco perto do poste")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ampliar foto: Calçada quebrada" })).toBeTruthy();
    expect(screen.queryByText(/autor/i)).toBeNull();
  });

  it("sem ocorrências mostra o aviso", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado({ itens: [], total: 0 }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);

    expect(screen.getByText("Nenhum problema reportado neste filtro.")).toBeTruthy();
  });

  it("carregar mais chama o hook", () => {
    const carregarMais = vi.fn();
    useOcorrenciasDoDashboard.mockReturnValue(estado({ total: 5, temMais: true, carregarMais }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);
    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(carregarMais).toHaveBeenCalled();
  });

  it("erro oferece tentar de novo", () => {
    const tentarNovamente = vi.fn();
    useOcorrenciasDoDashboard.mockReturnValue(estado({ itens: [], total: 0, erro: true, tentarNovamente }));

    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(tentarNovamente).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/hooks/useOcorrenciasDoDashboard.test.js src/components/dashboard/OcorrenciasDoDashboard.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Hook**

`frontend/src/hooks/useOcorrenciasDoDashboard.js`:

```js
import { useCallback, useEffect, useRef, useState } from "react";
import { buscarOcorrenciasDoDashboard } from "../services/dashboardService";

const TAMANHO_PAGINA = 10;

export function useOcorrenciasDoDashboard({ regiaoId, categoriaId }) {
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [proximaPagina, setProximaPagina] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  // Cada busca ganha um número; só a mais recente pode mexer no estado (filtro trocado no meio do voo).
  const geracao = useRef(0);

  const carregar = useCallback(
    (pagina) => {
      const minha = ++geracao.current;
      setCarregando(true);
      setErro(false);
      return buscarOcorrenciasDoDashboard({ regiaoId, categoriaId, pagina, tamanho: TAMANHO_PAGINA })
        .then((resposta) => {
          if (minha !== geracao.current) return;
          setItens((atuais) => (pagina === 0 ? resposta.itens : [...atuais, ...resposta.itens]));
          setTotal(resposta.total);
          setProximaPagina(pagina + 1);
        })
        .catch(() => {
          if (minha === geracao.current) setErro(true);
        })
        .finally(() => {
          if (minha === geracao.current) setCarregando(false);
        });
    },
    [regiaoId, categoriaId]
  );

  useEffect(() => {
    carregar(0);
  }, [carregar]);

  return {
    itens,
    total,
    carregando,
    erro,
    temMais: itens.length < total,
    carregarMais: () => carregar(proximaPagina),
    tentarNovamente: () => carregar(itens.length === 0 ? 0 : proximaPagina),
  };
}
```

- [ ] **Step 4: Componente**

`frontend/src/components/dashboard/OcorrenciasDoDashboard.jsx`:

```jsx
import { useOcorrenciasDoDashboard } from "../../hooks/useOcorrenciasDoDashboard";
import FotoOcorrencia from "../ocorrencia/FotoOcorrencia";
import Button from "../ui/Button";
import Card from "../ui/Card";

// Nunca exibe o autor: a API do Dashboard não o envia.
export default function OcorrenciasDoDashboard({ regiaoId, categoriaId }) {
  const { itens, total, carregando, erro, temMais, carregarMais, tentarNovamente } = useOcorrenciasDoDashboard({
    regiaoId,
    categoriaId,
  });

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">Problemas reportados ({total})</h2>

      {erro && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os problemas reportados.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {!erro && !carregando && itens.length === 0 && (
        <p className="mt-3 text-sm text-texto-mute">Nenhum problema reportado neste filtro.</p>
      )}

      {itens.length > 0 && (
        <ul className="mt-3 flex flex-col gap-3">
          {itens.map((item) => (
            <li key={item.id} className="rounded-xl border border-base-4 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-texto">{item.categoria.nome}</span>
                <span className="text-xs text-texto-mute">{new Date(item.criadoEm).toLocaleDateString("pt-BR")}</span>
              </div>
              <p className="text-xs text-texto-mute">{item.trechoNome}</p>
              {item.descricao && <p className="mt-1 text-sm text-texto">{item.descricao}</p>}
              {item.fotos?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.fotos.map((foto) => (
                    <FotoOcorrencia key={foto.id} fotoId={foto.id} categoria={item.categoria.nome} />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {carregando && itens.length > 0 && <p className="mt-3 text-sm text-texto-mute">Carregando...</p>}

      {temMais && !erro && (
        <div className="mt-3">
          <Button variante="secundario" onClick={carregarMais} disabled={carregando}>
            Carregar mais
          </Button>
        </div>
      )}
    </Card>
  );
}
```

- [ ] **Step 5: Ligar na página e ajustar o teste da página**

Em `Dashboard.jsx`: importar `OcorrenciasDoDashboard` e acrescentar, depois da seção de trechos críticos:

```jsx
      <section aria-label="Ocorrências">
        <OcorrenciasDoDashboard regiaoId={filtros.regiaoId} categoriaId={filtros.categoriaId} />
      </section>
```

Em `pages/Dashboard.test.jsx`, a página agora renderiza a lista, que chama a API: acrescente `vi.mock("../components/dashboard/OcorrenciasDoDashboard", () => ({ default: () => <div>ocorrencias</div> }));` (o teste de página não precisa exercitar a lista; ela tem teste próprio).

- [ ] **Step 6: Suíte completa, lint, build e commit**

Run: `npm test`, `npm run lint` (só os 3 avisos antigos) e `npm run build`.
Expected: tudo verde.

```bash
git add frontend/src
git commit -m "Mostra as ocorrencias com fotos no Dashboard, com filtro de regiao e categoria" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 5 — Fechamento

### Task 11: Verificação ponta a ponta, ADR-017 e Vault

**Files:** nenhum arquivo de código; notas do Vault (`c:\CLAUDE\PÉ-RÍMETRO`), sem `git push`.

- [ ] **Step 1: Suítes completas e build**

Run (em `backend/`): `.\mvnw.cmd test`. Run (em `frontend/`): `npm test`, `npm run lint`, `npm run build`.
Expected: backend verde (cerca de 200 testes), frontend verde, lint só com os 3 avisos antigos, build ok. Anotar as contagens reais para o Vault.

- [ ] **Step 2: Revisão final do ramo**

Dispatch do revisor final (modelo mais capaz) sobre `main..sprint-05`, com atenção a: regra de segurança `/dashboard/**` antes do `GET permitAll`; ausência de autor em todas as respostas do Dashboard; corretude da V10 (dedupe + recálculo) contra dados com duplicatas; condição de corrida em reavaliação simultânea (trecho travado + índice único); limitador de login (vazamento de memória, janela, IP); acessibilidade do gráfico (tabela alternativa) e filtros; ausência de dependências novas.

- [ ] **Step 3: Verificação manual no navegador (roteiro para o Tech Lead)**

Subir o backend com `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA` e o frontend (`npm run dev`, porta 5173). Conferir:
1. Sem login, abrir `/app/dashboard` leva a `/entrar` e volta ao Dashboard depois do login.
2. Como cidadão (não admin) o Dashboard abre; `/app/moderacao` continua barrado.
3. Cartões, faixas, médias por dimensão, regiões e ocorrências por categoria mudam ao escolher uma região.
4. "Dimensão do índice" reordena os trechos críticos; "Ver histórico" mostra o gráfico e a tabela.
5. "Categoria de ocorrência" filtra a lista; fotos abrem ampliadas; não aparece autor.
6. Avaliar um trecho já avaliado mostra "Você já avaliou este trecho...", vem preenchido, e a mensagem final é "Avaliação atualizada".
7. Seis senhas erradas seguidas no login mostram "Muitas tentativas de login. Tente novamente em 15 minutos."; outro e-mail continua entrando.
8. Dashboard sem nenhuma avaliação/ocorrência mostra os avisos de vazio, sem quebrar.

- [ ] **Step 4: Vault (um commit por assunto, sem push)**

Criar **ADR-017 — Dashboard para Usuários Logados, Reavaliação e Limite de Login** (status `decidida`: D16, D17, D6, R1 a R5, com o aviso de que a V10 apaga duplicatas) e adicioná-la ao `Índice de Decisões`. Atualizar, sem apagar texto antigo: `Sprint 05 - Dashboard` (escopo, fases, critérios de aceitação verificados, status), `Roadmap de Sprints`, `Status do Projeto`, `Dashboard (API)` (endpoints reais: `/dashboard/indicadores`, `/trechos-criticos`, `/ocorrencias`, `/trechos/{id}/historico`; acesso a qualquer usuário logado; divergência em relação à proposta), `Dashboard - UX` (layout implementado, filtros, tabela alternativa do gráfico, exportação fora), `Regras de Usuário` e `Segurança` (Gestor = usuário logado; limite de login e o risco de bloqueio por e-mail), `Autenticação (API)` (429 + `Retry-After`), `Avaliacoes` e `Avaliacao` (reavaliação, `substituida`, 200/201, `atualizado_em`), `Usuarios` (`GET /usuarios/me/avaliacoes/trecho/{id}`), `Regras de Avaliação`, `Scripts SQL`, `Dicionário de Dados`, `Diagrama ER`, `Códigos HTTP`, `Backlog`/`Tarefas Concluídas`, `Funcionalidades`/`CheckList do MVP`, `Casos de Uso` (UC03) e o diário do dia. Registrar o que ficou adiado (exportar relatório, Fase 5B, HTTPS, limitador distribuído).

- [ ] **Step 5: Encerramento**

Usar o skill `superpowers:finishing-a-development-branch`: apresentar as opções ao Tech Lead (merge local, PR ou manter) e **não** dar push sem pedido explícito.
