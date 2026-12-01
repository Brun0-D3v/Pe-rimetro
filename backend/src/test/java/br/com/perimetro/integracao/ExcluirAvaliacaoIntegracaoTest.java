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
