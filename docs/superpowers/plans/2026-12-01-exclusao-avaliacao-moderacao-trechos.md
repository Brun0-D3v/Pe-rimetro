# Exclusão de Avaliação, Moderação de Trechos e Limite de Criação — Plano de Implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam checkbox (`- [ ]`) para acompanhamento.

**Objetivo:** fechar os três itens de "Avaliações e trechos" que o Vault mantinha em aberto: o dono exclui a própria avaliação, o administrador modera trechos numa aba nova da Moderação e cada pessoa cria no máximo 10 trechos a cada 24 horas.

**Arquitetura:** no backend, o recálculo do índice do `AvaliacaoService` vira um método privado que também trata o trecho sem nenhuma avaliação; a moderação de trechos ganha service e controller próprios (`ModeracaoTrechoService`, `TrechoModeracaoController`), separados do CRUD; o limite fica num componente `LimiteDeTrechos`, chamado por `TrechoService.criar`, que conta pela nova coluna `trecho.criado_em` (migration V14). No frontend, a exclusão entra no `FormularioAvaliacao` e em "Minhas avaliações", com o padrão de confirmação já usado em `MinhasOcorrencias`, e a página de Moderação passa a ter as abas "Ocorrências" e "Trechos".

**Stack:** Spring Boot (Jackson 3 `tools.jackson`), Spring Security, JPA/Hibernate, Flyway, PostgreSQL, Testcontainers; React, Vite, Tailwind, Vitest + Testing Library, oxlint.

**Spec:** não há documento de design separado. As decisões foram tomadas pelo Tech Lead em 2026-12-01 nesta sessão e estão abaixo, em "Decisões". A Tarefa 6 as registra no Vault como ADR-019.

## Decisões (fonte deste plano)

- **D1 — Excluir avaliação:** só o **dono** exclui a **própria** avaliação. O registro é apagado e o índice do trecho é recalculado como média simples das avaliações restantes; sem nenhuma avaliação, `indice_atual` fica nulo e `total_avaliacoes` fica 0. O administrador **não** exclui avaliações alheias. A exclusão vale também para trecho inativo. Avaliações anônimas antigas não têm dono e não podem ser excluídas.
- **D2 — Moderação de trechos:** nova aba **Trechos** em `/app/moderacao`, só para o administrador. Lista os trechos dos mais recentes para os mais antigos (os que não têm data ficam no fim), com região, autor, data, nº de avaliações e status. O administrador **inativa/reativa** (reaproveitando o status `ATIVO`/`INATIVO`, sem perder avaliações nem ocorrências) e **renomeia**. A exclusão de trecho continua fora da interface.
- **D3 — Limite:** no máximo **10 trechos por usuário nas últimas 24 horas**, contados no banco por `trecho.criado_em`. Acima disso, `POST /api/v1/trechos` responde **`429`** com a mensagem "Você atingiu o limite de 10 trechos criados em 24 horas. Tente novamente mais tarde." O **administrador não tem limite**.

## Restrições globais

- Todo texto de interface, mensagem de erro, nome de teste e mensagem de commit em **português brasileiro**, sem acentos nas mensagens de commit (padrão do repositório: `git log --oneline`).
- Migrations Flyway: próxima versão é **V14**. Nunca editar migrations já aplicadas.
- `spring.jpa.hibernate.ddl-auto: validate`: a coluna nova precisa bater com o mapeamento JPA (`TIMESTAMPTZ` ↔ `Instant`).
- **Nunca inventar data:** os trechos anteriores à V14 ficam com `criado_em` **nulo** (a data real deles não é conhecida). Não preencher com `now()`.
- Respostas de erro seguem `ErroResponseDto(mensagem, LocalDateTime)`; o frontend lê `erro.response?.data?.mensagem`.
- Paginação: `pagina` a partir de 0, `tamanho` limitado a 50 (`TAMANHO_MAXIMO_PAGINA`), resposta `PaginaDto { itens, pagina, tamanho, total }`.
- Testes de integração estendem `IntegracaoBase` (Testcontainers; **Docker precisa estar rodando**).
- Comandos de backend em `backend/` (`./mvnw`); de frontend em `frontend/` (`npm test`, `npm run lint`, `npm run build`). O lint hoje tem 3 avisos antigos; não pode aparecer aviso novo.

## Ramo de trabalho

- [ ] Criar o ramo a partir de `main` (que hoje está 35 commits à frente de `origin/main`, já com a Sprint 06):

```bash
cd "c:/PROJETO PÉ-RÍMETRO"
git switch -c avaliacoes-e-trechos
```

## Mapa de arquivos

**Backend — criar**
- `backend/src/main/resources/db/migration/V14__adiciona_criado_em_ao_trecho.sql`: coluna `criado_em` e índice `(criado_por_id, criado_em)`.
- `backend/src/main/java/br/com/perimetro/service/LimiteDeTrechos.java`: regra D3.
- `backend/src/main/java/br/com/perimetro/exception/LimiteTrechosException.java`: vira `429`.
- `backend/src/main/java/br/com/perimetro/service/ModeracaoTrechoService.java`: listar e moderar (D2).
- `backend/src/main/java/br/com/perimetro/controller/TrechoModeracaoController.java`: `GET /trechos/moderacao` e `PATCH /trechos/{id}`.
- `backend/src/main/java/br/com/perimetro/dto/TrechoModeracaoDto.java` e `dto/AlterarTrechoRequestDto.java`.
- Testes: `integracao/ExcluirAvaliacaoIntegracaoTest.java`, `integracao/LimiteTrechosIntegracaoTest.java`, `integracao/TrechoModeracaoIntegracaoTest.java`.

**Backend — modificar**
- `entity/Trecho.java` (campo `criadoEm`), `repository/TrechoRepository.java` (contagem e consulta de moderação), `service/AvaliacaoService.java` (`excluirMinha` + recálculo), `service/TrechoService.java` (chama o limite), `controller/UsuarioController.java` (`DELETE /me/avaliacoes/trecho/{trechoId}`), `config/SegurancaConfig.java` (GET de moderação só do admin), `exception/GlobalExceptionHandler.java` (`429`), `test/.../service/TrechoServiceTest.java` (novo parâmetro do construtor).

**Frontend — criar**
- `src/hooks/useModeracaoTrechos.js`, `src/components/moderacao/ListaModeracaoTrechos.jsx` e testes, `src/pages/Moderacao.test.jsx`.

**Frontend — modificar**
- `src/services/avaliacaoService.js`, `src/services/trechoService.js`, `src/components/mapa/FormularioAvaliacao.jsx`, `src/components/mapa/PainelDetalheTrecho.jsx`, `src/hooks/useMinhasAvaliacoes.js`, `src/components/perfil/MinhasAvaliacoes.jsx`, `src/pages/Moderacao.jsx` e os testes correspondentes.

---

### Tarefa 1: Backend: o dono exclui a própria avaliação (D1)

**Arquivos:**
- Modificar: `backend/src/main/java/br/com/perimetro/service/AvaliacaoService.java`
- Modificar: `backend/src/main/java/br/com/perimetro/controller/UsuarioController.java`
- Criar: `backend/src/test/java/br/com/perimetro/integracao/ExcluirAvaliacaoIntegracaoTest.java`

**Interfaces:**
- Produz: `DELETE /api/v1/usuarios/me/avaliacoes/trecho/{trechoId}` → `200` com `TrechoResponseDto` (o trecho com índice recalculado); `404` se a pessoa não avaliou o trecho ou o trecho não existe; `401` sem login.
- Produz: `AvaliacaoService.excluirMinha(UUID trechoId, UUID usuarioId): TrechoResponseDto`.

A rota fica em `/usuarios/me/...` (e não em `/trechos/...`) porque `SegurancaConfig` restringe `"/api/v1/trechos/**"` ao administrador, enquanto `"/api/v1/usuarios/**"` só exige login. Ela também espelha o `GET` que já existe na mesma rota.

