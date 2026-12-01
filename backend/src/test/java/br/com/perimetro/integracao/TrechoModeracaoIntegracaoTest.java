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
