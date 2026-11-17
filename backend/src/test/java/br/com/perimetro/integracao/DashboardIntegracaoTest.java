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