- [ ] **Passo 1: Escrever o teste de integração que falha**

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExcluirAvaliacaoIntegracaoTest extends IntegracaoBase {

    private static final String ROTA = "/api/v1/usuarios/me/avaliacoes/trecho/{id}";

    private Trecho novoTrecho(AtivoInativo status) {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        return trechoRepository.save(new Trecho(
                "Rua da Aurora", List.of(new PontoDto(-8.06, -34.87)), -8.06, -34.87, status, regiao));
    }

    private static String corpo(int nota) {
        return "{\"notaCalcada\":" + nota + ",\"notaAcessibilidade\":" + nota + ",\"notaIluminacao\":" + nota
                + ",\"notaArborizacao\":" + nota + ",\"notaTravessias\":" + nota + ",\"notaMobiliario\":" + nota + "}";
    }

    private void avaliar(Trecho trecho, String autorizacao, int nota) throws Exception {
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", autorizacao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(nota)))
                .andExpect(status().isCreated());
    }

    @Test
    void donoExcluiAPropriaAvaliacaoEOIndiceEhRecalculado() throws Exception {
        Trecho trecho = novoTrecho(AtivoInativo.ATIVO);
        String ana = autorizacao(Perfil.CIDADAO);
        avaliar(trecho, ana, 4);
        avaliar(trecho, autorizacao(Perfil.CIDADAO), 8);

        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(trecho.getId().toString()))
                .andExpect(jsonPath("$.totalAvaliacoes").value(1))
                .andExpect(jsonPath("$.indiceAtual").value(8.0));

        assertThat(avaliacaoRepository.count()).isEqualTo(1);
        Trecho atualizado = trechoRepository.findById(trecho.getId()).orElseThrow();
        assertThat(atualizado.getIndiceAtual()).isEqualByComparingTo("8.00");
        assertThat(atualizado.getTotalAvaliacoes()).isEqualTo(1);
    }

    @Test
    void excluirAUnicaAvaliacaoDeixaOIndiceNulo() throws Exception {
        Trecho trecho = novoTrecho(AtivoInativo.ATIVO);
        String ana = autorizacao(Perfil.CIDADAO);
        avaliar(trecho, ana, 6);

        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAvaliacoes").value(0));

        Trecho atualizado = trechoRepository.findById(trecho.getId()).orElseThrow();
        assertThat(atualizado.getIndiceAtual()).isNull();
        assertThat(atualizado.getTotalAvaliacoes()).isZero();
    }

    @Test
    void naoExcluiAvaliacaoDeOutraPessoa() throws Exception {
        Trecho trecho = novoTrecho(AtivoInativo.ATIVO);
        avaliar(trecho, autorizacao(Perfil.CIDADAO), 7);

        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", autorizacao(Perfil.ADMINISTRADOR)))
                .andExpect(status().isNotFound());

        assertThat(avaliacaoRepository.count()).isEqualTo(1);
    }

    @Test
    void avaliacaoAnonimaAntigaNaoEhExcluida() throws Exception {
        Trecho trecho = novoTrecho(AtivoInativo.ATIVO);
        avaliacaoRepository.save(new Avaliacao(trecho, 2, 2, 2, 2, 2, 2));

        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());

        assertThat(avaliacaoRepository.count()).isEqualTo(1);
    }

    @Test
    void exigeLoginETrechoExistente() throws Exception {
        mockMvc.perform(delete(ROTA, UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete(ROTA, UUID.randomUUID()).header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());
    }

    @Test
    void podeExcluirEmTrechoInativo() throws Exception {
        Trecho trecho = novoTrecho(AtivoInativo.ATIVO);
        String ana = autorizacao(Perfil.CIDADAO);
        avaliar(trecho, ana, 5);
        Trecho carregado = trechoRepository.findById(trecho.getId()).orElseThrow();
        carregado.setStatus(AtivoInativo.INATIVO);
        trechoRepository.save(carregado);

        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", ana))
                .andExpect(status().isOk());

        assertThat(avaliacaoRepository.count()).isZero();
    }

    @Test
    void depoisDeExcluirAPessoaPodeAvaliarDeNovo() throws Exception {
        Trecho trecho = novoTrecho(AtivoInativo.ATIVO);
        String ana = autorizacao(Perfil.CIDADAO);
        avaliar(trecho, ana, 3);
        mockMvc.perform(delete(ROTA, trecho.getId()).header("Authorization", ana)).andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", ana)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(9)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.substituida").value(false));
    }
}
```

- [ ] **Passo 2: Rodar e confirmar que falha**

Run: `cd backend && ./mvnw -q test -Dtest=ExcluirAvaliacaoIntegracaoTest`
Esperado: FALHA. Os testes de `DELETE` recebem `405` (método não suportado), não `200`/`404`.

- [ ] **Passo 3: Implementar no `AvaliacaoService`**

Extraia o recálculo para um método privado que trata o zero (hoje `mediasPorDimensao` devolve médias nulas sem avaliações, e o desempacotamento para `double` lançaria `NullPointerException`). Substitua o bloco que começa em `// Recalcula a partir de todas as avaliações` até `trechoRepository.save(trecho);` por `recalcularIndice(trecho);` e acrescente:

```java
    /**
     * Exclui a avaliação do usuário no trecho e recalcula o índice. Só o dono exclui; avaliações
     * anônimas antigas não têm dono e por isso nunca são encontradas aqui.
     */
    @Transactional
    public TrechoResponseDto excluirMinha(UUID trechoId, UUID usuarioId) {
        sessaoUsuario.exigirUsuarioExistente(usuarioId);
        Trecho trecho = trechoRepository.buscarParaAtualizacao(trechoId)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + trechoId));
        Avaliacao avaliacao = avaliacaoRepository.findByTrechoIdAndUsuarioId(trechoId, usuarioId)
                .orElseThrow(() -> new AvaliacaoNaoEncontradaException("Você ainda não avaliou este trecho"));
        avaliacaoRepository.delete(avaliacao);
        avaliacaoRepository.flush();
        recalcularIndice(trecho);
        return TrechoResponseDto.de(trecho);
    }

    // Recalcula a partir de todas as avaliações (idempotente). Chamar com o trecho já travado.
    private void recalcularIndice(Trecho trecho) {
        int total = (int) avaliacaoRepository.countByTrechoId(trecho.getId());
        if (total == 0) {
            trecho.registrarIndice(null, 0);
        } else {
            MediasPorDimensao medias = avaliacaoRepository.mediasPorDimensao(trecho.getId());
            BigDecimal indice = CalculadoraIndice.indice(
                    medias.getCalcada(),
                    medias.getAcessibilidade(),
                    medias.getIluminacao(),
                    medias.getArborizacao(),
                    medias.getTravessias(),
                    medias.getMobiliario());
            trecho.registrarIndice(indice, total);
        }
        trechoRepository.save(trecho);
    }
```

Acrescente o import `br.com.perimetro.exception.AvaliacaoNaoEncontradaException` (a exceção já existe e já vira `404` no `GlobalExceptionHandler`).

- [ ] **Passo 4: Expor a rota no `UsuarioController`**

Injete o `AvaliacaoService` no construtor (o campo fica `private final AvaliacaoService avaliacaoService;`; o construtor passa a ser `UsuarioController(UsuarioService usuarioService, FotoPerfilService fotoPerfilService, AvaliacaoService avaliacaoService)`) e acrescente, logo depois de `minhaAvaliacaoDoTrecho`:

```java
    @DeleteMapping("/me/avaliacoes/trecho/{trechoId}")
    public TrechoResponseDto excluirMinhaAvaliacao(Authentication autenticacao, @PathVariable UUID trechoId) {
        return avaliacaoService.excluirMinha(trechoId, idDe(autenticacao));
    }
```

Imports: `br.com.perimetro.dto.TrechoResponseDto` e `br.com.perimetro.service.AvaliacaoService`. Não existe `@WebMvcTest` do `UsuarioController`, então nenhum teste de fatia precisa de mock novo.

- [ ] **Passo 5: Rodar e confirmar que passa**

Run: `cd backend && ./mvnw -q test -Dtest='ExcluirAvaliacaoIntegracaoTest,ReavaliacaoIntegracaoTest,AvaliacaoIntegracaoTest,AvaliacaoServiceTest'`
Esperado: PASSA (os testes antigos de avaliação continuam verdes, o que confirma o recálculo extraído).

- [ ] **Passo 6: Commit**

```bash
git add backend/src/main/java/br/com/perimetro/service/AvaliacaoService.java backend/src/main/java/br/com/perimetro/controller/UsuarioController.java backend/src/test/java/br/com/perimetro/integracao/ExcluirAvaliacaoIntegracaoTest.java
git commit -m "Permite ao dono excluir a propria avaliacao e recalcula o indice do trecho"
```

---

### Tarefa 2: Backend: data de criação do trecho e limite de 10 por 24 horas (D3)

**Arquivos:**
- Criar: `backend/src/main/resources/db/migration/V14__adiciona_criado_em_ao_trecho.sql`
- Modificar: `backend/src/main/java/br/com/perimetro/entity/Trecho.java`
- Modificar: `backend/src/main/java/br/com/perimetro/repository/TrechoRepository.java`
- Criar: `backend/src/main/java/br/com/perimetro/exception/LimiteTrechosException.java`
- Modificar: `backend/src/main/java/br/com/perimetro/exception/GlobalExceptionHandler.java`
- Criar: `backend/src/main/java/br/com/perimetro/service/LimiteDeTrechos.java`
- Modificar: `backend/src/main/java/br/com/perimetro/service/TrechoService.java`
- Modificar: `backend/src/test/java/br/com/perimetro/service/TrechoServiceTest.java`
- Criar: `backend/src/test/java/br/com/perimetro/integracao/LimiteTrechosIntegracaoTest.java`

**Interfaces:**
- Produz: `Trecho.getCriadoEm(): Instant` (nulo nos trechos anteriores à V14), usado pela Tarefa 3.
- Produz: `TrechoRepository.countByCriadoPorIdAndCriadoEmAfter(UUID, Instant): long`.
- Produz: `LimiteDeTrechos.exigirDentroDoLimite(UUID usuarioId): void` (lança `LimiteTrechosException`).
- Produz: `TrechoService(TrechoRepository, RegiaoRepository, SessaoUsuario, LimiteDeTrechos)`; a assinatura de `criar(dto, usuarioId)` **não muda**.

- [ ] **Passo 1: Escrever o teste de integração que falha**

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.dto.PontoDto;
import br.com.perimetro.dto.TrechoRequestDto;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LimiteTrechosIntegracaoTest extends IntegracaoBase {

    private static final List<PontoDto> GEOMETRIA = List.of(
            new PontoDto(-8.0631, -34.8711),
            new PontoDto(-8.0640, -34.8720));

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private ResultActions criar(String autorizacao, Regiao regiao) throws Exception {
        TrechoRequestDto corpo = new TrechoRequestDto(
                "Rua da Aurora", GEOMETRIA, -8.0631, -34.8711, regiao.getId(), null);
        return mockMvc.perform(post("/api/v1/trechos").header("Authorization", autorizacao)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(corpo)));
    }

    private void criarVarios(String autorizacao, Regiao regiao, int quantidade) throws Exception {
        for (int i = 0; i < quantidade; i++) {
            criar(autorizacao, regiao).andExpect(status().isCreated());
        }
    }

    @Test
    void trechoCriadoGravaADataDeCriacao() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String resposta = criar(autorizacao(Perfil.CIDADAO), regiao)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID id = UUID.fromString(objectMapper.readTree(resposta).get("id").asString());

        Trecho trecho = trechoRepository.findById(id).orElseThrow();
        assertThat(trecho.getCriadoEm()).isNotNull();
    }

    @Test
    void decimoPrimeiroTrechoEm24HorasRecebe429() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String ana = autorizacao(Perfil.CIDADAO);
        criarVarios(ana, regiao, 10);

        criar(ana, regiao)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.mensagem").value(
                        "Você atingiu o limite de 10 trechos criados em 24 horas. Tente novamente mais tarde."));

        assertThat(trechoRepository.count()).isEqualTo(10);
    }

    @Test
    void trechosComMaisDe24HorasNaoContam() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String ana = autorizacao(Perfil.CIDADAO);
        criarVarios(ana, regiao, 10);
        jdbcTemplate.update("update trecho set criado_em = now() - interval '25 hours'");

        criar(ana, regiao).andExpect(status().isCreated());
    }

    @Test
    void limiteEhPorPessoa() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        criarVarios(autorizacao(Perfil.CIDADAO), regiao, 10);

        criar(autorizacao(Perfil.CIDADAO), regiao).andExpect(status().isCreated());
    }

    @Test
    void administradorNaoTemLimite() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String admin = autorizacao(Perfil.ADMINISTRADOR);

        criarVarios(admin, regiao, 11);

        assertThat(trechoRepository.count()).isEqualTo(11);
    }
}
```

- [ ] **Passo 2: Rodar e confirmar que falha**

Run: `cd backend && ./mvnw -q test -Dtest=LimiteTrechosIntegracaoTest`
Esperado: FALHA DE COMPILAÇÃO (`getCriadoEm()` não existe em `Trecho`).

- [ ] **Passo 3: Criar a migration V14**

`backend/src/main/resources/db/migration/V14__adiciona_criado_em_ao_trecho.sql`:

```sql
-- Data de criação do trecho, usada no limite de criações por pessoa e na moderação.
-- Os trechos anteriores ficam com criado_em nulo: a data real deles não é conhecida.
ALTER TABLE trecho ADD COLUMN criado_em TIMESTAMPTZ;

