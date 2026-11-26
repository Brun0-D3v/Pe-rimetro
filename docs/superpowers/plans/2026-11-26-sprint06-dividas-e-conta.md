# Sprint 06 — Dívidas Técnicas da Sprint 04 e Conta do Usuário — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quitar as 8 pendências técnicas deixadas pela revisão final da Sprint 04 e entregar a parte "Conta e privacidade" adiada (região de atuação, foto de perfil e excluir conta).

**Architecture:** No backend, efeitos fora do banco (apagar arquivo) passam a acontecer só depois do *commit* (`AposCommit`), o envio de fotos trava a linha da ocorrência (mesmo padrão do `TrechoRepository.buscarParaAtualizacao`) e a validação de imagem é extraída para `ImagemRecebida`, reaproveitada pela foto de perfil. A conta ganha dois campos (`regiao_atuacao`, `foto_arquivo`) e `DELETE /usuarios/me`, que anonimiza as contribuições pelas chaves `ON DELETE SET NULL` já existentes. No frontend, os hooks de lista ganham a mesma proteção já usada em `useOcorrenciasDoDashboard`, e o perfil ganha foto, região e exclusão de conta.

**Tech Stack:** Spring Boot 4.1.1 (Java), Spring Security (JWT), JPA/Hibernate, Flyway, Testcontainers (PostgreSQL 17, exige Docker em execução), MockMvc; React 19, react-router, axios, Tailwind, Vitest + Testing Library, oxlint.

**Spec:** Notas do Vault em `c:\CLAUDE\PÉ-RÍMETRO` (fora do repositório de código): `10 - Tarefas/Backlog.md` (seções "Pendências técnicas da revisão final da Sprint 04" e "Adiado da Sprint 04"), `04 - Regras de Negócio/Regras de Usuário.md`, `09 - Sprints/Sprint 06 - Finalização.md`. As decisões D12 e D13 e a descrição das tarefas 5B.1–5B.3 estão em `docs/superpowers/plans/2026-11-05-sprint04-autenticacao-e-ocorrencias.md` (seção "Fase 5B"). Onde houver divergência, **vale este plano** (ver "Decisões da sprint"); a divergência é corrigida no Vault na Tarefa 13.

## Decisões da sprint

| # | Decisão | Origem |
|---|---|---|
| D18 | Antes desta sprint, a Sprint 05 é fechada (Tarefa 11 do plano `2026-11-17-sprint05-dashboard-reavaliacao-rate-limit.md`). A Sprint 06 parte da `main` já com a Sprint 05. | Tech Lead, 2026-11-26 |
| D19 | Escopo: as 8 dívidas técnicas da Sprint 04 e a Fase 5B (região de atuação, foto de perfil, excluir conta). **Fora:** publicação (HTTPS, storage em nuvem, limitador distribuído), recuperar senha, editar e-mail, material de apresentação. Sem data de entrega. | Tech Lead, 2026-11-26 |
| D10′ | **Região de atuação em texto livre** (opcional, até 120 caracteres, só o dono vê). Substitui a recomendação D10 da Sprint 04 (escolher entre regiões cadastradas). | Tech Lead, 2026-11-26 |
| D12 | Excluir conta **anonimiza**: avaliações, trechos e ocorrências ficam com autor nulo (FKs `ON DELETE SET NULL`), índice intacto, foto de perfil apagada, fotos de ocorrências permanecem. Exige a senha. O último administrador não pode se excluir (409). | Tech Lead, 2026-11-26 (confirma a recomendação da Sprint 04) |
| D13 | Foto de perfil **só visível para o dono**: 1 foto, mesmas validações das fotos de ocorrência (JPEG/PNG/WebP pelo conteúdo, 5 MB); a nova substitui a antiga; aparece no perfil e na barra; iniciais quando não há foto. | Tech Lead, 2026-11-26 (confirma a recomendação da Sprint 04) |
| R6 | **Ruling:** o administrador **continua podendo** anexar foto a ocorrência oculta (comportamento atual, `FotoService.enviar`); a dívida é só a falta de teste, que esta sprint cria. Custo se errado: uma linha em `FotoService` e a inversão do teste. | Controlador |
| R7 | **Ruling:** a foto de perfil é servida só por `GET /usuarios/me/foto` (não existe rota por id). O frontend usa `fotoVersao` (o UUID do arquivo, devolvido só ao dono) como parâmetro `?v=` para trocar a imagem sem cache. | Controlador |
| R8 | **Ruling:** o token de uma conta excluída continua válido por até 2 h; serviços que gravam autor (avaliação, trecho, ocorrência) conferem se o usuário existe e respondem 401 em vez de deixar vazar um 409 de chave estrangeira. | Plano da Sprint 04 (5B.3) |
| R9 | **Ruling:** o "aviso duplicado" do Backlog não tem passos de reprodução registrados. A Tarefa 5 primeiro tenta reproduzi-lo com teste; se o teste passar, o item é fechado como "não reproduzido" e o teste fica como proteção. | Controlador |

## Global Constraints

- Todo texto, nome de teste e mensagem ao usuário em **português brasileiro**; identificadores Java/JS seguem o padrão existente (português sem acento).
- Rotas da API sob `/api/v1`. Erros devolvem `ErroResponseDto(mensagem, LocalDateTime)`; handlers novos vão em `GlobalExceptionHandler`.
- Regras de segurança: `/api/v1/usuarios/**` já é `authenticated()` em `SegurancaConfig`; nenhuma regra nova é necessária.
- DTOs novos são `record`. Controllers só delegam; regra de negócio nos services.
- Todo código novo nasce por TDD (teste falhando primeiro). Testes de integração estendem `IntegracaoBase` e exigem o Docker Desktop em execução.
- Frontend: `npm run lint` sem avisos além dos 3 já existentes; `npm test` e `npm run build` verdes. Cores só pelos tokens (`text-texto`, `text-texto-mute`, `bg-base-1..4`, `border-base-4`, `text-indice-bom|medio|ruim`, `text-primary-light`).
- Linha de base medida em 2026-11-26 no ramo `sprint-05`: backend **223** testes, frontend **253** testes, todos verdes.
- Commits em português, sem acento, no estilo do repositório (`Adiciona ...`, `Corrige ...`), terminando com a linha `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. **Nunca** `git push` sem pedido explícito, nunca commitar `backend_main.log`.
- Comandos: backend em `backend/` com `.\mvnw.cmd test` (um teste: `.\mvnw.cmd test -Dtest=NomeDaClasse`); frontend em `frontend/` com `npx vitest run <arquivo>`, `npm run lint`, `npm run build`.

## Estrutura de fases

| Fase | Entrega | Tarefas |
|---|---|---|
| 0 | Fechar a Sprint 05 e abrir o ramo `sprint-06` | 0 |
| 1 | Dívidas técnicas do backend | 1, 2, 3 |
| 2 | Dívidas técnicas do frontend | 4, 5, 6 |
| 3 | Backend da conta (região, foto, exclusão) | 7, 8, 9 |
| 4 | Frontend da conta | 10, 11, 12 |
| 5 | Fechamento: verificação, ADR-018, Vault | 13 |

As fases 1–2 e 3–4 são independentes entre si; recomenda-se terminar a Fase 1 antes da 3, porque a Tarefa 8 usa o `AposCommit` da Tarefa 1.

## Mapa de arquivos

**Backend (`backend/src/main/java/br/com/perimetro/`)**
- Criar: `service/AposCommit.java`, `service/ImagemRecebida.java`, `service/FotoPerfilService.java`, `service/SessaoUsuario.java`, `exception/UltimoAdministradorException.java`, `dto/ExcluirContaRequestDto.java`
- Criar (`backend/src/main/resources/db/migration/`): `V11__indice_ocorrencia_moderada_por.sql`, `V12__adiciona_regiao_atuacao_ao_usuario.sql`, `V13__adiciona_foto_perfil_ao_usuario.sql`
- Modificar: `service/FotoService.java`, `service/TipoImagem.java`, `service/UsuarioService.java`, `service/AvaliacaoService.java`, `service/TrechoService.java`, `repository/OcorrenciaRepository.java`, `repository/UsuarioRepository.java`, `entity/Usuario.java`, `dto/UsuarioResponseDto.java`, `dto/AtualizarUsuarioRequestDto.java`, `controller/UsuarioController.java`, `exception/GlobalExceptionHandler.java`

**Backend (testes, `backend/src/test/java/br/com/perimetro/`)**
- Criar: `integracao/AposCommitIntegracaoTest.java`, `integracao/IndiceModeracaoIntegracaoTest.java`, `integracao/FotoPerfilIntegracaoTest.java`, `integracao/ExcluirContaIntegracaoTest.java`
- Modificar: `IntegracaoBase.java`, `integracao/FotoIntegracaoTest.java`, `integracao/UsuarioIntegracaoTest.java`, `service/TipoImagemTest.java`, `service/AvaliacaoServiceTest.java`, `service/TrechoServiceTest.java`, `service/AutenticacaoServiceTest.java`

**Frontend (`frontend/src/`)**
- Criar: `hooks/useOcorrenciasDoTrecho.test.js`, `hooks/useMinhasOcorrencias.test.js`, `hooks/useImagemProtegida.js` (+ `.test.js`), `utils/iniciais.js` (+ `.test.js`), `components/perfil/Avatar.jsx` (+ `.test.jsx`), `components/perfil/FotoPerfil.jsx` (+ `.test.jsx`), `components/perfil/ExcluirConta.jsx` (+ `.test.jsx`)
- Modificar: `hooks/useOcorrenciasDoTrecho.js`, `hooks/useMinhasOcorrencias.js`, `hooks/useImagemAutenticada.js`, `components/ocorrencia/FormularioOcorrencia.test.jsx`, `components/ocorrencia/ListaOcorrenciasTrecho.jsx` (+ teste), `components/dashboard/OcorrenciasDoDashboard.jsx` (+ teste), `components/perfil/MinhasOcorrencias.jsx` (+ teste), `components/perfil/DadosConta.jsx` (+ teste), `components/AppNavbar.jsx`, `pages/Perfil.jsx`, `services/authService.js`, `services/usuarioService.js`, `context/AuthContext.jsx` (+ teste), `config/authConfig.js`

---

## Fase 0 — Fechar a Sprint 05

### Task 0: Executar a Tarefa 11 do plano da Sprint 05 e abrir o ramo

**Files:** nenhum código novo. Plano de referência: `docs/superpowers/plans/2026-11-17-sprint05-dashboard-reavaliacao-rate-limit.md`, seção "Fase 5 — Fechamento".

- [ ] **Step 1: Executar a Tarefa 11 do plano da Sprint 05 inteira**

Passos 1 a 5 daquele plano: suítes completas e build, revisão final do ramo `main..sprint-05`, roteiro de verificação manual do Tech Lead, ADR-017 e Vault, e `superpowers:finishing-a-development-branch`. Não repetir aqui; seguir o texto de lá.

- [ ] **Step 2: Abrir o ramo da Sprint 06 a partir da `main` atualizada**

Só depois que a Sprint 05 estiver na `main` (merge local ou PR #4 mergeada, conforme a escolha do Tech Lead):

```bash
git checkout main
git pull --ff-only   # só se a Sprint 05 foi mergeada no GitHub
git checkout -b sprint-06
```

- [ ] **Step 3: Commitar este plano no ramo novo**

```bash
git add docs/superpowers/plans/2026-11-26-sprint06-dividas-e-conta.md
git commit -m "Adiciona o plano da Sprint 06: dividas tecnicas e conta do usuario

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 1 — Dívidas técnicas do backend

### Task 1: Apagar arquivos de foto só depois do commit

Dívida: "ao excluir uma ocorrência, os arquivos das fotos são apagados dentro da transação; se o banco falhar depois, a foto some e o registro fica."

**Files:**
- Create: `backend/src/main/java/br/com/perimetro/service/AposCommit.java`
- Modify: `backend/src/main/java/br/com/perimetro/service/FotoService.java` (método `removerTodasDaOcorrencia`)
- Test: `backend/src/test/java/br/com/perimetro/integracao/AposCommitIntegracaoTest.java`, `backend/src/test/java/br/com/perimetro/integracao/FotoIntegracaoTest.java`

**Interfaces:**
- Produces: `AposCommit.executar(Runnable acao)` — estático; com transação ativa, roda a ação só no `afterCommit`; sem transação, roda na hora. Usado de novo na Tarefa 8.

- [ ] **Step 1: Escrever os testes do `AposCommit`**

`backend/src/test/java/br/com/perimetro/integracao/AposCommitIntegracaoTest.java`:

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.service.AposCommit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class AposCommitIntegracaoTest extends IntegracaoBase {

    @Autowired
    private PlatformTransactionManager gerenciadorDeTransacoes;

    @Test
    void executaSoDepoisDoCommit() {
        AtomicBoolean executou = new AtomicBoolean();

        new TransactionTemplate(gerenciadorDeTransacoes).executeWithoutResult(status -> {
            AposCommit.executar(() -> executou.set(true));
            assertThat(executou).isFalse();
        });

        assertThat(executou).isTrue();
    }

    @Test
    void naoExecutaQuandoATransacaoEDesfeita() {
        AtomicBoolean executou = new AtomicBoolean();

        new TransactionTemplate(gerenciadorDeTransacoes).executeWithoutResult(status -> {
            AposCommit.executar(() -> executou.set(true));
            status.setRollbackOnly();
        });

        assertThat(executou).isFalse();
    }

    @Test
    void semTransacaoExecutaNaHora() {
        AtomicBoolean executou = new AtomicBoolean();

        AposCommit.executar(() -> executou.set(true));

        assertThat(executou).isTrue();
    }
}
```

- [ ] **Step 2: Escrever o teste que reproduz a dívida em `FotoIntegracaoTest`**

Acrescentar os imports `org.springframework.transaction.PlatformTransactionManager`, `org.springframework.transaction.support.TransactionTemplate` e `br.com.perimetro.service.FotoService`, os campos e os dois testes:

```java
    @Autowired
    private FotoService fotoService;

    @Autowired
    private PlatformTransactionManager gerenciadorDeTransacoes;

    @Test
    void removerFotosNumaTransacaoDesfeitaMantemOsArquivos() throws Exception {
        String dono = autorizacao(Perfil.CIDADAO);
        UUID ocorrenciaId = criarOcorrencia(dono);
        enviarFoto(ocorrenciaId, dono, PNG);
        int antes = arquivosNoDisco().size();

        new TransactionTemplate(gerenciadorDeTransacoes).executeWithoutResult(status -> {
            fotoService.removerTodasDaOcorrencia(ocorrenciaId);
            status.setRollbackOnly();
        });

        assertThat(fotoRepository.countByOcorrenciaId(ocorrenciaId)).isEqualTo(1);
        assertThat(arquivosNoDisco()).hasSize(antes);
    }

    @Test
    void excluirOcorrenciaApagaOsArquivosDepoisDoCommit() throws Exception {
        String dono = autorizacao(Perfil.CIDADAO);
        UUID ocorrenciaId = criarOcorrencia(dono);
        enviarFoto(ocorrenciaId, dono, PNG);
        int antes = arquivosNoDisco().size();

        mockMvc.perform(delete("/api/v1/ocorrencias/{id}", ocorrenciaId).header("Authorization", dono))
                .andExpect(status().isNoContent());

        assertThat(arquivosNoDisco()).hasSize(antes - 1);
    }
