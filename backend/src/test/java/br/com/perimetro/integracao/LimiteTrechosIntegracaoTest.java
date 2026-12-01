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