CREATE INDEX idx_trecho_criado_por_criado_em ON trecho(criado_por_id, criado_em);
```

- [ ] **Passo 4: Mapear o campo em `Trecho`**

Acrescente o import `java.time.Instant`, o campo depois de `criadoPorId`, a atribuição no fim do construtor público e o getter:

```java
    // Nulo nos trechos criados antes da migration V14 (a data real não é conhecida).
    @Column(name = "criado_em", updatable = false)
    private Instant criadoEm;
```

```java
        this.regiao = regiao;
        this.criadoEm = Instant.now();
    }
```

```java
    public Instant getCriadoEm() {
        return criadoEm;
    }
```

- [ ] **Passo 5: Contagem no `TrechoRepository`**

Acrescente o import `java.time.Instant` e:

```java
    long countByCriadoPorIdAndCriadoEmAfter(UUID criadoPorId, Instant desde);
```

- [ ] **Passo 6: Exceção e tratamento `429`**

`backend/src/main/java/br/com/perimetro/exception/LimiteTrechosException.java`:

```java
package br.com.perimetro.exception;

/** Usuário atingiu o limite de trechos criados na janela de 24 horas. Responde 429. */
public class LimiteTrechosException extends RuntimeException {

    public LimiteTrechosException(String mensagem) {
        super(mensagem);
    }
}
```

No `GlobalExceptionHandler`, logo antes do handler de `MuitasTentativasException`:

```java
    @ExceptionHandler(LimiteTrechosException.class)
    public ResponseEntity<ErroResponseDto> tratarLimiteTrechos(LimiteTrechosException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(corpo);
    }
```

- [ ] **Passo 7: Componente `LimiteDeTrechos`**

```java
package br.com.perimetro.service;

import br.com.perimetro.entity.Perfil;
import br.com.perimetro.exception.LimiteTrechosException;
import br.com.perimetro.repository.TrechoRepository;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Limite de criação de trechos por pessoa (ADR-019): no máximo 10 nas últimas 24 horas,
 * contados no banco. O administrador não tem limite. Dois envios exatamente simultâneos
 * podem passar de 10 por um; risco aceito (não há trava na linha do usuário).
 */
@Component
public class LimiteDeTrechos {

    static final int MAXIMO_POR_JANELA = 10;
    static final Duration JANELA = Duration.ofHours(24);

    private final TrechoRepository trechoRepository;
    private final UsuarioRepository usuarioRepository;