```

- [ ] **Step 3: Rodar e ver falhar**

Run (em `backend/`): `.\mvnw.cmd test -Dtest=AposCommitIntegracaoTest+FotoIntegracaoTest`
Expected: falha de compilação (`AposCommit` não existe). Depois do Step 4 sem o Step 5, `removerFotosNumaTransacaoDesfeitaMantemOsArquivos` falha (`expected size: N but was: N-1`).

- [ ] **Step 4: Criar `AposCommit`**

`backend/src/main/java/br/com/perimetro/service/AposCommit.java`:

```java
package br.com.perimetro.service;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Adia efeitos fora do banco (como apagar um arquivo) para depois do commit: se a transação for
 * desfeita, o efeito não acontece. Sem transação ativa, executa na hora.
 */
public final class AposCommit {

    private AposCommit() {
    }

    public static void executar(Runnable acao) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            acao.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                acao.run();
            }
        });
    }
}
```

- [ ] **Step 5: Usar em `FotoService.removerTodasDaOcorrencia`**

Acrescentar `import org.slf4j.Logger;` e `import org.slf4j.LoggerFactory;`, o campo `private static final Logger LOGGER = LoggerFactory.getLogger(FotoService.class);` e trocar o método:

```java
    @Transactional
    public void removerTodasDaOcorrencia(UUID ocorrenciaId) {
        List<Foto> fotos = fotoRepository.findByOcorrenciaId(ocorrenciaId);
        fotoRepository.deleteAll(fotos);
        List<String> arquivos = fotos.stream().map(Foto::getArquivo).toList();
        // Depois do commit: se o banco falhar, o registro e o arquivo continuam juntos.
        AposCommit.executar(() -> arquivos.forEach(this::removerArquivoSemFalhar));
    }

    // O commit já aconteceu: uma falha aqui só deixa um arquivo órfão, nunca deve virar erro 500.
    private void removerArquivoSemFalhar(String nome) {
        try {
            armazenamento.remover(nome);
        } catch (RuntimeException e) {
            LOGGER.warn("Não foi possível apagar o arquivo de foto {}", nome, e);
        }
    }
```

- [ ] **Step 6: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=AposCommitIntegracaoTest+FotoIntegracaoTest+OcorrenciaIntegracaoTest`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/br/com/perimetro/service/AposCommit.java backend/src/main/java/br/com/perimetro/service/FotoService.java backend/src/test/java/br/com/perimetro/integracao/AposCommitIntegracaoTest.java backend/src/test/java/br/com/perimetro/integracao/FotoIntegracaoTest.java
git commit -m "Apaga os arquivos das fotos so depois do commit ao excluir ocorrencia

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Limite de 3 fotos atômico e teste do administrador em ocorrência oculta

Dívidas: "o limite de 3 fotos é conferido antes de gravar; envios simultâneos podem passar de 3" e "administrador pode enviar foto a ocorrência oculta, e esse caso não tem teste" (R6).

**Files:**
- Modify: `backend/src/main/java/br/com/perimetro/repository/OcorrenciaRepository.java`, `backend/src/main/java/br/com/perimetro/service/FotoService.java` (método `enviar`)
- Test: `backend/src/test/java/br/com/perimetro/integracao/FotoIntegracaoTest.java`

**Interfaces:**
- Produces: `OcorrenciaRepository.buscarParaAtualizacao(UUID id): Optional<Ocorrencia>` com `PESSIMISTIC_WRITE`.

- [ ] **Step 1: Escrever os testes**

Em `FotoIntegracaoTest`, acrescentar os imports `java.util.ArrayList`, `java.util.concurrent.CountDownLatch`, `java.util.concurrent.ExecutorService`, `java.util.concurrent.Executors`, `java.util.concurrent.Future`, `java.util.concurrent.TimeUnit` e os testes:

```java
    @Test
    void enviosSimultaneosNaoPassamDoLimiteDeTresFotos() throws Exception {
        String dono = autorizacao(Perfil.CIDADAO);
        UUID ocorrenciaId = criarOcorrencia(dono);
        enviarFoto(ocorrenciaId, dono, PNG);
        enviarFoto(ocorrenciaId, dono, PNG);

        ExecutorService executor = Executors.newFixedThreadPool(4);
        CountDownLatch largada = new CountDownLatch(1);
        List<Future<Integer>> respostas = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            respostas.add(executor.submit(() -> {
                largada.await();
                return mockMvc.perform(multipart("/api/v1/ocorrencias/{id}/fotos", ocorrenciaId)
                                .file(arquivo(PNG, "foto.png", "image/png"))
                                .header("Authorization", dono))
                        .andReturn().getResponse().getStatus();
            }));
        }
        largada.countDown();
        List<Integer> status = new ArrayList<>();
        for (Future<Integer> resposta : respostas) {
            status.add(resposta.get(30, TimeUnit.SECONDS));
        }
        executor.shutdown();

        assertThat(status).filteredOn(s -> s == 201).hasSize(1);
        assertThat(status).filteredOn(s -> s == 409).hasSize(3);
        assertThat(fotoRepository.countByOcorrenciaId(ocorrenciaId)).isEqualTo(3);
    }

    @Test
    void administradorPodeAnexarFotoAOcorrenciaOculta() throws Exception {
        String dono = autorizacao(Perfil.CIDADAO);
        String admin = autorizacao(Perfil.ADMINISTRADOR);
        UUID ocorrenciaId = criarOcorrencia(dono);
        ocultar(ocorrenciaId, admin);

        enviarFoto(ocorrenciaId, admin, PNG);

        assertThat(fotoRepository.countByOcorrenciaId(ocorrenciaId)).isEqualTo(1);
    }
```

- [ ] **Step 2: Rodar**

Run: `.\mvnw.cmd test -Dtest=FotoIntegracaoTest`
Expected: `administradorPodeAnexarFotoAOcorrenciaOculta` já PASSA (comportamento existente, R6). `enviosSimultaneosNaoPassamDoLimiteDeTresFotos` deve FALHAR (mais de um 201 ou 4 fotos gravadas). Corrida não é determinística: se passar, rodar mais 2 vezes; se continuar passando, seguir assim mesmo — a correção é justificada pela leitura do código (contagem e inserção sem trava) e o teste fica como proteção.

- [ ] **Step 3: Travar a ocorrência no envio**

Em `OcorrenciaRepository`, acrescentar os imports `jakarta.persistence.LockModeType`, `org.springframework.data.jpa.repository.Lock`, `java.util.Optional` e o método:

```java
    // Trava a linha da ocorrência até o fim da transação: dois envios simultâneos de foto
    // contam e gravam um de cada vez, e o limite de fotos não é ultrapassado.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Ocorrencia o where o.id = :id")
    Optional<Ocorrencia> buscarParaAtualizacao(@Param("id") UUID id);
```

Em `FotoService.enviar`, trocar a primeira linha:

```java
        Ocorrencia ocorrencia = ocorrenciaRepository.buscarParaAtualizacao(ocorrenciaId)
                .orElseThrow(() -> new OcorrenciaNaoEncontradaException("Ocorrência não encontrada: " + ocorrenciaId));
```

- [ ] **Step 4: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=FotoIntegracaoTest+OcorrenciaIntegracaoTest`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/java/br/com/perimetro/repository/OcorrenciaRepository.java backend/src/main/java/br/com/perimetro/service/FotoService.java backend/src/test/java/br/com/perimetro/integracao/FotoIntegracaoTest.java
git commit -m "Trava a ocorrencia ao enviar foto para o limite de 3 valer em envios simultaneos

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Índice em `moderada_por_id` e limpeza da pasta temporária dos testes

Dívidas: "sem índice em `ocorrencia.moderada_por_id`" e "a pasta temporária de upload usada pelos testes do backend não é limpa ao final".

**Files:**
- Create: `backend/src/main/resources/db/migration/V11__indice_ocorrencia_moderada_por.sql`
- Modify: `backend/src/test/java/br/com/perimetro/IntegracaoBase.java`
- Test: `backend/src/test/java/br/com/perimetro/integracao/IndiceModeracaoIntegracaoTest.java`

- [ ] **Step 1: Escrever o teste do índice**

`backend/src/test/java/br/com/perimetro/integracao/IndiceModeracaoIntegracaoTest.java`:

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

class IndiceModeracaoIntegracaoTest extends IntegracaoBase {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void filtroModeradasPorMimTemIndice() {
        Integer total = jdbcTemplate.queryForObject(
                "select count(*) from pg_indexes where tablename = 'ocorrencia' "
                        + "and indexname = 'idx_ocorrencia_moderada_por_id'",
                Integer.class);

        assertThat(total).isEqualTo(1);
    }
}
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=IndiceModeracaoIntegracaoTest`
Expected: FAIL (`expected: 1 but was: 0`).

- [ ] **Step 3: Criar a migration**

`backend/src/main/resources/db/migration/V11__indice_ocorrencia_moderada_por.sql`:

```sql
-- Usado pelo filtro "moderadas por mim" da moderação (OcorrenciaRepository.buscarParaModeracao).
CREATE INDEX idx_ocorrencia_moderada_por_id ON ocorrencia(moderada_por_id);
```

- [ ] **Step 4: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=IndiceModeracaoIntegracaoTest`
Expected: PASS.

- [ ] **Step 5: Limpar a pasta temporária ao fim da JVM de testes**

Em `IntegracaoBase`, acrescentar `import java.util.Comparator;` e `import java.util.stream.Stream;` e trocar `criarPastaTemporaria`:

```java
    private static Path criarPastaTemporaria() {
        try {
            Path pasta = Files.createTempDirectory("perimetro-upload");
            // O contexto do Spring é reaproveitado entre classes de teste, então a pasta só pode
            // sumir quando a JVM dos testes termina.
            Runtime.getRuntime().addShutdownHook(new Thread(() -> apagarRecursivamente(pasta)));
            return pasta;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static void apagarRecursivamente(Path pasta) {
        try (Stream<Path> caminhos = Files.walk(pasta)) {
            caminhos.sorted(Comparator.reverseOrder()).forEach(caminho -> {
                try {
                    Files.deleteIfExists(caminho);
                } catch (IOException ignorada) {
                    // Melhor esforço: um arquivo preso não deve quebrar o fim dos testes.
                }
            });
        } catch (IOException ignorada) {
            // Idem.
        }
    }
```

- [ ] **Step 6: Verificar a limpeza**

Run (PowerShell): `(Get-ChildItem $env:TEMP -Directory -Filter "perimetro-upload*").Count` → anotar N. Depois `.\mvnw.cmd test -Dtest=FotoIntegracaoTest` e repetir a contagem.
Expected: a contagem continua N (a pasta criada no teste foi apagada). Pastas antigas de execuções anteriores podem ser apagadas à mão.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/resources/db/migration/V11__indice_ocorrencia_moderada_por.sql backend/src/test/java/br/com/perimetro/integracao/IndiceModeracaoIntegracaoTest.java backend/src/test/java/br/com/perimetro/IntegracaoBase.java
git commit -m "Adiciona indice em moderada_por_id (V11) e apaga a pasta temporaria de upload dos testes

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 2 — Dívidas técnicas do frontend

### Task 4: Corridas em "Carregar mais" e "Tentar de novo" das listas

Dívida: "'Carregar mais' e 'Tentar de novo' podem misturar respostas fora de ordem em listas do frontend (ocorrências do trecho, minhas ocorrências)". O padrão de referência é `hooks/useOcorrenciasDoDashboard.js` (contador de geração + `emVoo`).

**Files:**
- Modify: `frontend/src/hooks/useOcorrenciasDoTrecho.js`, `frontend/src/hooks/useMinhasOcorrencias.js`
- Test (criar): `frontend/src/hooks/useOcorrenciasDoTrecho.test.js`, `frontend/src/hooks/useMinhasOcorrencias.test.js`

**Interfaces:** o retorno dos dois hooks não muda.

- [ ] **Step 1: Escrever os testes de `useOcorrenciasDoTrecho`**

`frontend/src/hooks/useOcorrenciasDoTrecho.test.js`:

```js
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listarDoTrecho } from "../services/ocorrenciaService";
import { useOcorrenciasDoTrecho } from "./useOcorrenciasDoTrecho";

vi.mock("../services/ocorrenciaService", () => ({ listarDoTrecho: vi.fn() }));

afterEach(() => vi.resetAllMocks());

function pagina(ids, total) {
  return { itens: ids.map((id) => ({ id })), total, pagina: 0, tamanho: 10 };
}

describe("useOcorrenciasDoTrecho", () => {
  it("carrega a primeira página e soma a próxima ao carregar mais", async () => {
    listarDoTrecho.mockResolvedValueOnce(pagina(["a"], 2)).mockResolvedValueOnce(pagina(["b"], 2));

    const { result } = renderHook(() => useOcorrenciasDoTrecho("t1", 0));
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    await act(async () => {
      await result.current.carregarMais();
    });

    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
    expect(listarDoTrecho).toHaveBeenLastCalledWith("t1", { pagina: 1, tamanho: 10 });
  });

  it("dois cliques em carregar mais buscam a página seguinte uma vez só", async () => {
    let resolver;
    listarDoTrecho
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolver = resolve)));

    const { result } = renderHook(() => useOcorrenciasDoTrecho("t1", 0));
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
      result.current.carregarMais();
    });
    await act(async () => resolver(pagina(["b"], 2)));

    expect(listarDoTrecho).toHaveBeenCalledTimes(2);
    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("descarta a página de carregar mais quando o trecho muda no meio", async () => {
    let resolverAntiga;
    listarDoTrecho
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolverAntiga = resolve)))
      .mockResolvedValueOnce(pagina(["x"], 1));

    const { result, rerender } = renderHook(({ trechoId }) => useOcorrenciasDoTrecho(trechoId, 0), {
      initialProps: { trechoId: "t1" },
    });
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
    });
    rerender({ trechoId: "t2" });
    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["x"]));
    await act(async () => resolverAntiga(pagina(["b"], 2)));

    expect(result.current.itens.map((o) => o.id)).toEqual(["x"]);
  });
});
```

- [ ] **Step 2: Escrever os testes de `useMinhasOcorrencias`**

`frontend/src/hooks/useMinhasOcorrencias.test.js`:

```js
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarMinhasOcorrencias } from "../services/usuarioService";
import { useMinhasOcorrencias } from "./useMinhasOcorrencias";

