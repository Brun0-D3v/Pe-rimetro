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