    public LimiteDeTrechos(TrechoRepository trechoRepository, UsuarioRepository usuarioRepository) {
        this.trechoRepository = trechoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    public void exigirDentroDoLimite(UUID usuarioId) {
        boolean administrador = usuarioRepository.findById(usuarioId)
                .map(usuario -> usuario.getPerfil() == Perfil.ADMINISTRADOR)
                .orElse(false);
        if (administrador) {
            return;
        }
        long recentes = trechoRepository.countByCriadoPorIdAndCriadoEmAfter(usuarioId, Instant.now().minus(JANELA));
        if (recentes >= MAXIMO_POR_JANELA) {
            throw new LimiteTrechosException("Você atingiu o limite de " + MAXIMO_POR_JANELA
                    + " trechos criados em 24 horas. Tente novamente mais tarde.");
        }
    }
}
```

- [ ] **Passo 8: Chamar o limite em `TrechoService.criar`**

Novo campo `private final LimiteDeTrechos limiteDeTrechos;`, novo parâmetro no fim do construtor (`TrechoService(TrechoRepository trechoRepository, RegiaoRepository regiaoRepository, SessaoUsuario sessaoUsuario, LimiteDeTrechos limiteDeTrechos)`) e, em `criar`, logo depois de `sessaoUsuario.exigirUsuarioExistente(usuarioId);`:

```java
        limiteDeTrechos.exigirDentroDoLimite(usuarioId);
```

- [ ] **Passo 9: Ajustar o `TrechoServiceTest` ao novo construtor**

São 13 construções. Troque mecanicamente:

```bash
cd backend/src/test/java/br/com/perimetro/service
sed -i 's/mock(SessaoUsuario.class));/mock(SessaoUsuario.class), mock(LimiteDeTrechos.class));/; s/regiaoRepository, sessao);/regiaoRepository, sessao, mock(LimiteDeTrechos.class));/' TrechoServiceTest.java
grep -c "mock(LimiteDeTrechos.class)" TrechoServiceTest.java
```

Esperado: `13`. `LimiteDeTrechos` está no mesmo pacote do teste, então não precisa de import. O mock não lança nada, e os cenários atuais ficam iguais.

- [ ] **Passo 10: Rodar e confirmar que passa**

Run: `cd backend && ./mvnw -q test -Dtest='LimiteTrechosIntegracaoTest,TrechoServiceTest,TrechoIntegracaoTest,TrechoControllerTest'`
Esperado: PASSA.

- [ ] **Passo 11: Commit**

```bash
git add backend/src/main/resources/db/migration/V14__adiciona_criado_em_ao_trecho.sql backend/src/main/java/br/com/perimetro/entity/Trecho.java backend/src/main/java/br/com/perimetro/repository/TrechoRepository.java backend/src/main/java/br/com/perimetro/exception/LimiteTrechosException.java backend/src/main/java/br/com/perimetro/exception/GlobalExceptionHandler.java backend/src/main/java/br/com/perimetro/service/LimiteDeTrechos.java backend/src/main/java/br/com/perimetro/service/TrechoService.java backend/src/test/java/br/com/perimetro/service/TrechoServiceTest.java backend/src/test/java/br/com/perimetro/integracao/LimiteTrechosIntegracaoTest.java
git commit -m "Limita a criacao a 10 trechos por pessoa em 24 horas e grava a data de criacao do trecho"
```

O frontend não muda nesta tarefa: [Mapa.jsx](../../../frontend/src/pages/Mapa.jsx) já mostra `falha.response?.data?.mensagem` quando salvar o trecho falha, então a mensagem do `429` aparece no painel de novo trecho.

---

### Tarefa 3: Backend: moderação de trechos pelo administrador (D2)

**Arquivos:**
- Modificar: `backend/src/main/java/br/com/perimetro/repository/TrechoRepository.java`
- Criar: `backend/src/main/java/br/com/perimetro/dto/TrechoModeracaoDto.java`
- Criar: `backend/src/main/java/br/com/perimetro/dto/AlterarTrechoRequestDto.java`
- Criar: `backend/src/main/java/br/com/perimetro/service/ModeracaoTrechoService.java`
- Criar: `backend/src/main/java/br/com/perimetro/controller/TrechoModeracaoController.java`
- Modificar: `backend/src/main/java/br/com/perimetro/config/SegurancaConfig.java`
- Criar: `backend/src/test/java/br/com/perimetro/integracao/TrechoModeracaoIntegracaoTest.java`

**Interfaces:**
- Consome: `Trecho.getCriadoEm()` (Tarefa 2).
- Produz: `GET /api/v1/trechos/moderacao?status=ATIVO|INATIVO&pagina=0&tamanho=20` (só admin) → `PaginaDto<TrechoModeracaoDto>`.
- Produz: `PATCH /api/v1/trechos/{id}` (só admin), corpo `{ "nome"?: string, "status"?: "ATIVO"|"INATIVO" }` → `TrechoModeracaoDto`.
- `TrechoModeracaoDto` (JSON): `{ id, nome, regiaoNome, status, indiceAtual, totalAvaliacoes, criadoEm (ISO ou null), autorNome (ou null) }`.

- [ ] **Passo 1: Escrever o teste de integração que falha**

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.dto.PontoDto;
import br.com.perimetro.dto.TrechoRequestDto;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Regiao;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TrechoModeracaoIntegracaoTest extends IntegracaoBase {

    private static final List<PontoDto> GEOMETRIA = List.of(
            new PontoDto(-8.0631, -34.8711),
            new PontoDto(-8.0640, -34.8720));

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private UUID criarViaApi(String autorizacao, Regiao regiao, String nome) throws Exception {
        TrechoRequestDto corpo = new TrechoRequestDto(nome, GEOMETRIA, -8.0631, -34.8711, regiao.getId(), null);
        String resposta = mockMvc.perform(post("/api/v1/trechos").header("Authorization", autorizacao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(corpo)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asString());
    }

    private static String notas(int nota) {
        return "{\"notaCalcada\":" + nota + ",\"notaAcessibilidade\":" + nota + ",\"notaIluminacao\":" + nota
                + ",\"notaArborizacao\":" + nota + ",\"notaTravessias\":" + nota + ",\"notaMobiliario\":" + nota + "}";
    }

    @Test
    void listaEAlteracaoSaoSoDoAdministrador() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String cidadao = autorizacao(Perfil.CIDADAO);
        UUID id = criarViaApi(cidadao, regiao, "Rua da Aurora");

        mockMvc.perform(get("/api/v1/trechos/moderacao")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/trechos/moderacao").header("Authorization", cidadao))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/trechos/{id}", id).header("Authorization", cidadao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INATIVO\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void listaOsMaisRecentesPrimeiroComRegiaoEAutorEOsSemDataNoFim() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String cidadao = autorizacao(Perfil.CIDADAO);
        UUID antigo = criarViaApi(cidadao, regiao, "Rua Antiga");
        criarViaApi(cidadao, regiao, "Rua Nova");
        UUID semData = criarViaApi(cidadao, regiao, "Rua Sem Data");
        jdbcTemplate.update("update trecho set criado_em = now() - interval '2 hours' where id = ?", antigo);
        jdbcTemplate.update("update trecho set criado_em = null where id = ?", semData);

        mockMvc.perform(get("/api/v1/trechos/moderacao").header("Authorization", autorizacao(Perfil.ADMINISTRADOR)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.itens[0].nome").value("Rua Nova"))
                .andExpect(jsonPath("$.itens[1].nome").value("Rua Antiga"))
                .andExpect(jsonPath("$.itens[2].nome").value("Rua Sem Data"))
                .andExpect(jsonPath("$.itens[0].regiaoNome").value("Recife Antigo"))
                .andExpect(jsonPath("$.itens[0].autorNome").value("Usuário CIDADAO"))
                .andExpect(jsonPath("$.itens[0].status").value("ATIVO"))
                .andExpect(jsonPath("$.itens[0].totalAvaliacoes").value(0))
                .andExpect(jsonPath("$.itens[2].criadoEm").value(nullValue()));
    }

    @Test
    void filtraPorStatus() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String cidadao = autorizacao(Perfil.CIDADAO);
        UUID inativo = criarViaApi(cidadao, regiao, "Rua Fechada");
        criarViaApi(cidadao, regiao, "Rua Aberta");
        jdbcTemplate.update("update trecho set status = 'INATIVO' where id = ?", inativo);

        mockMvc.perform(get("/api/v1/trechos/moderacao").param("status", "INATIVO")
                        .header("Authorization", autorizacao(Perfil.ADMINISTRADOR)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.itens[0].nome").value("Rua Fechada"));
    }

    @Test
    void administradorInativaEReativaOTrecho() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        String cidadao = autorizacao(Perfil.CIDADAO);
        UUID id = criarViaApi(cidadao, regiao, "Rua da Aurora");
        String admin = autorizacao(Perfil.ADMINISTRADOR);

        mockMvc.perform(patch("/api/v1/trechos/{id}", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INATIVO\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INATIVO"))
                .andExpect(jsonPath("$.nome").value("Rua da Aurora"));

        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", id).header("Authorization", cidadao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(notas(5)))
                .andExpect(status().isConflict());

        mockMvc.perform(patch("/api/v1/trechos/{id}", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ATIVO\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ATIVO"));
    }

    @Test
    void administradorRenomeiaSemMudarOStatus() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        UUID id = criarViaApi(autorizacao(Perfil.CIDADAO), regiao, "rua aurora");

        mockMvc.perform(patch("/api/v1/trechos/{id}", id).header("Authorization", autorizacao(Perfil.ADMINISTRADOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"  Rua da Aurora  \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Rua da Aurora"))
                .andExpect(jsonPath("$.status").value("ATIVO"));
    }

    @Test
    void nomeEmBrancoOuTrechoInexistenteSaoRejeitados() throws Exception {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        UUID id = criarViaApi(autorizacao(Perfil.CIDADAO), regiao, "Rua da Aurora");
        String admin = autorizacao(Perfil.ADMINISTRADOR);

        mockMvc.perform(patch("/api/v1/trechos/{id}", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"   \"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/v1/trechos/{id}", UUID.randomUUID()).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INATIVO\"}"))
                .andExpect(status().isNotFound());
    }
}
```

- [ ] **Passo 2: Rodar e confirmar que falha**

Run: `cd backend && ./mvnw -q test -Dtest=TrechoModeracaoIntegracaoTest`
Esperado: FALHA. O `GET /trechos/moderacao` cai em `GET /trechos/{id}` (`400`, UUID inválido, ou `200` público) e o `PATCH` responde `405`.

- [ ] **Passo 3: Consulta de moderação no `TrechoRepository`**

Imports `org.springframework.data.domain.Page`, `org.springframework.data.domain.Pageable` e `br.com.perimetro.entity.AtivoInativo`. A ordenação fica na própria consulta (os sem data vão para o fim); por isso o `Pageable` é passado **sem** `Sort`.

```java
    @Query(value = """
            select t from Trecho t join fetch t.regiao
            where (:status is null or t.status = :status)
            order by t.criadoEm desc nulls last, t.id desc
            """,
            countQuery = """
            select count(t) from Trecho t
            where (:status is null or t.status = :status)
            """)
    Page<Trecho> buscarParaModeracao(@Param("status") AtivoInativo status, Pageable pageable);
```

- [ ] **Passo 4: DTOs**

`backend/src/main/java/br/com/perimetro/dto/TrechoModeracaoDto.java`:

```java
package br.com.perimetro.dto;

import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Trecho;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Trecho como visto na moderação. O autor aparece só pelo nome (nulo se anônimo ou conta excluída). */
public record TrechoModeracaoDto(
        UUID id,
        String nome,
        String regiaoNome,
        AtivoInativo status,
        BigDecimal indiceAtual,
        int totalAvaliacoes,
        Instant criadoEm,
        String autorNome) {

    public static TrechoModeracaoDto de(Trecho trecho, String autorNome) {
        return new TrechoModeracaoDto(
                trecho.getId(),
                trecho.getNome(),
                trecho.getRegiao().getNome(),
                trecho.getStatus(),
                trecho.getIndiceAtual(),
                trecho.getTotalAvaliacoes(),
                trecho.getCriadoEm(),
                autorNome);
    }
}
```

`backend/src/main/java/br/com/perimetro/dto/AlterarTrechoRequestDto.java`:

```java
package br.com.perimetro.dto;

import br.com.perimetro.entity.AtivoInativo;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Alteração feita pela moderação. Campo nulo = não muda. */
public record AlterarTrechoRequestDto(
        @Size(max = 150, message = "deve ter no máximo 150 caracteres")
        @Pattern(regexp = "(?s).*\\S.*", message = "não pode ficar em branco")
        String nome,
        AtivoInativo status) {
}
```

- [ ] **Passo 5: `ModeracaoTrechoService`**

```java
package br.com.perimetro.service;

import br.com.perimetro.dto.AlterarTrechoRequestDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.TrechoModeracaoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.exception.TrechoNaoEncontradoException;
import br.com.perimetro.repository.TrechoRepository;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/** Moderação de trechos pelo administrador (ADR-019): listar, inativar/reativar e renomear. */
@Service
public class ModeracaoTrechoService {

    static final int TAMANHO_MAXIMO_PAGINA = 50;

    private final TrechoRepository trechoRepository;
    private final UsuarioRepository usuarioRepository;

    public ModeracaoTrechoService(TrechoRepository trechoRepository, UsuarioRepository usuarioRepository) {
        this.trechoRepository = trechoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public PaginaDto<TrechoModeracaoDto> listar(AtivoInativo status, int pagina, int tamanho) {
        Page<Trecho> pag = trechoRepository.buscarParaModeracao(status, PageRequest.of(
                Math.max(pagina, 0),
                Math.min(Math.max(tamanho, 1), TAMANHO_MAXIMO_PAGINA)));
        Set<UUID> autores = pag.getContent().stream()
                .map(Trecho::getCriadoPorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<UUID, String> nomes = new HashMap<>();
        for (Usuario usuario : usuarioRepository.findAllById(autores)) {
            nomes.put(usuario.getId(), usuario.getNome());
        }
        return PaginaDto.de(pag, trecho -> TrechoModeracaoDto.de(trecho, nomes.get(trecho.getCriadoPorId())));
    }

    @Transactional
    public TrechoModeracaoDto moderar(UUID id, AlterarTrechoRequestDto dto) {
        // Trava a linha: uma avaliação simultânea confere o status com o trecho travado.
        Trecho trecho = trechoRepository.buscarParaAtualizacao(id)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + id));
        if (dto.nome() != null) {
            trecho.setNome(dto.nome().trim());
        }
        if (dto.status() != null) {
            trecho.setStatus(dto.status());
        }
        String autorNome = trecho.getCriadoPorId() == null
                ? null
                : usuarioRepository.findById(trecho.getCriadoPorId()).map(Usuario::getNome).orElse(null);
        return TrechoModeracaoDto.de(trecho, autorNome);
    }
}
```

- [ ] **Passo 6: `TrechoModeracaoController`**

```java
package br.com.perimetro.controller;

import br.com.perimetro.dto.AlterarTrechoRequestDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.TrechoModeracaoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.service.ModeracaoTrechoService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Rotas de moderação de trechos; só o administrador chega aqui (ver SegurancaConfig). */
@RestController
@RequestMapping("/api/v1/trechos")
public class TrechoModeracaoController {

    private final ModeracaoTrechoService moderacaoTrechoService;

    public TrechoModeracaoController(ModeracaoTrechoService moderacaoTrechoService) {
        this.moderacaoTrechoService = moderacaoTrechoService;
    }

    @GetMapping("/moderacao")
    public PaginaDto<TrechoModeracaoDto> listar(@RequestParam(required = false) AtivoInativo status,
                                                @RequestParam(defaultValue = "0") int pagina,
                                                @RequestParam(defaultValue = "20") int tamanho) {
        return moderacaoTrechoService.listar(status, pagina, tamanho);
    }

    @PatchMapping("/{id}")
    public TrechoModeracaoDto moderar(@PathVariable UUID id, @Valid @RequestBody AlterarTrechoRequestDto dto) {
        return moderacaoTrechoService.moderar(id, dto);
    }
}
```

O caminho literal `/moderacao` tem precedência sobre `/{id}` do `TrechoController`.

- [ ] **Passo 7: Proteger o `GET` de moderação em `SegurancaConfig`**

Sem isso, a regra `GET ROTAS_API permitAll` deixaria a lista pública. Insira **antes** de `.requestMatchers(HttpMethod.GET, ROTAS_API).permitAll()`:

```java
                        .requestMatchers(HttpMethod.GET, "/api/v1/trechos/moderacao").hasRole("ADMINISTRADOR")
```

O `PATCH /api/v1/trechos/*` já é coberto pela regra `"/api/v1/trechos/**"` → `ADMINISTRADOR`.

- [ ] **Passo 8: Rodar e confirmar que passa**

Run: `cd backend && ./mvnw -q test -Dtest='TrechoModeracaoIntegracaoTest,TrechoIntegracaoTest,SegurancaIntegracaoTest,TrechoControllerTest'`
Esperado: PASSA.

- [ ] **Passo 9: Commit**

```bash
git add backend/src/main/java/br/com/perimetro/repository/TrechoRepository.java backend/src/main/java/br/com/perimetro/dto/TrechoModeracaoDto.java backend/src/main/java/br/com/perimetro/dto/AlterarTrechoRequestDto.java backend/src/main/java/br/com/perimetro/service/ModeracaoTrechoService.java backend/src/main/java/br/com/perimetro/controller/TrechoModeracaoController.java backend/src/main/java/br/com/perimetro/config/SegurancaConfig.java backend/src/test/java/br/com/perimetro/integracao/TrechoModeracaoIntegracaoTest.java
git commit -m "Adiciona a moderacao de trechos: lista para o administrador, inativar, reativar e renomear"
```

---

### Tarefa 4: Frontend: excluir a própria avaliação (D1)

**Arquivos:**
- Modificar: `frontend/src/services/avaliacaoService.js`
- Modificar: `frontend/src/components/mapa/FormularioAvaliacao.jsx` e `FormularioAvaliacao.test.jsx`
- Modificar: `frontend/src/components/mapa/PainelDetalheTrecho.jsx` e `PainelDetalheTrecho.test.jsx`
- Modificar: `frontend/src/hooks/useMinhasAvaliacoes.js` e `useMinhasAvaliacoes.test.js`
- Modificar: `frontend/src/components/perfil/MinhasAvaliacoes.jsx` e `MinhasAvaliacoes.test.jsx`

**Interfaces:**
- Consome: `DELETE /usuarios/me/avaliacoes/trecho/{trechoId}` → trecho atualizado (Tarefa 1).
- Produz: `excluirMinhaAvaliacao(trechoId): Promise<Trecho>`; `aoConcluir(trecho, { excluida: true })` no `FormularioAvaliacao`; `useMinhasAvaliacoes().remover(id)`.

- [ ] **Passo 1: Testes do `FormularioAvaliacao` que falham**

No mock do topo de `FormularioAvaliacao.test.jsx`, acrescente `excluirMinhaAvaliacao: vi.fn(),` e inclua `excluirMinhaAvaliacao` no import de `../../services/avaliacaoService`. Acrescente dentro do `describe`:

```jsx
  it("sem avaliação anterior não oferece excluir", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(null);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);

    await screen.findByRole("button", { name: "Enviar avaliação" });
    expect(screen.queryByRole("button", { name: "Excluir minha avaliação" })).toBeNull();
  });

  it("excluir pede confirmação e, confirmado, repassa o trecho como excluída", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    excluirMinhaAvaliacao.mockResolvedValue({ id: "t1", indiceAtual: null, totalAvaliacoes: 0 });
    const aoConcluir = vi.fn();

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={aoConcluir} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));

    expect(screen.getByText(/O índice será recalculado sem ela/)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Manter avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() =>
      expect(aoConcluir).toHaveBeenCalledWith({ id: "t1", indiceAtual: null, totalAvaliacoes: 0 }, { excluida: true })
    );
    expect(excluirMinhaAvaliacao).toHaveBeenCalledWith("t1");
  });

  it("manter avaliação (ou Esc) fecha a confirmação sem excluir e devolve o foco", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Manter avaliação" }));

    expect(screen.queryByText(/O índice será recalculado sem ela/)).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Excluir minha avaliação" }));

    fireEvent.click(screen.getByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Manter avaliação" }), { key: "Escape" });
    expect(screen.queryByText(/O índice será recalculado sem ela/)).toBeNull();
    expect(excluirMinhaAvaliacao).not.toHaveBeenCalled();
  });

  it("falha ao excluir mostra a mensagem do servidor", async () => {
    buscarMinhaAvaliacao.mockResolvedValue(anterior);
    excluirMinhaAvaliacao.mockRejectedValue({ response: { data: { mensagem: "Você ainda não avaliou este trecho" } } });

    render(<FormularioAvaliacao trechoId="t1" aoConcluir={vi.fn()} aoCancelar={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir minha avaliação" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    expect(await screen.findByText("Você ainda não avaliou este trecho")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirmar exclusão" }).disabled).toBe(false);
  });
```

- [ ] **Passo 2: Rodar e confirmar que falha**

Run: `cd frontend && npm test -- src/components/mapa/FormularioAvaliacao.test.jsx`
Esperado: FALHA (o botão "Excluir minha avaliação" não existe).

- [ ] **Passo 3: Serviço**

Em `frontend/src/services/avaliacaoService.js`:

```js
// Exclui a avaliação da pessoa no trecho e devolve o trecho com o índice recalculado.
export async function excluirMinhaAvaliacao(trechoId) {
  const resposta = await api.delete(`/usuarios/me/avaliacoes/trecho/${trechoId}`);
  return resposta.data;
}
```

- [ ] **Passo 4: `FormularioAvaliacao`**

Troque o import de React por `import { useEffect, useRef, useState } from "react";` e o do serviço por `import { buscarMinhaAvaliacao, enviarAvaliacao, excluirMinhaAvaliacao } from "../../services/avaliacaoService";`. Logo depois dos `useState` existentes:

```jsx
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const refManter = useRef(null);
  const refBotaoExcluir = useRef(null);
  const confirmacaoAberta = useRef(false);
  const ocupado = enviando || excluindo;
  const idPergunta = `excluir-avaliacao-${trechoId}`;

  // Foco: vai para "Manter avaliação" ao abrir a confirmação e volta para "Excluir" ao fechar.
  useEffect(() => {
    if (confirmandoExclusao) {
      confirmacaoAberta.current = true;
      refManter.current?.focus();
    } else if (confirmacaoAberta.current) {
      confirmacaoAberta.current = false;
      refBotaoExcluir.current?.focus();
    }
  }, [confirmandoExclusao]);

  async function excluir() {
    setExcluindo(true);
    setErro(null);
    try {
      const trecho = await excluirMinhaAvaliacao(trechoId);
      aoConcluir(trecho, { excluida: true });
    } catch (falha) {
      setErro(falha.response?.data?.mensagem ?? "Não foi possível excluir a avaliação. Tente novamente.");
      setExcluindo(false);
    }
  }
```

Nos `disabled` dos sliders e do botão de envio, troque `enviando || carregandoAnterior` por `ocupado || carregandoAnterior`; no "Cancelar", troque `disabled={enviando}` por `disabled={ocupado}`. Entre o bloco `{erro && (...)}` e o `<div className="flex gap-2">` dos botões, insira:

```jsx
      {anterior && confirmandoExclusao && (
        <div
          role="group"
          aria-labelledby={idPergunta}
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !excluindo) setConfirmandoExclusao(false);
          }}
          className="rounded-lg bg-base-2 p-3 text-sm text-texto"
        >
          <p id={idPergunta}>Excluir sua avaliação deste trecho? O índice será recalculado sem ela.</p>
          <div className="mt-2 flex gap-2">
            <Button type="button" onClick={excluir} disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
            <Button
              type="button"
              variante="secundario"
              ref={refManter}
              onClick={() => setConfirmandoExclusao(false)}
              disabled={excluindo}
            >
              Manter avaliação
            </Button>
          </div>
        </div>
      )}
```

E, dentro do `<div className="flex gap-2">`, depois do botão "Cancelar":

```jsx
        {anterior && !confirmandoExclusao && (
          <Button
            type="button"
            variante="fantasma"
            ref={refBotaoExcluir}
            onClick={() => setConfirmandoExclusao(true)}
            disabled={ocupado}
          >
            Excluir minha avaliação
          </Button>
        )}
```

- [ ] **Passo 5: Rodar e confirmar que passa**

Run: `cd frontend && npm test -- src/components/mapa/FormularioAvaliacao.test.jsx`
Esperado: PASSA (os 3 testes antigos e os 4 novos).

- [ ] **Passo 6: Mensagem no `PainelDetalheTrecho` (teste primeiro)**

No mock de `./FormularioAvaliacao` em `PainelDetalheTrecho.test.jsx`, acrescente um terceiro botão:

```jsx
      <button onClick={() => aoConcluir({ id: "t1" }, { excluida: true })}>concluir avaliação excluída</button>
```

E o teste:

```jsx
  it("avaliação excluída confirma com a mensagem de exclusão", () => {
    montar({ autenticado: true });

    fireEvent.click(screen.getByRole("button", { name: "Avaliar este trecho" }));
    fireEvent.click(screen.getByRole("button", { name: "concluir avaliação excluída" }));

    expect(screen.getByText("Avaliação excluída.")).toBeTruthy();
    expect(screen.queryByText("Avaliação enviada. Obrigado!")).toBeNull();
  });
```

Run: `cd frontend && npm test -- src/components/mapa/PainelDetalheTrecho.test.jsx` → FALHA. Então troque `concluirAvaliacao` em `PainelDetalheTrecho.jsx` por:

```jsx
  function concluirAvaliacao(trechoAtualizado, { substituida = false, excluida = false } = {}) {
    aoAvaliado(trechoAtualizado);
    setAvaliando(false);
    if (excluida) setConfirmacao("Avaliação excluída.");
    else setConfirmacao(substituida ? "Avaliação atualizada. Obrigado!" : "Avaliação enviada. Obrigado!");
  }
```

Run de novo → PASSA. O `aoAvaliado` já substitui o trecho no mapa, então a cor e o índice são atualizados com o trecho devolvido pelo `DELETE`.

- [ ] **Passo 7: `remover` no `useMinhasAvaliacoes` (teste primeiro)**

Em `useMinhasAvaliacoes.test.js`:

```js
  it("remover tira o item da lista e desconta do total", async () => {
    buscarMinhasAvaliacoes.mockResolvedValue({ itens: [item("a"), item("b")], pagina: 0, tamanho: 20, total: 2 });
    const { result } = renderHook(() => useMinhasAvaliacoes());
    await waitFor(() => expect(result.current.carregando).toBe(false));

    act(() => result.current.remover("a"));

    expect(result.current.itens.map((i) => i.id)).toEqual(["b"]);
    expect(result.current.total).toBe(1);
  });
```

Run: `cd frontend && npm test -- src/hooks/useMinhasAvaliacoes.test.js` → FALHA. Em `useMinhasAvaliacoes.js`, antes do `return`:

```js
  // Tira da lista a avaliação excluída, sem recarregar.
  const remover = useCallback((id) => {
    setItens((atuais) => atuais.filter((a) => a.id !== id));
    setTotal((atual) => Math.max(0, atual - 1));
  }, []);
```

E acrescente `remover` ao objeto devolvido. Run → PASSA.

- [ ] **Passo 8: Excluir em "Minhas avaliações" (teste primeiro)**

Em `MinhasAvaliacoes.test.jsx`, acrescente ao topo:

```jsx
import { waitFor } from "@testing-library/react";
import { excluirMinhaAvaliacao } from "../../services/avaliacaoService";

vi.mock("../../services/avaliacaoService", () => ({ excluirMinhaAvaliacao: vi.fn() }));
```

(junte `waitFor` ao import existente de `@testing-library/react` em vez de duplicar a linha), inclua `remover: vi.fn(),` nos valores padrão de `montar` e acrescente:

```jsx
  it("excluir pede confirmação, chama a API com o trecho e remove o item", async () => {
    const remover = vi.fn();
    excluirMinhaAvaliacao.mockResolvedValue({ id: "t1" });
    montar({ itens: [avaliacao], total: 1, remover });

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(screen.getByText(/O índice do trecho será recalculado sem ela/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() => expect(remover).toHaveBeenCalledWith("a1"));
    expect(excluirMinhaAvaliacao).toHaveBeenCalledWith("t1");
  });

  it("falha ao excluir mostra o erro e mantém o item", async () => {
    const remover = vi.fn();
    excluirMinhaAvaliacao.mockRejectedValue(new Error("rede"));
    montar({ itens: [avaliacao], total: 1, remover });

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    expect(await screen.findByText("Não foi possível excluir a avaliação. Tente novamente.")).toBeTruthy();
    expect(remover).not.toHaveBeenCalled();
  });
```

Run: `cd frontend && npm test -- src/components/perfil/MinhasAvaliacoes.test.jsx` → FALHA.

- [ ] **Passo 9: Implementar em `MinhasAvaliacoes.jsx`**

Imports novos: `import { useEffect, useRef, useState } from "react";` e `import { excluirMinhaAvaliacao } from "../../services/avaliacaoService";`. Troque `ItemAvaliacao` pela versão com confirmação (mesmo padrão de `MinhasOcorrencias`):

```jsx
function ItemAvaliacao({ avaliacao, aoExcluir }) {
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState(null);
  const refBotaoExcluir = useRef(null);
  const refCancelar = useRef(null);
  const confirmacaoAberta = useRef(false);
  const idPergunta = `excluir-avaliacao-${avaliacao.id}`;

  useEffect(() => {
    if (confirmando) {
      confirmacaoAberta.current = true;
      refCancelar.current?.focus();
    } else if (confirmacaoAberta.current) {
      confirmacaoAberta.current = false;
      refBotaoExcluir.current?.focus();
    }
  }, [confirmando]);

  async function confirmarExclusao() {
    setExcluindo(true);
    setErro(null);
    try {
      await excluirMinhaAvaliacao(avaliacao.trechoId);
      aoExcluir(avaliacao.id);
    } catch (e) {
      setErro(e?.response?.data?.mensagem ?? "Não foi possível excluir a avaliação. Tente novamente.");
      setExcluindo(false);
    }
  }

  return (
    <li className="rounded-xl border border-base-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-texto">{avaliacao.trechoNome}</h3>
          <p className="text-xs text-texto-mute">Avaliado em {formatarData(avaliacao.criadoEm)}</p>
        </div>
        <Badge tom={tomDaClassificacao(avaliacao.classificacao)}>
          {formatarIndice(avaliacao.indice)} · {rotuloDaClassificacao(avaliacao.classificacao)}
        </Badge>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
        {DIMENSOES.map(({ chave, rotulo }) => (
          <div key={chave} className="flex justify-between gap-2">
            <dt className="text-texto-mute">{rotulo}</dt>
            <dd className="font-medium text-texto">{avaliacao[chave]}</dd>
          </div>
        ))}
      </dl>

      {confirmando && (
        <div
          role="group"
          aria-labelledby={idPergunta}
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !excluindo) setConfirmando(false);
          }}
          className="mt-3 rounded-lg bg-base-2 p-3 text-sm text-texto"
        >
          <p id={idPergunta}>Excluir esta avaliação? O índice do trecho será recalculado sem ela.</p>
          <div className="mt-2 flex gap-2">
            <Button type="button" onClick={confirmarExclusao} disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
            <Button
              type="button"
              variante="secundario"
              ref={refCancelar}
              onClick={() => setConfirmando(false)}
              disabled={excluindo}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {erro && (
        <p role="alert" className="mt-2 text-sm text-indice-ruim">
          {erro}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-texto-mute">
        <span>Índice atual do trecho: {formatarIndice(avaliacao.indiceAtualDoTrecho)}</span>
        <div className="flex items-center gap-3">
          <Link
            to={`/app?trecho=${encodeURIComponent(avaliacao.trechoId)}`}
            className="font-medium text-primary-light hover:underline"
          >
            Ver no mapa
          </Link>
          {!confirmando && (
            <Button type="button" variante="fantasma" ref={refBotaoExcluir} onClick={() => setConfirmando(true)}>
              Excluir
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
```

No componente principal, desestruture `remover` de `useMinhasAvaliacoes()` e passe `aoExcluir={remover}` ao `<ItemAvaliacao>`.

- [ ] **Passo 10: Rodar a suíte do frontend, o lint e o build**

Run: `cd frontend && npm test && npm run lint && npm run build`
Esperado: todos os testes PASSAM; o lint continua só com os 3 avisos antigos; o build termina sem erro.

- [ ] **Passo 11: Commit**

```bash
git add frontend/src/services/avaliacaoService.js frontend/src/components/mapa/FormularioAvaliacao.jsx frontend/src/components/mapa/FormularioAvaliacao.test.jsx frontend/src/components/mapa/PainelDetalheTrecho.jsx frontend/src/components/mapa/PainelDetalheTrecho.test.jsx frontend/src/hooks/useMinhasAvaliacoes.js frontend/src/hooks/useMinhasAvaliacoes.test.js frontend/src/components/perfil/MinhasAvaliacoes.jsx frontend/src/components/perfil/MinhasAvaliacoes.test.jsx
git commit -m "Permite excluir a propria avaliacao no formulario do mapa e em Minhas avaliacoes"
```

---

### Tarefa 5: Frontend: aba Trechos na Moderação (D2)

**Arquivos:**
- Modificar: `frontend/src/services/trechoService.js`
- Criar: `frontend/src/hooks/useModeracaoTrechos.js`
- Criar: `frontend/src/components/moderacao/ListaModeracaoTrechos.jsx` e `ListaModeracaoTrechos.test.jsx`
- Modificar: `frontend/src/pages/Moderacao.jsx`; criar `frontend/src/pages/Moderacao.test.jsx`

**Interfaces:**
- Consome: `GET /trechos/moderacao` e `PATCH /trechos/{id}` (Tarefa 3).
- Produz: `listarTrechosParaModeracao({ status, pagina, tamanho })`, `moderarTrecho(id, { nome?, status? })`.

- [ ] **Passo 1: Testes da lista que falham**

`frontend/src/components/moderacao/ListaModeracaoTrechos.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listarTrechosParaModeracao, moderarTrecho } from "../../services/trechoService";
import ListaModeracaoTrechos from "./ListaModeracaoTrechos";

vi.mock("../../services/trechoService", () => ({
  listarTrechosParaModeracao: vi.fn(),
  moderarTrecho: vi.fn(),
}));

const ativo = {
  id: "t1",
  nome: "Rua da Aurora",
  regiaoNome: "Recife Antigo",
  status: "ATIVO",
  indiceAtual: 7.25,
  totalAvaliacoes: 3,
  criadoEm: "2026-11-30T15:30:00Z",
  autorNome: "Maria Souza",
};
const inativo = { ...ativo, id: "t2", nome: "Av. Norte", status: "INATIVO", criadoEm: null, autorNome: null };

function resposta(itens, total = itens.length) {
  return { itens, pagina: 0, tamanho: 20, total };
}

describe("ListaModeracaoTrechos", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("mostra nome, região, autor, data, avaliações e status", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo, inativo]));
    render(<ListaModeracaoTrechos />);

    expect(await screen.findByText("Rua da Aurora")).toBeTruthy();
    expect(screen.getAllByText("Recife Antigo", { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText("Maria Souza", { exact: false })).toBeTruthy();
    expect(screen.getByText("Autor removido ou anônimo", { exact: false })).toBeTruthy();
    expect(screen.getByText("30/11/2026", { exact: false })).toBeTruthy();
    expect(screen.getByText("Data desconhecida", { exact: false })).toBeTruthy();
    expect(screen.getAllByText("3 avaliações", { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText("Ativo")).toBeTruthy();
    expect(screen.getByText("Inativo")).toBeTruthy();
  });

  it("filtro de status refaz a busca", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.change(screen.getByLabelText("Status do trecho"), { target: { value: "INATIVO" } });
    await waitFor(() =>
      expect(listarTrechosParaModeracao).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "INATIVO", pagina: 0 })
      )
    );
  });

  it("Inativar chama PATCH com INATIVO e atualiza o item sem recarregar", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockResolvedValue({ ...ativo, status: "INATIVO" });
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Inativar" }));

    expect(await screen.findByRole("button", { name: "Reativar" })).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t1", { status: "INATIVO" });
    expect(listarTrechosParaModeracao).toHaveBeenCalledTimes(1);
  });

  it("Renomear salva o nome sem espaços nas pontas", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockResolvedValue({ ...ativo, nome: "Rua da Aurora (trecho norte)" });
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    const campo = screen.getByLabelText("Novo nome do trecho");
    expect(document.activeElement).toBe(campo);
    fireEvent.change(campo, { target: { value: "  Rua da Aurora (trecho norte)  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar nome" }));

    expect(await screen.findByText("Rua da Aurora (trecho norte)")).toBeTruthy();
    expect(moderarTrecho).toHaveBeenCalledWith("t1", { nome: "Rua da Aurora (trecho norte)" });
  });

  it("Renomear com nome vazio não envia e Esc cancela", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    fireEvent.change(screen.getByLabelText("Novo nome do trecho"), { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Salvar nome" }).disabled).toBe(true);

    fireEvent.keyDown(screen.getByLabelText("Novo nome do trecho"), { key: "Escape" });
    expect(screen.queryByLabelText("Novo nome do trecho")).toBeNull();
    expect(moderarTrecho).not.toHaveBeenCalled();
  });

  it("erro no PATCH mostra a mensagem e reativa o botão", async () => {
    listarTrechosParaModeracao.mockResolvedValue(resposta([ativo]));
    moderarTrecho.mockRejectedValue({ response: { data: { mensagem: "Sem permissão" } } });
    render(<ListaModeracaoTrechos />);
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Inativar" }));

    expect(await screen.findByText("Sem permissão")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Inativar" }).disabled).toBe(false);
  });

  it("trata lista vazia e erro de listagem com Tentar de novo", async () => {
    listarTrechosParaModeracao.mockRejectedValueOnce(new Error("rede")).mockResolvedValueOnce(resposta([]));
    render(<ListaModeracaoTrechos />);

    fireEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Nenhum trecho encontrado.")).toBeTruthy();
  });
});
```

- [ ] **Passo 2: Rodar e confirmar que falha**

Run: `cd frontend && npm test -- src/components/moderacao/ListaModeracaoTrechos.test.jsx`
Esperado: FALHA (o módulo `./ListaModeracaoTrechos` não existe).

- [ ] **Passo 3: Serviço**

Em `frontend/src/services/trechoService.js`:

```js
export async function listarTrechosParaModeracao({ status, pagina = 0, tamanho = 20 } = {}) {
  const resposta = await api.get("/trechos/moderacao", { params: { status, pagina, tamanho } });
  return resposta.data;
}

// `alteracoes`: { nome } e/ou { status: "ATIVO" | "INATIVO" }.
export async function moderarTrecho(id, alteracoes) {
  const resposta = await api.patch(`/trechos/${id}`, alteracoes);
  return resposta.data;
}
```

- [ ] **Passo 4: Hook `useModeracaoTrechos`**

Mesmo padrão de `useModeracao` (senha contra respostas fora de ordem), sem o filtro "moderadas por mim":

```js
import { useCallback, useEffect, useRef, useState } from "react";
import { listarTrechosParaModeracao } from "../services/trechoService";

const TAMANHO_PAGINA = 20;

// `status`: undefined (todos), "ATIVO" ou "INATIVO".
export function useModeracaoTrechos() {
  const [status, setStatus] = useState(undefined);
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [proximaPagina, setProximaPagina] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  // Senha da requisição mais recente: respostas antigas são descartadas.
  const senha = useRef(0);
  const invalidar = useCallback(() => {
    senha.current += 1;
  }, []);

  useEffect(() => {
    const minha = ++senha.current;
    listarTrechosParaModeracao({ status, pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== senha.current) return;
        setItens(resposta.itens);
        setTotal(resposta.total);
        setProximaPagina(1);
      })
      .catch(() => minha === senha.current && setErro(true))
      .finally(() => minha === senha.current && setCarregando(false));
    return invalidar;
  }, [status, tentativa, invalidar]);

  const mudarStatus = useCallback((novo) => {
    setItens([]);
    setTotal(0);
    setErro(false);
    setCarregando(true);
    setStatus(novo || undefined);
  }, []);

  const carregarMais = useCallback(() => {
    const minha = ++senha.current;
    setCarregando(true);
    setErro(false);
    return listarTrechosParaModeracao({ status, pagina: proximaPagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== senha.current) return;
        setItens((atuais) => [...atuais, ...resposta.itens]);
        setTotal(resposta.total);
        setProximaPagina(proximaPagina + 1);
      })
      .catch(() => minha === senha.current && setErro(true))
      .finally(() => minha === senha.current && setCarregando(false));
  }, [status, proximaPagina]);

  const tentarNovamente = useCallback(() => {
    if (itens.length > 0) return carregarMais();
    setErro(false);
    setCarregando(true);
    setTentativa((n) => n + 1);
    return undefined;
  }, [itens.length, carregarMais]);

  // Atualiza o item no lugar (sem recarregar a lista).
  const atualizar = useCallback((id, alteracoes) => {
    setItens((atuais) => atuais.map((t) => (t.id === id ? { ...t, ...alteracoes } : t)));
  }, []);

  return {
    itens,
    total,
    status,
    carregando,
    erro,
    temMais: itens.length < total,
    mudarStatus,
    carregarMais,
    tentarNovamente,
    atualizar,
  };
}
```

- [ ] **Passo 5: Componente `ListaModeracaoTrechos`**

```jsx
import { useEffect, useRef, useState } from "react";
import { formatarIndice } from "../../config/indiceConfig";
import { useModeracaoTrechos } from "../../hooks/useModeracaoTrechos";
import { moderarTrecho } from "../../services/trechoService";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";

const classeCampo = "w-full rounded-lg border border-base-4 bg-base-2 px-3 py-2 text-sm text-texto";
const classeRotulo = "text-xs font-semibold uppercase tracking-wide text-texto-mute";

function formatarData(iso) {
  if (!iso) return "Data desconhecida";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function textoTotal(total) {
  return total === 1 ? "1 avaliação" : `${total} avaliações`;
}

function mensagemDeErro(erro, padrao) {
  return erro?.response?.data?.mensagem ?? padrao;
}

function ItemTrecho({ trecho, aoAtualizar }) {
  const [enviando, setEnviando] = useState(false);
  const [renomeando, setRenomeando] = useState(false);
  const [nome, setNome] = useState(trecho.nome);
  const [erro, setErro] = useState(null);
  const refCampo = useRef(null);
  const refBotaoRenomear = useRef(null);
  const edicaoAberta = useRef(false);
  const ativo = trecho.status === "ATIVO";
  const idCampo = `renomear-trecho-${trecho.id}`;

  useEffect(() => {
    if (renomeando) {
      edicaoAberta.current = true;
      refCampo.current?.focus();
    } else if (edicaoAberta.current) {
      edicaoAberta.current = false;
      refBotaoRenomear.current?.focus();
    }
  }, [renomeando]);

  async function enviar(alteracoes) {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      const atualizado = await moderarTrecho(trecho.id, alteracoes);
      aoAtualizar(trecho.id, { nome: atualizado.nome, status: atualizado.status });
      setRenomeando(false);
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível alterar o trecho. Tente novamente."));
    } finally {
      setEnviando(false);
    }
  }

  function abrirRenomear() {
    setNome(trecho.nome);
    setErro(null);
    setRenomeando(true);
  }

  return (
    <li className="rounded-xl border border-base-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-texto">{trecho.nome}</h3>
          <p className="text-xs text-texto-mute">
            {trecho.regiaoNome} · Criado em {formatarData(trecho.criadoEm)}
          </p>
          <p className="text-xs text-texto-mute">Autor: {trecho.autorNome ?? "Autor removido ou anônimo"}</p>
          <p className="text-xs text-texto-mute">
            {textoTotal(trecho.totalAvaliacoes)} · Índice {formatarIndice(trecho.indiceAtual)}
          </p>
        </div>
        <Badge tom={ativo ? "bom" : "ruim"}>{ativo ? "Ativo" : "Inativo"}</Badge>
      </div>

      {renomeando && (
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={(evento) => {
            evento.preventDefault();
            enviar({ nome: nome.trim() });
          }}
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !enviando) setRenomeando(false);
          }}
        >
          <label htmlFor={idCampo} className={classeRotulo}>
            Novo nome do trecho
          </label>
          <input
            id={idCampo}
            ref={refCampo}
            value={nome}
            maxLength={150}
            onChange={(e) => setNome(e.target.value)}
            disabled={enviando}
            className={classeCampo}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={enviando || nome.trim() === ""}>
              {enviando ? "Salvando..." : "Salvar nome"}
            </Button>
            <Button type="button" variante="secundario" onClick={() => setRenomeando(false)} disabled={enviando}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {erro && (
        <p role="alert" className="mt-2 text-sm text-indice-ruim">
          {erro}
        </p>
      )}

      {!renomeando && (
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" variante="fantasma" ref={refBotaoRenomear} onClick={abrirRenomear} disabled={enviando}>
            Renomear
          </Button>
          <Button
            type="button"
            variante="secundario"
            onClick={() => enviar({ status: ativo ? "INATIVO" : "ATIVO" })}
            disabled={enviando}
          >
            {ativo ? "Inativar" : "Reativar"}
          </Button>
        </div>
      )}
    </li>
  );
}

export default function ListaModeracaoTrechos() {
  const { itens, total, status, carregando, erro, temMais, mudarStatus, carregarMais, tentarNovamente, atualizar } =
    useModeracaoTrechos();

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-texto">Trechos cadastrados</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="filtro-trechos-status" className={classeRotulo}>
            Status do trecho
          </label>
          <select
            id="filtro-trechos-status"
            value={status ?? ""}
            onChange={(e) => mudarStatus(e.target.value)}
            className={`${classeCampo} w-auto`}
          >
            <option value="">Todos</option>
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
          </select>
        </div>
      </div>
      <p className="mt-1 text-sm text-texto-mute">
        Trecho inativo continua no mapa, mas não recebe avaliações nem entra no Dashboard.
      </p>

      {carregando && itens.length === 0 && !erro && <p className="mt-4 text-sm text-texto-mute">Carregando...</p>}

      {erro && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os trechos.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {!carregando && !erro && total === 0 && (
        <p className="mt-4 text-sm text-texto-mute">Nenhum trecho encontrado.</p>
      )}

      {itens.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3">
          {itens.map((trecho) => (
            <ItemTrecho key={trecho.id} trecho={trecho} aoAtualizar={atualizar} />
          ))}
        </ul>
      )}

      {temMais && !erro && (
        <div className="mt-4">
          <Button variante="secundario" onClick={carregarMais} disabled={carregando}>
            {carregando ? "Carregando..." : "Carregar mais"}
          </Button>
        </div>
      )}
    </Card>
  );
}
```

Confira em `frontend/src/config/indiceConfig.js` que `formatarIndice(null)` devolve um texto (ele já é usado com índice nulo em `MinhasAvaliacoes` e `PainelDetalheTrecho`).

- [ ] **Passo 6: Rodar e confirmar que passa**

Run: `cd frontend && npm test -- src/components/moderacao/ListaModeracaoTrechos.test.jsx`
Esperado: PASSA.

- [ ] **Passo 7: Abas na página de Moderação (teste primeiro)**

`frontend/src/pages/Moderacao.test.jsx`:

```jsx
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
```

Run: `cd frontend && npm test -- src/pages/Moderacao.test.jsx` → FALHA (não há `tab`).

- [ ] **Passo 8: Implementar as abas em `Moderacao.jsx`**

```jsx
import { useRef, useState } from "react";
import ListaModeracao from "../components/moderacao/ListaModeracao";
import ListaModeracaoTrechos from "../components/moderacao/ListaModeracaoTrechos";

const ABAS = [
  { chave: "ocorrencias", rotulo: "Ocorrências" },
  { chave: "trechos", rotulo: "Trechos" },
];

export default function Moderacao() {
  const [aba, setAba] = useState("ocorrencias");
  const refs = useRef({});

  function irPara(indice) {
    const destino = ABAS[(indice + ABAS.length) % ABAS.length];
    setAba(destino.chave);
    refs.current[destino.chave]?.focus();
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold text-texto">Moderação</h1>
      <div role="tablist" aria-label="O que moderar" className="flex gap-2 border-b border-base-4">
        {ABAS.map(({ chave, rotulo }, indice) => {
          const selecionada = aba === chave;
          return (
            <button
              key={chave}
              type="button"
              role="tab"
              id={`aba-${chave}`}
              aria-selected={selecionada}
              aria-controls={`painel-${chave}`}
              tabIndex={selecionada ? 0 : -1}
              ref={(el) => (refs.current[chave] = el)}
              onClick={() => setAba(chave)}
              onKeyDown={(evento) => {
                if (evento.key === "ArrowRight") irPara(indice + 1);
                if (evento.key === "ArrowLeft") irPara(indice - 1);
              }}
              className={[
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
                selecionada ? "border-primary-light text-texto" : "border-transparent text-texto-mute hover:text-texto",
              ].join(" ")}
            >
              {rotulo}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
        {aba === "ocorrencias" ? <ListaModeracao /> : <ListaModeracaoTrechos />}
      </div>
    </div>
  );
}
```

- [ ] **Passo 9: Rodar a suíte do frontend, o lint e o build**

Run: `cd frontend && npm test && npm run lint && npm run build`
Esperado: todos PASSAM; o lint só com os 3 avisos antigos; o build ok. O `NavegacaoModeracao.test.jsx` continua verde (a rota e o item da navbar não mudam).

- [ ] **Passo 10: Commit**

```bash
git add frontend/src/services/trechoService.js frontend/src/hooks/useModeracaoTrechos.js frontend/src/components/moderacao/ListaModeracaoTrechos.jsx frontend/src/components/moderacao/ListaModeracaoTrechos.test.jsx frontend/src/pages/Moderacao.jsx frontend/src/pages/Moderacao.test.jsx
git commit -m "Adiciona a aba Trechos na moderacao para inativar, reativar e renomear trechos"
```

---

### Tarefa 6: Verificação completa e registro no Vault

O Vault (`c:/CLAUDE/PÉ-RÍMETRO`) é um repositório separado e segue o `CLAUDE.md` dele: português, frontmatter obrigatório, wikilinks, `data_atualizacao` atualizada e `data_criacao` intocada. Leia o `CLAUDE.md` do Vault antes deste passo.

- [ ] **Passo 1: Suíte completa do backend**

Run: `cd backend && ./mvnw -q test`
Esperado: tudo verde. Anote o total de testes (antes: 255), que vai para o Status do Projeto.

- [ ] **Passo 2: Suíte completa do frontend**

Run: `cd frontend && npm test && npm run lint && npm run build`
Esperado: tudo verde (antes: 286 testes); lint só com os 3 avisos antigos; build ok. Anote o total.

- [ ] **Passo 3: Verificação manual no navegador (Tech Lead)**

Com `docker compose up -d`, backend e frontend rodando:
1. Como cidadão, avaliar um trecho, reabrir o formulário, "Excluir minha avaliação" → "Confirmar exclusão": a mensagem "Avaliação excluída." aparece e a cor do trecho muda (ou fica "sem avaliações").
2. Em Perfil → Minhas avaliações, excluir outra avaliação: o item some.
3. Criar 10 trechos e tentar o 11º: aparece a mensagem do limite.
4. Como administrador, em Moderação → Trechos: os mais recentes vêm primeiro; inativar um trecho e confirmar no mapa que ele não pode mais ser avaliado; reativar; renomear.

- [ ] **Passo 4: Criar a ADR-019 no Vault**

`12 - Decisões/ADR-019 - Exclusão de Avaliação, Moderação e Limite de Trechos.md`, a partir de `Templates/Template - ADR.md`, com `status: decidida`, `data_criacao: 2026-12-01`. Conteúdo: as decisões D1, D2 e D3 deste plano (contexto: itens "em aberto" em [[Regras de Avaliação]] e [[ADR-013 - Usuário Cadastra Trechos pelo Mapa]]; opções consideradas, que foram as apresentadas ao Tech Lead em 2026-12-01: dono/dono+admin/não permitir; aba/aba+exclusão/aba+denúncia; 10/5/sem limite). Riscos aceitos: dois envios exatamente simultâneos podem passar de 10 trechos por um; "Carregar mais" em "Minhas avaliações" pode pular um item depois de uma exclusão (paginação por *offset*); o resumo de atividade do perfil só atualiza a contagem ao recarregar a página; trechos anteriores à V14 ficam sem data e não contam no limite. Adicionar a linha na tabela de [[Índice de Decisões]].

- [ ] **Passo 5: Atualizar as notas afetadas (edições pontuais, sem reescrever)**

- [[Regras de Avaliação]]: mover "Regras de exclusão" de "O que falta definir" para uma seção "Exclusão (ADR-019)".
- [[ADR-013 - Usuário Cadastra Trechos pelo Mapa]]: na seção "Atualização", acrescentar uma linha dizendo que a moderação e o limite foram decididos na [[ADR-019 - Exclusão de Avaliação, Moderação e Limite de Trechos|ADR-019]] (sem apagar o texto antigo, REGRA 10).
- API: [[Trechos]] (`GET /trechos/moderacao`, `PATCH /trechos/{id}`, `429` no `POST`), [[Usuarios]] (`DELETE /usuarios/me/avaliacoes/trecho/{trechoId}`), [[Avaliacoes]] (link para a exclusão), [[Códigos HTTP]] (`429` também no `POST /trechos`).
- Banco: [[Scripts SQL]] (V14) e [[Modelo de Dados]] / [[Diagrama ER]] (`trecho.criado_em`, nulo nos anteriores).
- [[Backlog]]: riscar "Moderação de trechos" e "limite de criações" onde aparecem e registrar os riscos aceitos acima como pendências menores.
- [[Status do Projeto]]: em "O que está em aberto", riscar edição/exclusão de avaliações e a moderação/limite de trechos; acrescentar um marco de 2026-12-01 com os totais de testes. **Corrigir também** a frase sobre a Sprint 06: o código já tem o merge local em `main` (commit `716157b`); continuam pendentes o *push*/PR e a verificação manual.
- `Diario/2026-12-01.md` a partir de [[Template - Diário]].

- [ ] **Passo 6: Commits**

No repositório de código, se a verificação gerou ajustes, faça commit deles. No Vault:

```bash
cd "c:/CLAUDE/PÉ-RÍMETRO"
git add "12 - Decisões" "04 - Regras de Negócio" "07 - API" "06 - Banco de Dados" "10 - Tarefas" "00 - Sistema" Diario
git commit -m "Registra a ADR-019 e documenta exclusao de avaliacao, moderacao e limite de trechos"
```

O merge do ramo `avaliacoes-e-trechos` em `main` e o *push* ficam a cargo do Tech Lead (superpowers:finishing-a-development-branch).

---

## Fora do escopo (registrado, não implementado)

- Excluir trecho pela interface (D2 manteve só inativar/reativar/renomear; o `DELETE` segue só na API).
- Denúncia de trecho duplicado por cidadãos.
- Guardar versões antigas de avaliações (continua em aberto em [[Regras de Avaliação]]).
- Atualizar o resumo de atividade do perfil logo depois de excluir uma avaliação.