vi.mock("../services/usuarioService", () => ({ buscarMinhasOcorrencias: vi.fn() }));

afterEach(() => vi.resetAllMocks());

function pagina(ids, total) {
  return { itens: ids.map((id) => ({ id })), total, pagina: 0, tamanho: 20 };
}

describe("useMinhasOcorrencias", () => {
  it("dois cliques em carregar mais buscam a página seguinte uma vez só", async () => {
    let resolver;
    buscarMinhasOcorrencias
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolver = resolve)));

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
      result.current.carregarMais();
    });
    await act(async () => resolver(pagina(["b"], 2)));

    expect(buscarMinhasOcorrencias).toHaveBeenCalledTimes(2);
    expect(result.current.itens.map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("descarta a página de carregar mais quando o filtro muda no meio", async () => {
    let resolverAntiga;
    buscarMinhasOcorrencias
      .mockResolvedValueOnce(pagina(["a"], 2))
      .mockImplementationOnce(() => new Promise((resolve) => (resolverAntiga = resolve)))
      .mockResolvedValueOnce(pagina(["x"], 1));

    const { result } = renderHook(() => useMinhasOcorrencias());
    await waitFor(() => expect(result.current.itens).toHaveLength(1));

    act(() => {
      result.current.carregarMais();
    });
    act(() => {
      result.current.mudarStatus("OCULTA");
    });
    await waitFor(() => expect(result.current.itens.map((o) => o.id)).toEqual(["x"]));
    await act(async () => resolverAntiga(pagina(["b"], 2)));

    expect(result.current.itens.map((o) => o.id)).toEqual(["x"]);
    expect(result.current.total).toBe(1);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run (em `frontend/`): `npx vitest run src/hooks/useOcorrenciasDoTrecho.test.js src/hooks/useMinhasOcorrencias.test.js`
Expected: FAIL nos testes de "dois cliques" (3 chamadas ou erro por mock sem valor) e no de `useMinhasOcorrencias` "filtro muda no meio" (itens `["x","b"]`). O primeiro teste de `useOcorrenciasDoTrecho` e o de "trecho muda" podem já passar (o hook já descarta respostas antigas).

- [ ] **Step 4: Proteger `useOcorrenciasDoTrecho`**

Trocar o corpo do hook a partir de `const requisicao = useRef(0);` até o `useEffect` inclusive:

```js
  // Só a requisição mais recente pode alterar o estado (recargas seguidas, ex.: aoReportado duplo).
  const requisicao = useRef(0);
  // Há uma página pedida e ainda sem resposta; vale também para dois cliques no mesmo instante.
  const emVoo = useRef(false);

  const carregar = useCallback(
    (pagina) => {
      if (emVoo.current) return Promise.resolve();
      emVoo.current = true;
      const numero = ++requisicao.current;
      setCarregando(true);
      setErro(false);
      return listarDoTrecho(trechoId, { pagina, tamanho: TAMANHO_PAGINA })
        .then((resposta) => {
          if (numero !== requisicao.current) return;
          setItens((atuais) => (pagina === 0 ? resposta.itens : [...atuais, ...resposta.itens]));
          setTotal(resposta.total);
          setProximaPagina(pagina + 1);
        })
        .catch(() => {
          if (numero === requisicao.current) setErro(true);
        })
        .finally(() => {
          if (numero !== requisicao.current) return;
          emVoo.current = false;
          setCarregando(false);
        });
    },
    [trechoId]
  );

  // Recarga do início (trecho ou versão mudou): atualização silenciosa, sem setState síncrono no efeito.
  useEffect(() => {
    const numero = ++requisicao.current;
    emVoo.current = false;
    listarDoTrecho(trechoId, { pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (numero !== requisicao.current) return;
        setItens(resposta.itens);
        setTotal(resposta.total);
        setProximaPagina(1);
        setErro(false);
      })
      .catch(() => {
        if (numero === requisicao.current) setErro(true);
      })
      .finally(() => {
        if (numero === requisicao.current) setCarregando(false);
      });
  }, [trechoId, versao]);
```

- [ ] **Step 5: Proteger `useMinhasOcorrencias`**

Trocar `import { useCallback, useEffect, useState } from "react";` por `import { useCallback, useEffect, useRef, useState } from "react";` e substituir do `useEffect` até `carregarMais` inclusive:

```js
  // Cada busca ganha um número; só a mais recente pode mexer no estado (filtro trocado no meio do voo).
  const geracao = useRef(0);
  // Há uma página pedida e ainda sem resposta; vale também para dois cliques no mesmo instante.
  const emVoo = useRef(false);

  // Primeira página (e ao trocar o filtro ou tentar de novo).
  useEffect(() => {
    const minha = ++geracao.current;
    emVoo.current = false;
    buscarMinhasOcorrencias({ status, pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== geracao.current) return;
        setItens(resposta.itens);
        setTotal(resposta.total);
        setProximaPagina(1);
      })
      .catch(() => minha === geracao.current && setErro(true))
      .finally(() => minha === geracao.current && setCarregando(false));
  }, [status, tentativa]);

  const mudarStatus = useCallback((novo) => {
    // Invalida na hora qualquer "carregar mais" do filtro anterior.
    geracao.current += 1;
    emVoo.current = false;
    setItens([]);
    setTotal(0);
    setErro(false);
    setCarregando(true);
    setStatus(novo || undefined);
  }, []);

  const carregarMais = useCallback(() => {
    if (emVoo.current) return Promise.resolve();
    emVoo.current = true;
    const minha = ++geracao.current;
    setCarregando(true);
    setErro(false);
    return buscarMinhasOcorrencias({ status, pagina: proximaPagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== geracao.current) return;
        setItens((atuais) => [...atuais, ...resposta.itens]);
        setTotal(resposta.total);
        setProximaPagina(proximaPagina + 1);
      })
      .catch(() => minha === geracao.current && setErro(true))
      .finally(() => {
        if (minha !== geracao.current) return;
        emVoo.current = false;
        setCarregando(false);
      });
  }, [status, proximaPagina]);
```

- [ ] **Step 6: Rodar e ver passar**

Run: `npx vitest run src/hooks src/components/perfil src/components/ocorrencia`
Expected: PASS (inclui os testes já existentes de `MinhasOcorrencias` e `ListaOcorrenciasTrecho`).

- [ ] **Step 7: Lint e commit**

Run: `npm run lint` — Expected: só os 3 avisos antigos.

```bash
git add frontend/src/hooks/useOcorrenciasDoTrecho.js frontend/src/hooks/useOcorrenciasDoTrecho.test.js frontend/src/hooks/useMinhasOcorrencias.js frontend/src/hooks/useMinhasOcorrencias.test.js
git commit -m "Protege carregar mais das ocorrencias do trecho e das minhas ocorrencias contra duplo clique e filtro trocado

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Reproduzir o "aviso duplicado" ao reenviar foto (R9)

Dívida: "a mensagem de ocorrência registrada pode disparar duas vezes quando uma foto é reenviada." Hipótese a testar: dois cliques em "Tentar de novo" reenviam a foto duas vezes e chamam `aoConcluir(…, { fotosPendentes: 0 })` duas vezes.

**Files:**
- Test: `frontend/src/components/ocorrencia/FormularioOcorrencia.test.jsx`
- Modify (só se o teste falhar): `frontend/src/components/ocorrencia/FormularioOcorrencia.jsx`

- [ ] **Step 1: Escrever o teste do contrato**

Em `FormularioOcorrencia.test.jsx`, dentro do `describe`:

```jsx
  it("depois de reenviar a foto, conclui sem pendências uma única vez mesmo com dois cliques", async () => {
    const { aoConcluir } = montar();
    await escolherCategoria();
    anexar(foto("a.png"));
    enviarFoto.mockRejectedValueOnce(new Error("falhou"));
    enviar();
    const botao = await screen.findByRole("button", { name: /Tentar de novo/ });

    fireEvent.click(botao);
    fireEvent.click(botao);

    await waitFor(() => expect(screen.queryByRole("button", { name: /Tentar de novo/ })).toBeNull());
    const semPendencias = aoConcluir.mock.calls.filter(([, extra]) => extra.fotosPendentes === 0);
    expect(semPendencias).toHaveLength(1);
    expect(enviarFoto).toHaveBeenCalledTimes(2);
  });
```

- [ ] **Step 2: Rodar**

Run: `npx vitest run src/components/ocorrencia/FormularioOcorrencia.test.jsx`

- **Se PASSAR** (esperado: o React desabilita o botão entre os cliques): o aviso não foi reproduzido. Pular o Step 3; o teste fica como proteção e a Tarefa 13 registra o item como "não reproduzido" (Backlog → Tarefas Concluídas, com o motivo).
- **Se FALHAR**: seguir para o Step 3.

- [ ] **Step 3 (só se o Step 2 falhar): trava de reenvio**

Em `FormularioOcorrencia.jsx`, acrescentar `const reenviando = useRef(false);` junto dos outros `useRef` e trocar `tentarDeNovo`:

```jsx
  async function tentarDeNovo() {
    // Dois cliques antes do re-render não podem reenviar a mesma foto duas vezes.
    if (reenviando.current) return;
    reenviando.current = true;
    setEnviando(true);
    try {
      const pendentes = await enviarFotos(ocorrencia.id, falhas);
      setFalhas(pendentes);
      if (pendentes.length === 0) aoConcluir(ocorrencia, { fotosPendentes: 0 });
    } finally {
      reenviando.current = false;
      setEnviando(false);
    }
  }
```

Rodar de novo: Expected PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/ocorrencia/FormularioOcorrencia.test.jsx frontend/src/components/ocorrencia/FormularioOcorrencia.jsx
git commit -m "Garante uma unica conclusao ao reenviar foto da ocorrencia

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

(Se o Step 3 não foi necessário, o `git add` do `.jsx` não adiciona nada e a mensagem vira `Adiciona teste do reenvio de foto da ocorrencia (aviso duplicado nao reproduzido)`.)

---

### Task 6: Acessibilidade da edição/exclusão em "Minhas ocorrências" e título sem "(0)" enquanto carrega

Dívida: "o diálogo de confirmação de exclusão e o de edição não tratam foco nem leitura por leitor de tela; o título 'Problemas reportados (0)' aparece enquanto a lista ainda carrega."

**Files:**
- Modify: `frontend/src/components/perfil/MinhasOcorrencias.jsx`, `frontend/src/components/ocorrencia/ListaOcorrenciasTrecho.jsx`, `frontend/src/components/dashboard/OcorrenciasDoDashboard.jsx`
- Test: `frontend/src/components/perfil/MinhasOcorrencias.test.jsx`, `frontend/src/components/ocorrencia/ListaOcorrenciasTrecho.test.jsx`, `frontend/src/components/dashboard/OcorrenciasDoDashboard.test.jsx`

Comportamento esperado: ao pedir "Excluir", a confirmação vira um grupo rotulado pela pergunta e o foco vai para "Cancelar" (opção segura); ao pedir "Editar", o foco vai para o campo Categoria; `Esc` ou "Cancelar" fecham e devolvem o foco ao botão que abriu.

- [ ] **Step 1: Escrever os testes de foco**

Em `MinhasOcorrencias.test.jsx`, trocar o import da Testing Library para incluir `within` e acrescentar:

```jsx
  it("ao pedir exclusão o foco vai para Cancelar e Esc devolve o foco ao botão Excluir", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    const grupo = screen.getByRole("group", { name: /Excluir esta ocorrência/ });
    expect(document.activeElement).toBe(within(grupo).getByRole("button", { name: "Cancelar" }));

    fireEvent.keyDown(grupo, { key: "Escape" });

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Excluir" })));
    expect(excluirOcorrencia).not.toHaveBeenCalled();
  });

  it("editar foca a categoria e Esc devolve o foco ao botão Editar", async () => {
    buscarMinhasOcorrencias.mockResolvedValue(respostaCom([visivel]));
    montar();
    await screen.findByText("Rua da Aurora");

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(document.activeElement).toBe(screen.getByLabelText("Categoria"));
    expect(screen.getByRole("form", { name: "Editar ocorrência em Rua da Aurora" })).toBeTruthy();

    fireEvent.keyDown(screen.getByLabelText("Categoria"), { key: "Escape" });

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Editar" })));
  });
```

- [ ] **Step 2: Escrever os testes do título**

Em `ListaOcorrenciasTrecho.test.jsx`:

```jsx
  it("não mostra (0) no título enquanto a primeira página carrega", () => {
    montar({ itens: [], total: 0, carregando: true });
    expect(screen.getByRole("heading").textContent).toBe("Problemas reportados");
  });
```

Em `OcorrenciasDoDashboard.test.jsx`:

```jsx
  it("não mostra (0) no título enquanto a primeira página carrega", () => {
    useOcorrenciasDoDashboard.mockReturnValue(estado({ itens: [], total: 0, carregando: true }));
    render(<OcorrenciasDoDashboard regiaoId="" categoriaId="" />);
    expect(screen.getByRole("heading").textContent).toBe("Problemas reportados");
  });
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/components/perfil/MinhasOcorrencias.test.jsx src/components/ocorrencia/ListaOcorrenciasTrecho.test.jsx src/components/dashboard/OcorrenciasDoDashboard.test.jsx`
Expected: os 4 testes novos FALHAM (sem grupo/foco; título "Problemas reportados (0)").

- [ ] **Step 4: Título sem contagem durante a primeira carga**

Em `ListaOcorrenciasTrecho.jsx`:

```jsx
      <h3 className="text-sm font-semibold text-texto">
        Problemas reportados{carregando && itens.length === 0 ? "" : ` (${total})`}
      </h3>
```

Em `OcorrenciasDoDashboard.jsx`:

```jsx
      <h2 className="text-base font-semibold text-texto">
        Problemas reportados{carregando && itens.length === 0 ? "" : ` (${total})`}
      </h2>
```

- [ ] **Step 5: Foco e rótulos em `MinhasOcorrencias.jsx`**

Trocar `import { useState } from "react";` por `import { useEffect, useRef, useState } from "react";`.

Em `FormularioEdicao`, receber o foco ao abrir, rotular o formulário e fechar com `Esc`:

```jsx
function FormularioEdicao({ ocorrencia, aoSalvar, aoCancelar }) {
  // ...estados existentes sem mudança...
  const refCategoria = useRef(null);

  useEffect(() => {
    refCategoria.current?.focus();
  }, []);
```

No `<form>`:

```jsx
    <form
      onSubmit={salvar}
      aria-label={`Editar ocorrência em ${ocorrencia.trechoNome}`}
      onKeyDown={(evento) => {
        if (evento.key === "Escape" && !salvando) aoCancelar();
      }}
      className="mt-3 flex flex-col gap-3"
    >
```

E no `<select>` da categoria acrescentar `ref={refCategoria}`.

Em `ItemOcorrencia`, logo depois dos estados existentes:

```jsx
  const refBotaoEditar = useRef(null);
  const refBotaoExcluir = useRef(null);
  const refCancelarExclusao = useRef(null);
  // Botão que abriu a edição/confirmação: recebe o foco de volta quando ela fecha.
  const focoAoVoltar = useRef(null);
  const idPergunta = `excluir-pergunta-${ocorrencia.id}`;

  function abrir(novoModo, origem) {
    focoAoVoltar.current = origem;
    setModo(novoModo);
  }

  useEffect(() => {
    if (modo === "confirmar") {
      refCancelarExclusao.current?.focus();
    } else if (modo === "ver" && focoAoVoltar.current) {
      focoAoVoltar.current.current?.focus();
      focoAoVoltar.current = null;
    }
  }, [modo]);
```

Trocar o bloco de confirmação por:

```jsx
      {modo === "confirmar" && (
        <div
          role="group"
          aria-labelledby={idPergunta}
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !excluindo) setModo("ver");
          }}
          className="mt-3 rounded-lg bg-base-2 p-3 text-sm text-texto"
        >
          <p id={idPergunta}>Excluir esta ocorrência? Essa ação não pode ser desfeita.</p>
          <div className="mt-2 flex gap-2">
            <Button type="button" onClick={confirmarExclusao} disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
            <Button
              type="button"
              variante="secundario"
              ref={refCancelarExclusao}
              onClick={() => setModo("ver")}
              disabled={excluindo}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
```

E os botões "Editar"/"Excluir":

```jsx
            <Button type="button" variante="fantasma" ref={refBotaoEditar} onClick={() => abrir("editar", refBotaoEditar)}>
              Editar
            </Button>
            <Button type="button" variante="fantasma" ref={refBotaoExcluir} onClick={() => abrir("confirmar", refBotaoExcluir)}>
              Excluir
            </Button>
```

(`Button` repassa `...props` ao `<button>`, então `ref` funciona no React 19.)

- [ ] **Step 6: Rodar e ver passar**

Run: `npx vitest run src/components/perfil src/components/ocorrencia src/components/dashboard`
Expected: PASS (novos e antigos).

- [ ] **Step 7: Lint e commit**

Run: `npm run lint` — Expected: só os 3 avisos antigos.

```bash
git add frontend/src/components/perfil/MinhasOcorrencias.jsx frontend/src/components/perfil/MinhasOcorrencias.test.jsx frontend/src/components/ocorrencia/ListaOcorrenciasTrecho.jsx frontend/src/components/ocorrencia/ListaOcorrenciasTrecho.test.jsx frontend/src/components/dashboard/OcorrenciasDoDashboard.jsx frontend/src/components/dashboard/OcorrenciasDoDashboard.test.jsx
git commit -m "Trata foco e leitor de tela na edicao e exclusao das minhas ocorrencias e esconde o (0) enquanto carrega

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 3 — Backend da conta

### Task 7: Região de atuação (texto livre)

**Files:**
- Create: `backend/src/main/resources/db/migration/V12__adiciona_regiao_atuacao_ao_usuario.sql`
- Modify: `entity/Usuario.java`, `dto/UsuarioResponseDto.java`, `dto/AtualizarUsuarioRequestDto.java`, `service/UsuarioService.java`
- Test: `integracao/UsuarioIntegracaoTest.java`, `service/AutenticacaoServiceTest.java`

**Interfaces:**
- Produces: `Usuario.getRegiaoAtuacao()/setRegiaoAtuacao(String)`; `UsuarioResponseDto` passa a ter o construtor `(UUID id, String nome, String email, Perfil perfil, String regiaoAtuacao, String fotoVersao)` e os getters `getRegiaoAtuacao()`, `getFotoVersao()` (este último é preenchido na Tarefa 8; aqui fica sempre `null`); `AtualizarUsuarioRequestDto(String nome, String regiaoAtuacao)`. JSON de `PUT /usuarios/me`: `{"nome": "...", "regiaoAtuacao": "..." | null}`; ausente ou em branco limpa o campo.

- [ ] **Step 1: Escrever os testes**

Em `UsuarioIntegracaoTest`, acrescentar `import static org.hamcrest.Matchers.nullValue;` e:

```java
    @Test
    void putSalvaARegiaoDeAtuacaoSemEspacosEGetDevolve() throws Exception {
        Usuario ana = criar(Perfil.CIDADAO);

        mockMvc.perform(put("/api/v1/usuarios/me").header("Authorization", bearer(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Ana\",\"regiaoAtuacao\":\"  Boa Vista, Recife \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regiaoAtuacao").value("Boa Vista, Recife"));

        mockMvc.perform(get("/api/v1/usuarios/me").header("Authorization", bearer(ana)))
                .andExpect(jsonPath("$.regiaoAtuacao").value("Boa Vista, Recife"));
    }

    @Test
    void putSemRegiaoOuEmBrancoLimpaARegiao() throws Exception {
        Usuario ana = criar(Perfil.CIDADAO);
        ana.setRegiaoAtuacao("Boa Vista");
        usuarioRepository.save(ana);

        mockMvc.perform(put("/api/v1/usuarios/me").header("Authorization", bearer(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Ana\",\"regiaoAtuacao\":\"   \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regiaoAtuacao").value(nullValue()));

        assertThat(usuarioRepository.findById(ana.getId()).orElseThrow().getRegiaoAtuacao()).isNull();
    }

    @Test
    void putComRegiaoAcimaDe120CaracteresRetorna400() throws Exception {
        Usuario ana = criar(Perfil.CIDADAO);

        mockMvc.perform(put("/api/v1/usuarios/me").header("Authorization", bearer(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Ana\",\"regiaoAtuacao\":\"" + "a".repeat(121) + "\"}"))
                .andExpect(status().isBadRequest());
    }
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=UsuarioIntegracaoTest`
Expected: falha de compilação (`setRegiaoAtuacao` não existe).

- [ ] **Step 3: Migration**

`backend/src/main/resources/db/migration/V12__adiciona_regiao_atuacao_ao_usuario.sql`:

```sql
-- Região de atuação informada pelo próprio usuário (texto livre, opcional, visível só para ele).
ALTER TABLE usuario ADD COLUMN regiao_atuacao VARCHAR(120);
```

- [ ] **Step 4: Entidade, DTOs e serviço**

Em `Usuario.java`, novo campo e acessores:

```java
    @Column(name = "regiao_atuacao", length = 120)
    private String regiaoAtuacao;

    public String getRegiaoAtuacao() {
        return regiaoAtuacao;
    }

    public void setRegiaoAtuacao(String regiaoAtuacao) {
        this.regiaoAtuacao = regiaoAtuacao;
    }
```

`UsuarioResponseDto.java` inteiro:

```java
package br.com.perimetro.dto;

import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Usuario;

import java.util.UUID;

public class UsuarioResponseDto {

    private final UUID id;
    private final String nome;
    private final String email;
    private final Perfil perfil;
    private final String regiaoAtuacao;
    // Muda a cada foto nova; o frontend usa como ?v= para não mostrar a foto antiga do cache. Nulo = sem foto.
    private final String fotoVersao;

    public UsuarioResponseDto(UUID id, String nome, String email, Perfil perfil, String regiaoAtuacao,
                              String fotoVersao) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.perfil = perfil;
        this.regiaoAtuacao = regiaoAtuacao;
        this.fotoVersao = fotoVersao;
    }

    public static UsuarioResponseDto de(Usuario usuario) {
        return new UsuarioResponseDto(usuario.getId(), usuario.getNome(), usuario.getEmail(), usuario.getPerfil(),
                usuario.getRegiaoAtuacao(), null);
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    public Perfil getPerfil() {
        return perfil;
    }

    public String getRegiaoAtuacao() {
        return regiaoAtuacao;
    }

    public String getFotoVersao() {
        return fotoVersao;
    }
}
```

Em `AutenticacaoServiceTest.java` (linha 39), completar o construtor: `new UsuarioResponseDto(UUID.randomUUID(), "Ana", "ana@exemplo.com", Perfil.CIDADAO, null, null)`.

`AtualizarUsuarioRequestDto.java`: acrescentar o campo e trocar o construtor:

```java
    @Size(max = 120, message = "deve ter no máximo 120 caracteres")
    private final String regiaoAtuacao;

    public AtualizarUsuarioRequestDto(String nome, String regiaoAtuacao) {
        this.nome = nome;
        this.regiaoAtuacao = regiaoAtuacao;
    }

    public String getRegiaoAtuacao() {
        return regiaoAtuacao;
    }
```

Em `UsuarioService.atualizar`:

```java
    /** Nome e região de atuação; e-mail e perfil nunca vêm do corpo da requisição. */
    @Transactional
    public UsuarioResponseDto atualizar(UUID id, AtualizarUsuarioRequestDto dto) {
        Usuario usuario = carregar(id);
        usuario.setNome(dto.getNome().trim());
        usuario.setRegiaoAtuacao(textoOuNulo(dto.getRegiaoAtuacao()));
        return UsuarioResponseDto.de(usuarioRepository.save(usuario));
    }

    private static String textoOuNulo(String texto) {
        if (texto == null) {
            return null;
        }
        String limpo = texto.trim();
        return limpo.isEmpty() ? null : limpo;
    }
```

- [ ] **Step 5: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=UsuarioIntegracaoTest+AutenticacaoServiceTest+AutenticacaoIntegracaoTest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/src/main/resources/db/migration/V12__adiciona_regiao_atuacao_ao_usuario.sql backend/src/main/java/br/com/perimetro/entity/Usuario.java backend/src/main/java/br/com/perimetro/dto/UsuarioResponseDto.java backend/src/main/java/br/com/perimetro/dto/AtualizarUsuarioRequestDto.java backend/src/main/java/br/com/perimetro/service/UsuarioService.java backend/src/test/java/br/com/perimetro/integracao/UsuarioIntegracaoTest.java backend/src/test/java/br/com/perimetro/service/AutenticacaoServiceTest.java
git commit -m "Adiciona a regiao de atuacao em texto livre ao perfil (V12)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Foto de perfil (só o dono vê)

**Files:**
- Create: `backend/src/main/resources/db/migration/V13__adiciona_foto_perfil_ao_usuario.sql`, `service/ImagemRecebida.java`, `service/FotoPerfilService.java`
- Modify: `entity/Usuario.java`, `dto/UsuarioResponseDto.java` (método `de`), `service/TipoImagem.java`, `service/FotoService.java` (método `enviar`), `controller/UsuarioController.java`
- Test: `integracao/FotoPerfilIntegracaoTest.java`, `service/TipoImagemTest.java`

**Interfaces:**
- Consumes: `AposCommit.executar` (Tarefa 1).
- Produces:
  - `ImagemRecebida.validar(MultipartFile): ImagemRecebida` (record `bytes`, `tipo`) e `novoNomeDeArquivo(): String`.
  - `TipoImagem.daExtensao(String nomeArquivo): Optional<TipoImagem>`.
  - `FotoPerfilService.enviar(UUID usuarioId, MultipartFile arquivo): UsuarioResponseDto`, `carregarFoto(UUID usuarioId): FotoPerfil(Resource conteudo, String tipoConteudo)`, `remover(UUID usuarioId): void`, `descartarArquivoDe(Usuario usuario): void` (usada na Tarefa 9).
  - API: `POST /api/v1/usuarios/me/foto` (multipart, campo `arquivo`) → 200 com `UsuarioResponseDto`; `GET /api/v1/usuarios/me/foto` → imagem, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, 404 sem foto; `DELETE /api/v1/usuarios/me/foto` → 204.
  - `UsuarioResponseDto.fotoVersao` = nome do arquivo sem extensão (UUID) ou `null`.

- [ ] **Step 1: Teste unitário de `TipoImagem.daExtensao`**

Em `TipoImagemTest.java`:

```java
    @Test
    void reconheceOTipoPelaExtensaoDoNomeGravado() {
        assertThat(TipoImagem.daExtensao("abc.jpg")).contains(TipoImagem.JPEG);
        assertThat(TipoImagem.daExtensao("abc.png")).contains(TipoImagem.PNG);
        assertThat(TipoImagem.daExtensao("abc.webp")).contains(TipoImagem.WEBP);
        assertThat(TipoImagem.daExtensao("abc.gif")).isEmpty();
    }
```

- [ ] **Step 2: Testes de integração**

`backend/src/test/java/br/com/perimetro/integracao/FotoPerfilIntegracaoTest.java`:

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.service.TokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FotoPerfilIntegracaoTest extends IntegracaoBase {

    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};

    @Autowired
    private TokenService tokenService;

    private Usuario criar(String email) {
        return usuarioRepository.save(new Usuario("Ana", email, "hash", Perfil.CIDADAO));
    }

    private String bearer(Usuario usuario) {
        return "Bearer " + tokenService.gerar(usuario).getToken();
    }

    private String enviar(String bearer, byte[] conteudo) throws Exception {
        return mockMvc.perform(multipart("/api/v1/usuarios/me/foto")
                        .file(new MockMultipartFile("arquivo", "eu.png", "image/png", conteudo))
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private String arquivoGravado(Usuario usuario) {
        return usuarioRepository.findById(usuario.getId()).orElseThrow().getFotoArquivo();
    }

    @Test
    void enviaEDevolveAFotoSemCacheSoParaODono() throws Exception {
        Usuario ana = criar("ana@exemplo.com");

        String resposta = enviar(bearer(ana), PNG);

        String versao = objectMapper.readTree(resposta).get("fotoVersao").asString();
        assertThat(versao).matches("[0-9a-f-]{36}");
        assertThat(arquivoGravado(ana)).isEqualTo(versao + ".png");
        mockMvc.perform(get("/api/v1/usuarios/me/foto").header("Authorization", bearer(ana)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", "no-store"));
    }

    @Test
    void outroUsuarioNaoVeAFotoDeNinguem() throws Exception {
        Usuario ana = criar("ana@exemplo.com");
        Usuario bia = criar("bia@exemplo.com");
        enviar(bearer(ana), PNG);

        mockMvc.perform(get("/api/v1/usuarios/me/foto").header("Authorization", bearer(bia)))
                .andExpect(status().isNotFound());
    }

    @Test
    void fotoNovaSubstituiEApagaAAnteriorDoDisco() throws Exception {
        Usuario ana = criar("ana@exemplo.com");
        enviar(bearer(ana), PNG);
        String anterior = arquivoGravado(ana);

        enviar(bearer(ana), PNG);

        assertThat(arquivoGravado(ana)).isNotEqualTo(anterior);
        assertThat(Files.exists(PASTA_UPLOAD.resolve(anterior))).isFalse();
        assertThat(Files.exists(PASTA_UPLOAD.resolve(arquivoGravado(ana)))).isTrue();
    }

    @Test
    void textoDisfarcadoDeImagemRetorna400() throws Exception {
        Usuario ana = criar("ana@exemplo.com");

        mockMvc.perform(multipart("/api/v1/usuarios/me/foto")
                        .file(new MockMultipartFile("arquivo", "eu.png", "image/png",
                                "não sou imagem".getBytes(StandardCharsets.UTF_8)))
                        .header("Authorization", bearer(ana)))
                .andExpect(status().isBadRequest());

        assertThat(arquivoGravado(ana)).isNull();
    }

    @Test
    void removerApagaOArquivoELimpaAVersao() throws Exception {
        Usuario ana = criar("ana@exemplo.com");
        enviar(bearer(ana), PNG);
        String arquivo = arquivoGravado(ana);

        mockMvc.perform(delete("/api/v1/usuarios/me/foto").header("Authorization", bearer(ana)))
                .andExpect(status().isNoContent());

        assertThat(arquivoGravado(ana)).isNull();
        assertThat(Files.exists(PASTA_UPLOAD.resolve(arquivo))).isFalse();
        mockMvc.perform(get("/api/v1/usuarios/me").header("Authorization", bearer(ana)))
                .andExpect(jsonPath("$.fotoVersao").doesNotExist());
    }

    @Test
    void semTokenRetorna401() throws Exception {
        mockMvc.perform(get("/api/v1/usuarios/me/foto")).andExpect(status().isUnauthorized());
    }
}
```

Observação: se o Jackson serializar `fotoVersao: null` em vez de omitir, trocar `doesNotExist()` por `value(org.hamcrest.Matchers.nullValue())` (o padrão do projeto é serializar nulos — conferir no Step 3).

- [ ] **Step 3: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=TipoImagemTest+FotoPerfilIntegracaoTest`
Expected: falha de compilação (`daExtensao`, `getFotoArquivo` não existem).

- [ ] **Step 4: Migration e entidade**

`backend/src/main/resources/db/migration/V13__adiciona_foto_perfil_ao_usuario.sql`:

```sql
-- Nome (UUID + extensão) do arquivo da foto de perfil no armazenamento; nulo = sem foto.
ALTER TABLE usuario ADD COLUMN foto_arquivo VARCHAR(80) UNIQUE;
```

Em `Usuario.java`:

```java
    @Column(name = "foto_arquivo", length = 80, unique = true)
    private String fotoArquivo;

    public String getFotoArquivo() {
        return fotoArquivo;
    }

    public void definirFotoArquivo(String fotoArquivo) {
        this.fotoArquivo = fotoArquivo;
    }
```

Em `UsuarioResponseDto.de`, trocar o último argumento `null` por `versaoDaFoto(usuario.getFotoArquivo())` e acrescentar:

```java
    private static String versaoDaFoto(String arquivo) {
        if (arquivo == null) {
            return null;
        }
        int ponto = arquivo.lastIndexOf('.');
        return ponto < 0 ? arquivo : arquivo.substring(0, ponto);
    }
```

- [ ] **Step 5: `TipoImagem.daExtensao` e `ImagemRecebida`**

Em `TipoImagem.java`:

```java
    /** Tipo de um arquivo já gravado (o nome é sempre UUID + extensão escolhida pelo próprio sistema). */
    public static Optional<TipoImagem> daExtensao(String nomeArquivo) {
        String extensao = nomeArquivo.substring(nomeArquivo.lastIndexOf('.') + 1);
        return Arrays.stream(values()).filter(tipo -> tipo.extensao.equals(extensao)).findFirst();
    }
```

`backend/src/main/java/br/com/perimetro/service/ImagemRecebida.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.exception.ArquivoInvalidoException;
import br.com.perimetro.exception.ArquivoMuitoGrandeException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.UUID;

/** Imagem enviada e já validada: não vazia, até 5 MB e JPEG/PNG/WebP pela assinatura dos bytes. */
public record ImagemRecebida(byte[] bytes, TipoImagem tipo) {

    public static final long TAMANHO_MAXIMO_BYTES = 5L * 1024 * 1024;

    public static ImagemRecebida validar(MultipartFile arquivo) {
        if (arquivo.isEmpty()) {
            throw new ArquivoInvalidoException("O arquivo da foto está vazio");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO_BYTES) {
            throw new ArquivoMuitoGrandeException("A foto deve ter no máximo 5 MB");
        }
        byte[] bytes;
        try {
            bytes = arquivo.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        TipoImagem tipo = TipoImagem.detectar(bytes)
                .orElseThrow(() -> new ArquivoInvalidoException("Envie uma imagem JPEG, PNG ou WebP"));
        return new ImagemRecebida(bytes, tipo);
    }

    /** Nome gravado no disco: nunca vem do nome enviado pelo usuário. */
    public String novoNomeDeArquivo() {
        return UUID.randomUUID() + "." + tipo.extensao();
    }
}
```

- [ ] **Step 6: `FotoService.enviar` passa a usar `ImagemRecebida`**

Trocar `public static final long TAMANHO_MAXIMO_BYTES = 5L * 1024 * 1024;` por `public static final long TAMANHO_MAXIMO_BYTES = ImagemRecebida.TAMANHO_MAXIMO_BYTES;` e, em `enviar`, substituir do `if (arquivo.isEmpty())` até `armazenamento.salvar(nome, bytes);` por:

```java
        if (fotoRepository.countByOcorrenciaId(ocorrenciaId) >= LIMITE_FOTOS_POR_OCORRENCIA) {
            throw new LimiteFotosException(
                    "Cada ocorrência aceita no máximo " + LIMITE_FOTOS_POR_OCORRENCIA + " fotos");
        }
        ImagemRecebida imagem = ImagemRecebida.validar(arquivo);
        String nome = imagem.novoNomeDeArquivo();
        armazenamento.salvar(nome, imagem.bytes());
```

e no `saveAndFlush`: `new Foto(ocorrencia, nome, imagem.tipo().contentType(), imagem.bytes().length)`. Remover os imports que ficarem sem uso (`IOException`, `UncheckedIOException`, `ArquivoInvalidoException`, `ArquivoMuitoGrandeException`).

- [ ] **Step 7: `FotoPerfilService`**

`backend/src/main/java/br/com/perimetro/service/FotoPerfilService.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.dto.UsuarioResponseDto;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.exception.FotoNaoEncontradaException;
import br.com.perimetro.exception.SessaoInvalidaException;
import br.com.perimetro.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

/** Foto de perfil: uma por usuário, servida só ao próprio dono (D13). */
@Service
public class FotoPerfilService {

    private static final Logger LOGGER = LoggerFactory.getLogger(FotoPerfilService.class);

    public record FotoPerfil(Resource conteudo, String tipoConteudo) {
    }

    private final UsuarioRepository usuarioRepository;
    private final ArmazenamentoFoto armazenamento;

    public FotoPerfilService(UsuarioRepository usuarioRepository, ArmazenamentoFoto armazenamento) {
        this.usuarioRepository = usuarioRepository;
        this.armazenamento = armazenamento;
    }

    @Transactional
    public UsuarioResponseDto enviar(UUID usuarioId, MultipartFile arquivo) {
        Usuario usuario = buscarUsuario(usuarioId);
        ImagemRecebida imagem = ImagemRecebida.validar(arquivo);
        String novo = imagem.novoNomeDeArquivo();
        String anterior = usuario.getFotoArquivo();
        armazenamento.salvar(novo, imagem.bytes());
        try {
            usuario.definirFotoArquivo(novo);
            usuarioRepository.saveAndFlush(usuario);
        } catch (RuntimeException e) {
            armazenamento.remover(novo);
            throw e;
        }
        if (anterior != null) {
            AposCommit.executar(() -> removerSemFalhar(anterior));
        }
        return UsuarioResponseDto.de(usuario);
    }

    @Transactional(readOnly = true)
    public FotoPerfil carregarFoto(UUID usuarioId) {
        String arquivo = buscarUsuario(usuarioId).getFotoArquivo();
        if (arquivo == null) {
            throw new FotoNaoEncontradaException("Você ainda não tem foto de perfil");
        }
        Resource conteudo = armazenamento.carregar(arquivo);
        if (!conteudo.exists()) {
            throw new FotoNaoEncontradaException("Você ainda não tem foto de perfil");
        }
        String tipo = TipoImagem.daExtensao(arquivo).map(TipoImagem::contentType)
                .orElse("application/octet-stream");
        return new FotoPerfil(conteudo, tipo);
    }

    @Transactional
    public void remover(UUID usuarioId) {
        Usuario usuario = buscarUsuario(usuarioId);
        if (usuario.getFotoArquivo() == null) {
            return;
        }
        descartarArquivoDe(usuario);
        usuario.definirFotoArquivo(null);
        usuarioRepository.save(usuario);
    }

    /** Agenda a remoção do arquivo da foto para depois do commit (também usado ao excluir a conta). */
    public void descartarArquivoDe(Usuario usuario) {
        String arquivo = usuario.getFotoArquivo();
        if (arquivo != null) {
            AposCommit.executar(() -> removerSemFalhar(arquivo));
        }
    }

    private void removerSemFalhar(String nome) {
        try {
            armazenamento.remover(nome);
        } catch (RuntimeException e) {
            LOGGER.warn("Não foi possível apagar o arquivo da foto de perfil {}", nome, e);
        }
    }

    private Usuario buscarUsuario(UUID usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new SessaoInvalidaException("Sessão inválida: usuário não existe mais"));
    }
}
```

- [ ] **Step 8: Rotas em `UsuarioController`**

Acrescentar os imports `br.com.perimetro.service.FotoPerfilService`, `br.com.perimetro.service.FotoPerfilService.FotoPerfil`, `org.springframework.core.io.Resource`, `org.springframework.http.CacheControl`, `org.springframework.http.MediaType`, `org.springframework.http.ResponseEntity`, `org.springframework.web.bind.annotation.DeleteMapping`, `org.springframework.web.bind.annotation.PostMapping`, `org.springframework.web.multipart.MultipartFile`; o campo e o construtor:

```java
    private final UsuarioService usuarioService;
    private final FotoPerfilService fotoPerfilService;

    public UsuarioController(UsuarioService usuarioService, FotoPerfilService fotoPerfilService) {
        this.usuarioService = usuarioService;
        this.fotoPerfilService = fotoPerfilService;
    }
```

e as rotas:

```java
    @PostMapping(value = "/me/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UsuarioResponseDto enviarMinhaFoto(Authentication autenticacao,
                                              @RequestParam("arquivo") MultipartFile arquivo) {
        return fotoPerfilService.enviar(idDe(autenticacao), arquivo);
    }

    @GetMapping("/me/foto")
    public ResponseEntity<Resource> minhaFoto(Authentication autenticacao) {
        FotoPerfil foto = fotoPerfilService.carregarFoto(idDe(autenticacao));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.tipoConteudo()))
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .body(foto.conteudo());
    }

    @DeleteMapping("/me/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerMinhaFoto(Authentication autenticacao) {
        fotoPerfilService.remover(idDe(autenticacao));
    }
```

- [ ] **Step 9: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=TipoImagemTest+FotoPerfilIntegracaoTest+FotoIntegracaoTest+UsuarioIntegracaoTest`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add backend/src/main/resources/db/migration/V13__adiciona_foto_perfil_ao_usuario.sql backend/src/main/java/br/com/perimetro/entity/Usuario.java backend/src/main/java/br/com/perimetro/dto/UsuarioResponseDto.java backend/src/main/java/br/com/perimetro/service/TipoImagem.java backend/src/main/java/br/com/perimetro/service/ImagemRecebida.java backend/src/main/java/br/com/perimetro/service/FotoService.java backend/src/main/java/br/com/perimetro/service/FotoPerfilService.java backend/src/main/java/br/com/perimetro/controller/UsuarioController.java backend/src/test/java/br/com/perimetro/integracao/FotoPerfilIntegracaoTest.java backend/src/test/java/br/com/perimetro/service/TipoImagemTest.java
git commit -m "Adiciona a foto de perfil visivel so para o dono (V13) e extrai a validacao de imagem

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Excluir conta (anonimiza as contribuições)

**Files:**
- Create: `service/SessaoUsuario.java`, `exception/UltimoAdministradorException.java`, `dto/ExcluirContaRequestDto.java`
- Modify: `repository/UsuarioRepository.java`, `service/UsuarioService.java`, `service/AvaliacaoService.java`, `service/TrechoService.java`, `controller/UsuarioController.java`, `exception/GlobalExceptionHandler.java`
- Test: `integracao/ExcluirContaIntegracaoTest.java`, `service/AvaliacaoServiceTest.java`, `service/TrechoServiceTest.java`

**Interfaces:**
- Consumes: `FotoPerfilService.descartarArquivoDe(Usuario)` (Tarefa 8).
- Produces: `DELETE /api/v1/usuarios/me` com corpo `{"senha": "..."}` → 204; senha errada → 400 `"Senha incorreta"`; sem senha → 400; último administrador → 409 `"O único administrador não pode excluir a própria conta"`. `SessaoUsuario.exigirUsuarioExistente(UUID)` → `SessaoInvalidaException` (401). Construtores novos: `AvaliacaoService(AvaliacaoRepository, TrechoRepository, SessaoUsuario)`, `TrechoService(TrechoRepository, RegiaoRepository, SessaoUsuario)`.

- [ ] **Step 1: Testes de integração**

`backend/src/test/java/br/com/perimetro/integracao/ExcluirContaIntegracaoTest.java`:

```java
package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.dto.PontoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.repository.CategoriaOcorrenciaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExcluirContaIntegracaoTest extends IntegracaoBase {

    private static final String SENHA = "senha-segura";
    private static final String NOTAS = "{\"notaCalcada\":6,\"notaAcessibilidade\":6,\"notaIluminacao\":6,"
            + "\"notaArborizacao\":6,\"notaTravessias\":6,\"notaMobiliario\":6}";
    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};

    @Autowired
    private CategoriaOcorrenciaRepository categoriaRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private record Conta(UUID id, String bearer) {
    }

    // Cadastra pela API para o hash ser um BCrypt de verdade.
    private Conta cadastrar(String email) throws Exception {
        String resposta = mockMvc.perform(post("/api/v1/auth/registrar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Ana\",\"email\":\"" + email + "\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(resposta);
        return new Conta(UUID.fromString(json.get("usuario").get("id").asString()),
                "Bearer " + json.get("token").asString());
    }

    private Conta administrador(String email) throws Exception {
        usuarioRepository.save(new Usuario("Admin", email, passwordEncoder.encode(SENHA), Perfil.ADMINISTRADOR));
        String resposta = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(resposta);
        return new Conta(UUID.fromString(json.get("usuario").get("id").asString()),
                "Bearer " + json.get("token").asString());
    }

    private ResultActions excluir(String bearer, String corpo) throws Exception {
        return mockMvc.perform(delete("/api/v1/usuarios/me")
                .header("Authorization", bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private Trecho trechoDe(UUID autorId) {
        Regiao regiao = regiaoRepository.save(new Regiao("Recife Antigo"));
        Trecho trecho = new Trecho("Rua da Aurora", List.of(new PontoDto(-8.06, -34.87)), -8.06, -34.87,
                AtivoInativo.ATIVO, regiao);
        trecho.registrarAutor(autorId);
        return trechoRepository.save(trecho);
    }

    @Test
    void excluirComASenhaApagaAContaEAnonimizaAsContribuicoes() throws Exception {
        Conta ana = cadastrar("ana@exemplo.com");
        Trecho trecho = trechoDe(ana.id());
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId()).header("Authorization", ana.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(NOTAS))
                .andExpect(status().isCreated());
        UUID categoria = categoriaRepository.findAllByOrderByNomeAsc().get(0).getId();
        mockMvc.perform(post("/api/v1/trechos/{id}/ocorrencias", trecho.getId()).header("Authorization", ana.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoriaId\":\"" + categoria + "\",\"descricao\":\"x\"}"))
                .andExpect(status().isCreated());
        BigDecimal indiceAntes = trechoRepository.findById(trecho.getId()).orElseThrow().getIndiceAtual();

        excluir(ana.bearer(), "{\"senha\":\"" + SENHA + "\"}").andExpect(status().isNoContent());

        assertThat(usuarioRepository.findById(ana.id())).isEmpty();
        assertThat(avaliacaoRepository.findAll()).singleElement()
                .satisfies(a -> assertThat(a.getUsuarioId()).isNull());
        assertThat(ocorrenciaRepository.findAll()).singleElement()
                .satisfies(o -> assertThat(o.getUsuarioId()).isNull());
        Trecho depois = trechoRepository.findById(trecho.getId()).orElseThrow();
        assertThat(depois.getCriadoPorId()).isNull();
        assertThat(depois.getIndiceAtual()).isEqualByComparingTo(indiceAntes);
        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ana@exemplo.com\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void excluirApagaAFotoDePerfilDoDisco() throws Exception {
        Conta ana = cadastrar("ana@exemplo.com");
        mockMvc.perform(multipart("/api/v1/usuarios/me/foto")
                        .file(new MockMultipartFile("arquivo", "eu.png", "image/png", PNG))
                        .header("Authorization", ana.bearer()))
                .andExpect(status().isOk());
        String arquivo = usuarioRepository.findById(ana.id()).orElseThrow().getFotoArquivo();

        excluir(ana.bearer(), "{\"senha\":\"" + SENHA + "\"}").andExpect(status().isNoContent());

        assertThat(Files.exists(PASTA_UPLOAD.resolve(arquivo))).isFalse();
    }

    @Test
    void senhaErradaRetorna400EMantemAConta() throws Exception {
        Conta ana = cadastrar("ana@exemplo.com");

        excluir(ana.bearer(), "{\"senha\":\"senha-errada-1\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Senha incorreta"));

        assertThat(usuarioRepository.findById(ana.id())).isPresent();
    }

    @Test
    void semSenhaRetorna400() throws Exception {
        Conta ana = cadastrar("ana@exemplo.com");

        excluir(ana.bearer(), "{}").andExpect(status().isBadRequest());
    }

    @Test
    void unicoAdministradorNaoPodeSeExcluir() throws Exception {
        Conta admin = administrador("admin@exemplo.com");

        excluir(admin.bearer(), "{\"senha\":\"" + SENHA + "\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("O único administrador não pode excluir a própria conta"));
    }

    @Test
    void comDoisAdministradoresUmPodeSair() throws Exception {
        Conta admin = administrador("admin@exemplo.com");
        administrador("outro-admin@exemplo.com");

        excluir(admin.bearer(), "{\"senha\":\"" + SENHA + "\"}").andExpect(status().isNoContent());
    }

    @Test
    void tokenDeContaExcluidaNaoAvaliaMaisERecebe401() throws Exception {
        Conta ana = cadastrar("ana@exemplo.com");
        Trecho trecho = trechoDe(null);
        excluir(ana.bearer(), "{\"senha\":\"" + SENHA + "\"}").andExpect(status().isNoContent());

        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId()).header("Authorization", ana.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content(NOTAS))
                .andExpect(status().isUnauthorized());
    }
}
```

- [ ] **Step 2: Testes unitários da checagem de sessão**

Em `AvaliacaoServiceTest.java` e `TrechoServiceTest.java`, todas as construções passam a receber o verificador (rodar em `backend/`):

```bash
sed -i 's/new AvaliacaoService(avaliacaoRepository, trechoRepository)/new AvaliacaoService(avaliacaoRepository, trechoRepository, mock(SessaoUsuario.class))/' src/test/java/br/com/perimetro/service/AvaliacaoServiceTest.java
sed -i 's/new TrechoService(trechoRepository, regiaoRepository)/new TrechoService(trechoRepository, regiaoRepository, mock(SessaoUsuario.class))/' src/test/java/br/com/perimetro/service/TrechoServiceTest.java
```

(`mock` já é importado nos dois arquivos; `SessaoUsuario` está no mesmo pacote.) Acrescentar em `AvaliacaoServiceTest`, com os imports `br.com.perimetro.exception.SessaoInvalidaException` e `static org.mockito.Mockito.doThrow`:

```java
    @Test
    void usuarioQueNaoExisteMaisNaoAvalia() {
        AvaliacaoRepository avaliacaoRepository = mock(AvaliacaoRepository.class);
        TrechoRepository trechoRepository = mock(TrechoRepository.class);
        SessaoUsuario sessao = mock(SessaoUsuario.class);
        UUID usuarioId = UUID.randomUUID();
        doThrow(new SessaoInvalidaException("Sessão inválida: usuário não existe mais"))
                .when(sessao).exigirUsuarioExistente(usuarioId);
        AvaliacaoService service = new AvaliacaoService(avaliacaoRepository, trechoRepository, sessao);

        assertThatThrownBy(() -> service.criar(UUID.randomUUID(), notas(5), usuarioId))
                .isInstanceOf(SessaoInvalidaException.class);
        verify(avaliacaoRepository, never()).save(any());
    }
```

e em `TrechoServiceTest`, com os mesmos imports (o `TrechoRequestDto` de exemplo é o mesmo usado no primeiro teste do arquivo; copiar os argumentos dele):

```java
    @Test
    void usuarioQueNaoExisteMaisNaoCriaTrecho() {
        TrechoRepository trechoRepository = mock(TrechoRepository.class);
        RegiaoRepository regiaoRepository = mock(RegiaoRepository.class);
        SessaoUsuario sessao = mock(SessaoUsuario.class);
        UUID usuarioId = UUID.randomUUID();
        doThrow(new SessaoInvalidaException("Sessão inválida: usuário não existe mais"))
                .when(sessao).exigirUsuarioExistente(usuarioId);
        TrechoService service = new TrechoService(trechoRepository, regiaoRepository, sessao);

        assertThatThrownBy(() -> service.criar(requisicaoValida(), usuarioId))
                .isInstanceOf(SessaoInvalidaException.class);
        verify(trechoRepository, never()).save(any());
    }
```

Onde `requisicaoValida()` é um método auxiliar novo no `TrechoServiceTest` que devolve exatamente o `new TrechoRequestDto(...)` do primeiro teste do arquivo (linha 44); se o arquivo já tiver um auxiliar equivalente, usar o existente.

- [ ] **Step 3: Rodar e ver falhar**

Run: `.\mvnw.cmd test -Dtest=ExcluirContaIntegracaoTest+AvaliacaoServiceTest+TrechoServiceTest`
Expected: falha de compilação (`SessaoUsuario` não existe).

- [ ] **Step 4: `SessaoUsuario` e uso nos serviços**

`backend/src/main/java/br/com/perimetro/service/SessaoUsuario.java`:

```java
package br.com.perimetro.service;

import br.com.perimetro.exception.SessaoInvalidaException;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * O token de uma conta excluída vale até expirar (2 h). Quem grava autor confere se o usuário ainda
 * existe, para responder 401 em vez de deixar vazar um 409 de chave estrangeira.
 */
@Component
public class SessaoUsuario {

    private final UsuarioRepository usuarioRepository;

    public SessaoUsuario(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public void exigirUsuarioExistente(UUID usuarioId) {
        if (!usuarioRepository.existsById(usuarioId)) {
            throw new SessaoInvalidaException("Sessão inválida: usuário não existe mais");
        }
    }
}
```

Em `AvaliacaoService`: novo campo `private final SessaoUsuario sessaoUsuario;`, construtor `AvaliacaoService(AvaliacaoRepository avaliacaoRepository, TrechoRepository trechoRepository, SessaoUsuario sessaoUsuario)` e, na primeira linha de `criar`: `sessaoUsuario.exigirUsuarioExistente(usuarioId);`.

Em `TrechoService`: idem — campo, construtor `TrechoService(TrechoRepository trechoRepository, RegiaoRepository regiaoRepository, SessaoUsuario sessaoUsuario)` e, na primeira linha de `criar`: `sessaoUsuario.exigirUsuarioExistente(usuarioId);`.

- [ ] **Step 5: Exceção, DTO e repositório**

`exception/UltimoAdministradorException.java`:

```java
package br.com.perimetro.exception;

public class UltimoAdministradorException extends RuntimeException {

    public UltimoAdministradorException(String mensagem) {
        super(mensagem);
    }
}
```

Em `GlobalExceptionHandler`, ao lado dos outros 409 (seguir o formato dos handlers existentes, que montam `new ErroResponseDto(excecao.getMessage(), LocalDateTime.now())`):

```java
    @ExceptionHandler(UltimoAdministradorException.class)
    public ResponseEntity<ErroResponseDto> tratarUltimoAdministrador(UltimoAdministradorException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }
```

`dto/ExcluirContaRequestDto.java`:

```java
package br.com.perimetro.dto;

import jakarta.validation.constraints.NotBlank;

public record ExcluirContaRequestDto(@NotBlank(message = "é obrigatória") String senha) {
}
```

Em `UsuarioRepository`: `long countByPerfil(Perfil perfil);` (import `br.com.perimetro.entity.Perfil`).

- [ ] **Step 6: `UsuarioService.excluir` e rota**

Em `UsuarioService`: novo campo `private final FotoPerfilService fotoPerfilService;` como último parâmetro do construtor, os imports `ExcluirContaRequestDto`, `Perfil`, `UltimoAdministradorException`, e:

```java
    /**
     * Exclui a conta (D12): as contribuições ficam sem autor pelas FKs ON DELETE SET NULL, o índice dos
     * trechos não muda e a foto de perfil é apagada depois do commit. O último administrador não sai.
     */
    @Transactional
    public void excluir(UUID id, ExcluirContaRequestDto dto) {
        Usuario usuario = carregar(id);
        if (!passwordEncoder.matches(dto.senha(), usuario.getSenhaHash())) {
            throw new SenhaInvalidaException("Senha incorreta");
        }
        if (usuario.getPerfil() == Perfil.ADMINISTRADOR
                && usuarioRepository.countByPerfil(Perfil.ADMINISTRADOR) <= 1) {
            throw new UltimoAdministradorException("O único administrador não pode excluir a própria conta");
        }
        fotoPerfilService.descartarArquivoDe(usuario);
        usuarioRepository.delete(usuario);
    }
```

Em `UsuarioController` (imports `ExcluirContaRequestDto`):

```java
    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirMinhaConta(Authentication autenticacao, @Valid @RequestBody ExcluirContaRequestDto dto) {
        usuarioService.excluir(idDe(autenticacao), dto);
    }
```

- [ ] **Step 7: Rodar e ver passar**

Run: `.\mvnw.cmd test -Dtest=ExcluirContaIntegracaoTest+AvaliacaoServiceTest+TrechoServiceTest+UsuarioIntegracaoTest+AvaliacaoIntegracaoTest+TrechoIntegracaoTest`
Expected: PASS. Se `excluirComASenhaApagaAContaEAnonimizaAsContribuicoes` falhar por violação de chave estrangeira, conferir que V5/V6/V8 têm `ON DELETE SET NULL` (têm) e que nada no contexto JPA mantém uma referência gerenciada ao usuário.

- [ ] **Step 8: Suíte completa do backend**

Run: `.\mvnw.cmd test`
Expected: PASS, cerca de 223 + 30 testes.

- [ ] **Step 9: Commit**

```bash
git add backend/src/main/java/br/com/perimetro backend/src/test/java/br/com/perimetro
git commit -m "Permite excluir a propria conta anonimizando as contribuicoes, com 401 para token de conta excluida

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

(Antes do `git add` amplo, rodar `git status` e confirmar que só entram os arquivos desta tarefa.)

---

## Fase 4 — Frontend da conta

### Task 10: Região de atuação no "Dados da conta"

**Files:**
- Modify: `frontend/src/components/perfil/DadosConta.jsx`, `frontend/src/services/authService.js`, `frontend/src/config/authConfig.js`
- Test: `frontend/src/components/perfil/DadosConta.test.jsx`

**Interfaces:**
- Consumes: `PUT /usuarios/me` com `{ nome, regiaoAtuacao }` (Tarefa 7).
- Produces: `atualizarPerfil({ nome, regiaoAtuacao })`; `LIMITES_CONTA.regiaoMax = 120`.

- [ ] **Step 1: Ajustar e escrever os testes**

Em `DadosConta.test.jsx`, no teste "salva o nome novo e atualiza a sessão", trocar a expectativa por `expect(atualizarPerfil).toHaveBeenCalledWith({ nome: "Ana Maria", regiaoAtuacao: null });` e acrescentar:

```jsx
  it("mostra e salva a região de atuação sem espaços", async () => {
    useAuth.mockReturnValue({ usuario: { ...ana, regiaoAtuacao: "Boa Vista" }, atualizarUsuario });
    atualizarPerfil.mockResolvedValue({ ...ana, regiaoAtuacao: "Casa Amarela" });
    render(<DadosConta />);

    const campo = screen.getByLabelText("Região de atuação (opcional)");
    expect(campo.value).toBe("Boa Vista");

    fireEvent.change(campo, { target: { value: "  Casa Amarela " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(atualizarPerfil).toHaveBeenCalledWith({ nome: "Ana", regiaoAtuacao: "Casa Amarela" }));
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, regiaoAtuacao: "Casa Amarela" });
  });

  it("apagar a região envia nulo", async () => {
    useAuth.mockReturnValue({ usuario: { ...ana, regiaoAtuacao: "Boa Vista" }, atualizarUsuario });
    atualizarPerfil.mockResolvedValue({ ...ana, regiaoAtuacao: null });
    render(<DadosConta />);

    fireEvent.change(screen.getByLabelText("Região de atuação (opcional)"), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(atualizarPerfil).toHaveBeenCalledWith({ nome: "Ana", regiaoAtuacao: null }));
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/perfil/DadosConta.test.jsx`
Expected: FAIL (campo não existe; chamada sem `regiaoAtuacao`).

- [ ] **Step 3: Implementar**

`config/authConfig.js`: em `LIMITES_CONTA`, acrescentar `regiaoMax: 120,`.

`services/authService.js`:

```js
export async function atualizarPerfil({ nome, regiaoAtuacao }) {
  const resposta = await api.put("/usuarios/me", { nome, regiaoAtuacao });
  return resposta.data;
}
```

`DadosConta.jsx`: novo estado e cálculo de alteração:

```jsx
  const [regiao, setRegiao] = useState(usuario?.regiaoAtuacao ?? "");
```

```jsx
  const regiaoLimpa = regiao.trim() || null;
  const alterado = nome.trim() !== usuario.nome || regiaoLimpa !== (usuario.regiaoAtuacao ?? null);
```

(as duas linhas ficam depois do `if (!usuario) return null;`, substituindo o `alterado` atual). No envio:

```jsx
      const atualizado = await atualizarPerfil({ nome: nome.trim(), regiaoAtuacao: regiaoLimpa });
      atualizarUsuario(atualizado);
      setNome(atualizado.nome);
      setRegiao(atualizado.regiaoAtuacao ?? "");
      setSalvo(true);
```

E o campo, logo depois do `CampoTexto` do nome:

```jsx
        <CampoTexto
          id="perfil-regiao"
          rotulo="Região de atuação (opcional)"
          type="text"
          autoComplete="address-level2"
          maxLength={LIMITES_CONTA.regiaoMax}
          value={regiao}
          onChange={(evento) => {
            setRegiao(evento.target.value);
            setSalvo(false);
          }}
          ajuda="Bairro ou cidade onde você costuma caminhar. Só você vê."
        />
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/components/perfil/DadosConta.test.jsx src/pages/Perfil.test.jsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/perfil/DadosConta.jsx frontend/src/components/perfil/DadosConta.test.jsx frontend/src/services/authService.js frontend/src/config/authConfig.js
git commit -m "Mostra e edita a regiao de atuacao no perfil

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Foto de perfil e avatar

**Files:**
- Create: `frontend/src/hooks/useImagemProtegida.js` (+ `.test.js`), `frontend/src/utils/iniciais.js` (+ `.test.js`), `frontend/src/components/perfil/Avatar.jsx` (+ `.test.jsx`), `frontend/src/components/perfil/FotoPerfil.jsx` (+ `.test.jsx`)
- Modify: `frontend/src/hooks/useImagemAutenticada.js`, `frontend/src/services/usuarioService.js`, `frontend/src/components/AppNavbar.jsx`, `frontend/src/pages/Perfil.jsx`

**Interfaces:**
- Consumes: `POST/GET/DELETE /usuarios/me/foto`, `usuario.fotoVersao` (Tarefa 8).
- Produces: `useImagemProtegida(caminho: string | null): { url, erro }`; `iniciais(nome): string`; `<Avatar usuario tamanho="pequeno"|"grande" />`; `enviarFotoPerfil(arquivo): Promise<Usuario>`; `removerFotoPerfil(): Promise<void>`.

- [ ] **Step 1: Testes de `iniciais` e `useImagemProtegida`**

`frontend/src/utils/iniciais.test.js`:

```js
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
```

`frontend/src/hooks/useImagemProtegida.test.js`:

```js
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "../services/api";
import { useImagemProtegida } from "./useImagemProtegida";

vi.mock("../services/api", () => ({ default: { get: vi.fn() } }));

describe("useImagemProtegida", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:foto");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.resetAllMocks());

  it("sem caminho não faz requisição", () => {
    const { result } = renderHook(() => useImagemProtegida(null));
    expect(result.current).toEqual({ url: null, erro: null });
    expect(api.get).not.toHaveBeenCalled();
  });

  it("baixa o caminho como blob e expõe a URL", async () => {
    api.get.mockResolvedValue({ data: new Blob(["x"]) });
    const { result } = renderHook(() => useImagemProtegida("/usuarios/me/foto?v=1"));
    await waitFor(() => expect(result.current.url).toBe("blob:foto"));
    expect(api.get).toHaveBeenCalledWith("/usuarios/me/foto?v=1", { responseType: "blob" });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/utils/iniciais.test.js src/hooks/useImagemProtegida.test.js`
Expected: FAIL (módulos não existem).

- [ ] **Step 3: Implementar `iniciais` e `useImagemProtegida`; `useImagemAutenticada` vira atalho**

`frontend/src/utils/iniciais.js`:

```js
// "Ana Maria Souza" -> "AS"; usado no avatar quando não há foto.
export function iniciais(nome) {
  const partes = (nome ?? "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (partes[0][0] + ultima).toUpperCase();
}
```

`frontend/src/hooks/useImagemProtegida.js` (é o corpo atual de `useImagemAutenticada`, parametrizado pelo caminho):

```js
import { useEffect, useState } from "react";
import api from "../services/api";

// A <img> não envia o cabeçalho Authorization; imagens que exigem o token são baixadas via axios
// como blob e expostas por uma URL de objeto, revogada ao sair. `caminho` nulo = nada a baixar.
export function useImagemProtegida(caminho) {
  const [estado, setEstado] = useState({ caminho: null, url: null, erro: null });

  useEffect(() => {
    if (!caminho) return undefined;
    let cancelado = false;
    let urlCriada = null;
    api
      .get(caminho, { responseType: "blob" })
      .then((resposta) => {
        if (cancelado) return;
        urlCriada = URL.createObjectURL(resposta.data);
        setEstado({ caminho, url: urlCriada, erro: null });
      })
      .catch((erro) => {
        if (!cancelado) setEstado({ caminho, url: null, erro });
      });
    return () => {
      cancelado = true;
      if (urlCriada) URL.revokeObjectURL(urlCriada);
    };
  }, [caminho]);

  // Enquanto a imagem nova não chega, não devolve a URL da anterior.
  if (!caminho || estado.caminho !== caminho) return { url: null, erro: null };
  return { url: estado.url, erro: estado.erro };
}
```

`frontend/src/hooks/useImagemAutenticada.js` inteiro:

```js
import { useImagemProtegida } from "./useImagemProtegida";

// Foto de ocorrência: a de ocorrência oculta exige o token do dono.
export function useImagemAutenticada(fotoId) {
  return useImagemProtegida(`/fotos/${fotoId}`);
}
```

Run: `npx vitest run src/utils/iniciais.test.js src/hooks/useImagemProtegida.test.js src/hooks/useImagemAutenticada.test.js`
Expected: PASS (o teste antigo de `useImagemAutenticada` continua verde).

- [ ] **Step 4: Testes de `Avatar` e `FotoPerfil`**

`frontend/src/components/perfil/Avatar.test.jsx`:

```jsx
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
```

`frontend/src/components/perfil/FotoPerfil.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../../hooks/useAuth";
import { enviarFotoPerfil, removerFotoPerfil } from "../../services/usuarioService";
import FotoPerfil from "./FotoPerfil";

vi.mock("../../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../../services/usuarioService", () => ({ enviarFotoPerfil: vi.fn(), removerFotoPerfil: vi.fn() }));
vi.mock("../../hooks/useImagemProtegida", () => ({ useImagemProtegida: () => ({ url: null, erro: null }) }));

const ana = { id: "u1", nome: "Ana", email: "ana@exemplo.com", perfil: "CIDADAO", fotoVersao: null };

function arquivo(nome, tipo, tamanho = 1000) {
  const f = new File(["x"], nome, { type: tipo });
  Object.defineProperty(f, "size", { value: tamanho });
  return f;
}

describe("FotoPerfil", () => {
  let atualizarUsuario;

  beforeEach(() => {
    atualizarUsuario = vi.fn();
    useAuth.mockReturnValue({ usuario: ana, atualizarUsuario });
  });
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("avisa que só o dono vê e não mostra remover sem foto", () => {
    render(<FotoPerfil />);
    expect(screen.getByText("Só você vê esta foto.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remover foto" })).toBeNull();
  });

  it("envia a foto escolhida e atualiza a sessão", async () => {
    enviarFotoPerfil.mockResolvedValue({ ...ana, fotoVersao: "v1" });
    render(<FotoPerfil />);
    const escolhida = arquivo("eu.png", "image/png");

    fireEvent.change(screen.getByLabelText("Escolher foto"), { target: { files: [escolhida] } });

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Foto atualizada."));
    expect(enviarFotoPerfil).toHaveBeenCalledWith(escolhida);
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, fotoVersao: "v1" });
  });

  it("recusa tipo inválido sem chamar o servidor", () => {
    render(<FotoPerfil />);
    fireEvent.change(screen.getByLabelText("Escolher foto"), { target: { files: [arquivo("eu.gif", "image/gif")] } });
    expect(screen.getByRole("alert").textContent).toBe("Use uma imagem JPEG, PNG ou WebP.");
    expect(enviarFotoPerfil).not.toHaveBeenCalled();
  });

  it("remove a foto existente", async () => {
    useAuth.mockReturnValue({ usuario: { ...ana, fotoVersao: "v1" }, atualizarUsuario });
    removerFotoPerfil.mockResolvedValue();
    render(<FotoPerfil />);

    fireEvent.click(screen.getByRole("button", { name: "Remover foto" }));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Foto removida."));
    expect(atualizarUsuario).toHaveBeenCalledWith({ ...ana, fotoVersao: null });
  });

  it("mostra a mensagem do servidor quando o envio falha", async () => {
    enviarFotoPerfil.mockRejectedValue({ response: { data: { mensagem: "Envie uma imagem JPEG, PNG ou WebP" } } });
    render(<FotoPerfil />);
    fireEvent.change(screen.getByLabelText("Escolher foto"), { target: { files: [arquivo("eu.png", "image/png")] } });
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Envie uma imagem JPEG, PNG ou WebP"));
  });
});
```

- [ ] **Step 5: Rodar e ver falhar**

Run: `npx vitest run src/components/perfil/Avatar.test.jsx src/components/perfil/FotoPerfil.test.jsx`
Expected: FAIL (componentes não existem).

- [ ] **Step 6: Implementar serviço, `Avatar` e `FotoPerfil`**

Em `services/usuarioService.js`:

```js
export async function enviarFotoPerfil(arquivo) {
  const form = new FormData();
  form.append("arquivo", arquivo);
  return (await api.post("/usuarios/me/foto", form)).data;
}

export async function removerFotoPerfil() {
  await api.delete("/usuarios/me/foto");
}
```

`frontend/src/components/perfil/Avatar.jsx`:

```jsx
import { useImagemProtegida } from "../../hooks/useImagemProtegida";
import { iniciais } from "../../utils/iniciais";

const TAMANHOS = { pequeno: "h-7 w-7 text-xs", grande: "h-20 w-20 text-2xl" };

// Decorativo: o nome do usuário sempre aparece ao lado (ou no título do link), então alt vazio.
export default function Avatar({ usuario, tamanho = "pequeno" }) {
  const caminho = usuario?.fotoVersao ? `/usuarios/me/foto?v=${encodeURIComponent(usuario.fotoVersao)}` : null;
  const { url } = useImagemProtegida(caminho);
  const classe = `${TAMANHOS[tamanho]} shrink-0 rounded-full`;

  if (url) return <img src={url} alt="" className={`${classe} object-cover`} />;
  return (
    <span aria-hidden="true" className={`${classe} flex items-center justify-center bg-base-4 font-semibold text-texto`}>
      {iniciais(usuario?.nome)}
    </span>
  );
}
```

`frontend/src/components/perfil/FotoPerfil.jsx`:

```jsx
import { useState } from "react";
import { TIPOS_ACEITOS, validarFoto } from "../../config/ocorrenciaConfig";
import { useAuth } from "../../hooks/useAuth";
import { enviarFotoPerfil, removerFotoPerfil } from "../../services/usuarioService";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Avatar from "./Avatar";

const MENSAGEM_SEM_CONEXAO = "Não foi possível salvar a foto. Verifique a conexão e tente novamente.";

export default function FotoPerfil() {
  const { usuario, atualizarUsuario } = useAuth();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(null);

  if (!usuario) return null;

  async function executar(acao, mensagem) {
    setErro(null);
    setSucesso(null);
    setOcupado(true);
    try {
      await acao();
      setSucesso(mensagem);
    } catch (falha) {
      setErro(falha.response?.data?.mensagem ?? MENSAGEM_SEM_CONEXAO);
    } finally {
      setOcupado(false);
    }
  }

  function escolher(evento) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    const invalida = validarFoto(arquivo);
    if (invalida) {
      setSucesso(null);
      setErro(invalida);
      return;
    }
    executar(async () => atualizarUsuario(await enviarFotoPerfil(arquivo)), "Foto atualizada.");
  }

  function remover() {
    executar(async () => {
      await removerFotoPerfil();
      atualizarUsuario({ ...usuario, fotoVersao: null });
    }, "Foto removida.");
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold text-texto">Foto de perfil</h2>
      <p className="mt-1 text-sm text-texto-mute">Só você vê esta foto.</p>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Avatar usuario={usuario} tamanho="grande" />
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor="foto-perfil-arquivo"
            className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-base-4 px-4 py-2.5 text-sm font-medium text-texto hover:bg-hover-surface"
          >
            {ocupado ? "Enviando..." : "Escolher foto"}
          </label>
          <input
            id="foto-perfil-arquivo"
            type="file"
            accept={TIPOS_ACEITOS.join(",")}
            className="sr-only"
            onChange={escolher}
            disabled={ocupado}
          />
          {usuario.fotoVersao && (
            <Button type="button" variante="fantasma" onClick={remover} disabled={ocupado}>
              Remover foto
            </Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-texto-mute">JPEG, PNG ou WebP, até 5 MB.</p>

      <div aria-live="polite" className="mt-3">
        {sucesso && (
          <p role="status" className="text-sm text-texto">
            {sucesso}
          </p>
        )}
        {erro && (
          <p role="alert" className="text-sm text-indice-ruim">
            {erro}
          </p>
        )}
      </div>
    </Card>
  );
}
```

Observação para o teste "Escolher foto": o `<label>` aponta para o `<input>` por `htmlFor`, então `getByLabelText("Escolher foto")` encontra o input. Enquanto `ocupado`, o texto do label muda para "Enviando..." — os testes só consultam o label antes do envio.

- [ ] **Step 7: Usar no perfil e na barra**

`pages/Perfil.jsx`: importar `FotoPerfil` e renderizar `<FotoPerfil />` logo depois de `<DadosConta />`.

`components/AppNavbar.jsx`: importar `Avatar from "./perfil/Avatar"`, remover `User` do import do `lucide-react` e, no `NavLink` do perfil, trocar `<User size={18} className="shrink-0" />` por `<Avatar usuario={usuario} />`.

- [ ] **Step 8: Rodar tudo do frontend**

Run: `npm test`, `npm run lint`, `npm run build`
Expected: PASS; lint só com os 3 avisos antigos; build ok.

- [ ] **Step 9: Commit**

```bash
git add frontend/src/hooks/useImagemProtegida.js frontend/src/hooks/useImagemProtegida.test.js frontend/src/hooks/useImagemAutenticada.js frontend/src/utils/iniciais.js frontend/src/utils/iniciais.test.js frontend/src/components/perfil/Avatar.jsx frontend/src/components/perfil/Avatar.test.jsx frontend/src/components/perfil/FotoPerfil.jsx frontend/src/components/perfil/FotoPerfil.test.jsx frontend/src/services/usuarioService.js frontend/src/components/AppNavbar.jsx frontend/src/pages/Perfil.jsx
git commit -m "Adiciona foto de perfil com avatar no perfil e na barra (iniciais quando nao ha foto)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Excluir conta no perfil

**Files:**
- Create: `frontend/src/components/perfil/ExcluirConta.jsx` (+ `.test.jsx`)
- Modify: `frontend/src/services/usuarioService.js`, `frontend/src/context/AuthContext.jsx` (+ `AuthContext.test.jsx`), `frontend/src/pages/Perfil.jsx`

**Interfaces:**
- Consumes: `DELETE /usuarios/me` `{ senha }` (Tarefa 9).
- Produces: `excluirConta(senha): Promise<void>`; `encerrarSessao(mensagem)` no `AuthContext` (limpa a sessão e deixa `aviso = mensagem`, que a tela de login já exibe).

- [ ] **Step 1: Teste do `encerrarSessao`**

Em `AuthContext.test.jsx` (usa os auxiliares `montar`, `resposta`, `ana` e `salvarSessao` que já existem no arquivo):

```jsx
  it("encerrarSessao sai e deixa o aviso para a tela de entrada", () => {
    salvarSessao({ ...resposta(ana) });
    const { result } = montar();

    act(() => result.current.encerrarSessao("Sua conta foi excluída."));

    expect(result.current.autenticado).toBe(false);
    expect(result.current.aviso).toBe("Sua conta foi excluída.");
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });
```

- [ ] **Step 2: Testes de `ExcluirConta`**

`frontend/src/components/perfil/ExcluirConta.test.jsx`:

```jsx
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../../hooks/useAuth";
import { excluirConta } from "../../services/usuarioService";
import ExcluirConta from "./ExcluirConta";

vi.mock("../../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../../services/usuarioService", () => ({ excluirConta: vi.fn() }));

function montar() {
  render(
    <MemoryRouter initialEntries={["/app/perfil"]}>
      <Routes>
        <Route path="/app/perfil" element={<ExcluirConta />} />
        <Route path="/entrar" element={<p>Tela de entrada</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ExcluirConta", () => {
  let encerrarSessao;

  beforeEach(() => {
    encerrarSessao = vi.fn();
    useAuth.mockReturnValue({ encerrarSessao });
  });
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("explica o que acontece e só pede a senha depois de confirmar a intenção", () => {
    montar();
    expect(screen.getByText(/continuam no mapa, sem o seu nome/)).toBeTruthy();
    expect(screen.queryByLabelText("Confirme sua senha")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));

    expect(screen.getByLabelText("Confirme sua senha")).toBeTruthy();
  });

  it("sem senha não chama o servidor", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));
    expect(excluirConta).not.toHaveBeenCalled();
    expect(screen.getByText("Informe sua senha.")).toBeTruthy();
  });

  it("com a senha exclui, encerra a sessão com aviso e vai para a entrada", async () => {
    excluirConta.mockResolvedValue();
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.change(screen.getByLabelText("Confirme sua senha"), { target: { value: "senha-segura" } });
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));

    await screen.findByText("Tela de entrada");
    expect(excluirConta).toHaveBeenCalledWith("senha-segura");
    expect(encerrarSessao).toHaveBeenCalledWith("Sua conta foi excluída.");
  });

  it("mostra a mensagem do servidor (senha incorreta ou último administrador)", async () => {
    excluirConta.mockRejectedValue({ response: { data: { mensagem: "Senha incorreta" } } });
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.change(screen.getByLabelText("Confirme sua senha"), { target: { value: "errada" } });
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta definitivamente" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Senha incorreta"));
    expect(encerrarSessao).not.toHaveBeenCalled();
  });

  it("cancelar esconde o formulário", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Quero excluir minha conta" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText("Confirme sua senha")).toBeNull();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/components/perfil/ExcluirConta.test.jsx src/context/AuthContext.test.jsx`
Expected: FAIL.

- [ ] **Step 4: Implementar**

`services/usuarioService.js`:

```js
export async function excluirConta(senha) {
  await api.delete("/usuarios/me", { data: { senha } });
}
```

`context/AuthContext.jsx`: depois de `sair`:

```jsx
  // Fim da sessão com um aviso para a tela de entrada (ex.: conta excluída).
  const encerrarSessao = useCallback((mensagem) => {
    limparSessao();
    setSessao(null);
    setAviso(mensagem);
  }, []);
```

e incluir `encerrarSessao` no objeto `valor` e na lista de dependências do `useMemo`.

`frontend/src/components/perfil/ExcluirConta.jsx`:

```jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { excluirConta } from "../../services/usuarioService";
import Button from "../ui/Button";
import Card from "../ui/Card";
import CampoTexto from "../ui/CampoTexto";

const MENSAGEM_SEM_CONEXAO = "Não foi possível excluir a conta. Verifique a conexão e tente novamente.";

export default function ExcluirConta() {
  const { encerrarSessao } = useAuth();
  const navegar = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [erroSenha, setErroSenha] = useState(null);
  const [erroServidor, setErroServidor] = useState(null);
  const [excluindo, setExcluindo] = useState(false);

  function fechar() {
    setAberto(false);
    setSenha("");
    setErroSenha(null);
    setErroServidor(null);
  }

  async function confirmar(evento) {
    evento.preventDefault();
    setErroServidor(null);
    if (!senha) {
      setErroSenha("Informe sua senha.");
      document.getElementById("excluir-senha")?.focus();
      return;
    }
    setErroSenha(null);
    setExcluindo(true);
    try {
      await excluirConta(senha);
      encerrarSessao("Sua conta foi excluída.");
      navegar("/entrar", { replace: true });
    } catch (falha) {
      setErroServidor(falha.response?.data?.mensagem ?? MENSAGEM_SEM_CONEXAO);
      setExcluindo(false);
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold text-texto">Excluir conta</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-texto-mute">
        <li>Seu nome, e-mail, região de atuação e foto de perfil são apagados.</li>
        <li>Suas avaliações, trechos e problemas reportados continuam no mapa, sem o seu nome, para não alterar o índice.</li>
        <li>As fotos dos problemas que você reportou continuam publicadas junto deles.</li>
        <li>Essa ação não pode ser desfeita.</li>
      </ul>

      {!aberto ? (
        <div className="mt-4">
          <Button type="button" variante="secundario" onClick={() => setAberto(true)}>
            Quero excluir minha conta
          </Button>
        </div>
      ) : (
        <form onSubmit={confirmar} noValidate className="mt-4 flex flex-col gap-4">
          <CampoTexto
            id="excluir-senha"
            rotulo="Confirme sua senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
            erro={erroSenha}
          />
          {erroServidor && (
            <p role="alert" className="text-sm text-indice-ruim">
              {erroServidor}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Excluir minha conta definitivamente"}
            </Button>
            <Button type="button" variante="secundario" onClick={fechar} disabled={excluindo}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
```

Observação: o teste "sem senha" procura o texto "Informe sua senha." — confirmar que `CampoTexto` exibe a prop `erro` como texto (é como `AlterarSenha` mostra "Informe a senha atual."). Durante o envio o botão muda de nome para "Excluindo..."; os testes só o procuram antes do clique.

`pages/Perfil.jsx`: importar `ExcluirConta` e renderizar `<ExcluirConta />` como último item, depois do bloco do botão "Sair da conta".

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`, `npm run lint`, `npm run build`
Expected: PASS; lint só com os 3 avisos antigos; build ok.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/perfil/ExcluirConta.jsx frontend/src/components/perfil/ExcluirConta.test.jsx frontend/src/services/usuarioService.js frontend/src/context/AuthContext.jsx frontend/src/context/AuthContext.test.jsx frontend/src/pages/Perfil.jsx
git commit -m "Permite excluir a propria conta pelo perfil, confirmando com a senha

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Fase 5 — Fechamento

### Task 13: Verificação ponta a ponta, ADR-018 e Vault

**Files:** nenhum código; notas do Vault (`c:\CLAUDE\PÉ-RÍMETRO`), sem `git push`.

- [ ] **Step 1: Suítes completas e build**

Run (em `backend/`): `.\mvnw.cmd test`. Run (em `frontend/`): `npm test`, `npm run lint`, `npm run build`.
Expected: tudo verde, lint só com os 3 avisos antigos. Anotar as contagens reais para o Vault.

- [ ] **Step 2: Revisão final do ramo**

Dispatch do revisor final (modelo mais capaz) sobre `main..sprint-06`, com atenção a: arquivos apagados só depois do commit (inclusive em falhas); trava pessimista no envio de foto (deadlock com outras transações que travam o trecho?); exclusão de conta (anonimização real, último administrador, condição de corrida entre dois administradores se excluindo ao mesmo tempo, 401 para token de conta excluída em todas as rotas que gravam autor); foto de perfil nunca servida a outro usuário e sem cache; `fotoVersao` não vaza em respostas públicas; acessibilidade (foco, `Esc`, grupo rotulado); ausência de dependências novas.

- [ ] **Step 3: Verificação manual no navegador (roteiro para o Tech Lead)**

Subir o backend com `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA` e o frontend (`npm run dev`, porta 5173). Conferir:
1. No perfil, salvar e apagar a região de atuação; recarregar a página e conferir.
2. Enviar uma foto de perfil: aparece no perfil e na barra; trocar por outra muda nas duas; remover volta às iniciais; um GIF é recusado com a mensagem certa.
3. Em outra conta (outro navegador), a foto da primeira nunca aparece.
4. Excluir conta com senha errada mostra "Senha incorreta"; com a certa leva à tela de entrada com "Sua conta foi excluída."; as avaliações e ocorrências da conta continuam no mapa, sem autor, e o índice do trecho não mudou; o login com a conta excluída falha.
5. O administrador único tenta se excluir e vê "O único administrador não pode excluir a própria conta".
6. Em "Minhas ocorrências", navegar só pelo teclado: "Excluir" leva o foco a "Cancelar"; `Esc` volta ao "Excluir"; "Editar" leva o foco à Categoria; `Esc` volta ao "Editar". Com leitor de tela (NVDA), a pergunta de exclusão é anunciada.
7. No painel de um trecho, o título "Problemas reportados" não mostra "(0)" enquanto carrega.
8. Excluir uma ocorrência com foto: a foto some da pasta `uploads`.

- [ ] **Step 4: Vault (um commit por assunto, sem push)**

Criar **ADR-018 — Conta e Privacidade do Usuário** a partir de `Template - ADR` (status `decidida`: D10′, D12, D13, R7, R8; riscos aceitos: fotos de ocorrência permanecem após a exclusão; token vale até 2 h; corrida entre dois administradores se excluindo ao mesmo tempo) e adicioná-la ao `Índice de Decisões`. Atualizar, sem apagar texto antigo e sempre com `data_atualizacao`: `Sprint 06 - Finalização` (escopo real desta sprint, fases, critérios de aceitação verificados, status; registrar que apresentação/portfólio e publicação ficaram fora — D19), `Roadmap de Sprints`, `Status do Projeto` (estado atual e marco), `Regras de Usuário` (região em texto livre, foto só do dono, exclusão anonimiza; mover de "O que falta definir" para "decidido"), `Usuarios` (API: `PUT /me` com `regiaoAtuacao`, `POST/GET/DELETE /me/foto`, `DELETE /me`), `Usuario` (entidade), `Dicionário de Dados`, `Diagrama ER`, `Scripts SQL` (V11–V13), `Códigos HTTP` (409 do último administrador), `Segurança` (token de conta excluída → 401), `Acessibilidade` (foco e `Esc` nos diálogos), `Fotos` (remoção depois do commit, trava no envio), `Backlog` (riscar as 8 dívidas e a Fase 5B, com data e link; o "aviso duplicado" como corrigido ou "não reproduzido", conforme a Tarefa 5), `Tarefas Concluídas`, `Bugs Resolvidos` (dívidas que eram defeitos: arquivo apagado antes do commit, limite não atômico, corridas nos hooks), `CheckList do MVP` se couber, `Casos de Uso` se houver UC de conta, e o diário `Diario/2026-MM-DD.md` do dia.

- [ ] **Step 5: Encerramento**

Usar o skill `superpowers:finishing-a-development-branch`: apresentar as opções ao Tech Lead (merge local, PR ou manter) e **não** dar push sem pedido explícito.

---

## Riscos e fora de escopo

- **Fora:** HTTPS, storage em nuvem, limitador distribuído, recuperar senha, editar e-mail, verificação de e-mail, material de apresentação/portfólio, moderação de trechos criados (D19).
- **Corrida de foto:** o teste de envio simultâneo depende de concorrência real e pode passar por sorte antes da correção (ver Tarefa 2, Step 2).
- **Aviso duplicado:** pode não ser reproduzível (R9); nesse caso é fechado com teste de proteção, não com mudança de código.
- **Último administrador:** dois administradores se excluindo ao mesmo tempo podem deixar o sistema sem nenhum (a contagem não trava). Risco aceito, registrado na ADR-018; o administrador inicial pode ser recriado pelas variáveis de ambiente na subida do backend.
