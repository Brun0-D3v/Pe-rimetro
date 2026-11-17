package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.dto.PontoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Avaliacao;
import br.com.perimetro.entity.Ocorrencia;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.repository.CategoriaOcorrenciaRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.math.BigDecimal;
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

    private static String notas(int calcada, int acessibilidade, int iluminacao, int arborizacao,
                                int travessias, int mobiliario) {
        return "{\"notaCalcada\":" + calcada + ",\"notaAcessibilidade\":" + acessibilidade
                + ",\"notaIluminacao\":" + iluminacao + ",\"notaArborizacao\":" + arborizacao
                + ",\"notaTravessias\":" + travessias + ",\"notaMobiliario\":" + mobiliario + "}";
    }

    private void avaliar(Trecho trecho, int nota) throws Exception {
        avaliarComCorpo(trecho, notas(nota));
    }

    private void avaliarComCorpo(Trecho trecho, String corpo) throws Exception {
        // Token novo a cada avaliação: o mesmo usuário apenas substituiria a avaliação anterior do trecho.
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo))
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
        return JsonPath.read(resposta, "$.id");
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
    void indiceMedioEAMediaDosTrechosENaoDasAvaliacoes() throws Exception {
        Regiao centro = regiao("Centro");
        Trecho muitasAvaliacoes = trecho("Rua A", centro);
        Trecho umaAvaliacao = trecho("Rua B", centro);
        avaliar(muitasAvaliacoes, 2);
        avaliar(muitasAvaliacoes, 2);
        avaliar(muitasAvaliacoes, 2);
        avaliar(umaAvaliacao, 8);

        // Média dos trechos (2 e 8) = 5; a média das avaliações (2, 2, 2, 8) seria 3,5.
        mockMvc.perform(get("/api/v1/dashboard/indicadores").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAvaliacoes").value(4))
                .andExpect(jsonPath("$.trechosAvaliados").value(2))
                .andExpect(jsonPath("$.indiceMedio").value(5.0));
    }

    @Test
    void trechosInativosFicamForaDosIndicadoresMasSuasOcorrenciasVisiveisContam() throws Exception {
        Regiao centro = regiao("Centro");
        Trecho ativo = trecho("Rua A", centro);
        avaliar(ativo, 4);

        Trecho inativo = trechoRepository.save(new Trecho("Rua Inativa", List.of(new PontoDto(-8.06, -34.87)),
                -8.06, -34.87, AtivoInativo.INATIVO, centro));
        avaliacaoRepository.save(new Avaliacao(inativo, 10, 10, 10, 10, 10, 10));
        inativo.registrarIndice(new BigDecimal("10.00"), 1);
        trechoRepository.save(inativo);
        ocorrenciaRepository.save(new Ocorrencia(inativo, categoriaRepository.findAllByOrderByNomeAsc().get(0),
                "Problema", usuarioRepository.findAll().get(0).getId()));

        mockMvc.perform(get("/api/v1/dashboard/indicadores").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTrechos").value(1))
                .andExpect(jsonPath("$.trechosAvaliados").value(1))
                .andExpect(jsonPath("$.totalAvaliacoes").value(1))
                .andExpect(jsonPath("$.indiceMedio").value(4.0))
                .andExpect(jsonPath("$.mediasPorDimensao[?(@.dimensao == 'CALCADA')].media").value(4.0))
                .andExpect(jsonPath("$.regioes[0].totalTrechos").value(1))
                // Decisão do plano: ocorrência visível em trecho inativo continua contando.
                .andExpect(jsonPath("$.totalOcorrencias").value(1));
    }

    @Test
    void cadaDimensaoUsaASuaPropriaMedia() throws Exception {
        Regiao centro = regiao("Centro");
        avaliarComCorpo(trecho("Rua A", centro), notas(1, 2, 3, 4, 5, 6));

        String base = "$.mediasPorDimensao[?(@.dimensao == '%s')].media";
        mockMvc.perform(get("/api/v1/dashboard/indicadores").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath(base.formatted("CALCADA")).value(1.0))
                .andExpect(jsonPath(base.formatted("ACESSIBILIDADE")).value(2.0))
                .andExpect(jsonPath(base.formatted("ILUMINACAO")).value(3.0))
                .andExpect(jsonPath(base.formatted("ARBORIZACAO")).value(4.0))
                .andExpect(jsonPath(base.formatted("TRAVESSIAS")).value(5.0))
                .andExpect(jsonPath(base.formatted("MOBILIARIO")).value(6.0));
    }

    @Test
    void filtroDeRegiaoRestringeTodosOsIndicadores() throws Exception {
        Regiao centro = regiao("Centro");
        Regiao norte = regiao("Zona Norte");
        Trecho avaliadoNoCentro = trecho("Rua A", centro);
        trecho("Rua B", centro);
        Trecho unico = trecho("Rua C", norte);
        avaliar(avaliadoNoCentro, 2);
        avaliar(avaliadoNoCentro, 4);
        avaliar(unico, 10);
        reportar(avaliadoNoCentro, 0);
        reportar(avaliadoNoCentro, 0);
        String oculta = reportar(avaliadoNoCentro, 1);
        mockMvc.perform(patch("/api/v1/ocorrencias/{id}", oculta)
                        .header("Authorization", autorizacao(Perfil.ADMINISTRADOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"OCULTA\"}"))
                .andExpect(status().isOk());
        reportar(unico, 1);

        mockMvc.perform(get("/api/v1/dashboard/indicadores").param("regiaoId", centro.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.totalTrechos").value(2))
                .andExpect(jsonPath("$.trechosAvaliados").value(1))
                .andExpect(jsonPath("$.totalAvaliacoes").value(2))
                .andExpect(jsonPath("$.indiceMedio").value(3.0))
                .andExpect(jsonPath("$.mediasPorDimensao[?(@.dimensao == 'CALCADA')].media").value(3.0))
                .andExpect(jsonPath("$.totalOcorrencias").value(2))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria.length()").value(1))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria[0].categoriaId").value(categoriaId(0).toString()))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria[0].total").value(2))
                .andExpect(jsonPath("$.regioes.length()").value(1));
        mockMvc.perform(get("/api/v1/dashboard/indicadores").param("regiaoId", norte.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.totalTrechos").value(1))
                .andExpect(jsonPath("$.trechosAvaliados").value(1))
                .andExpect(jsonPath("$.totalAvaliacoes").value(1))
                .andExpect(jsonPath("$.indiceMedio").value(10.0))
                .andExpect(jsonPath("$.mediasPorDimensao[?(@.dimensao == 'CALCADA')].media").value(10.0))
                .andExpect(jsonPath("$.totalOcorrencias").value(1))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria.length()").value(1))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria[0].categoriaId").value(categoriaId(1).toString()))
                .andExpect(jsonPath("$.ocorrenciasPorCategoria[0].total").value(1))
                .andExpect(jsonPath("$.regioes.length()").value(1));
    }

    private void criarInativoAvaliado(Regiao regiao) {
        Trecho inativo = trechoRepository.save(new Trecho("Rua Inativa", List.of(new PontoDto(-8.06, -34.87)),
                -8.06, -34.87, AtivoInativo.INATIVO, regiao));
        avaliacaoRepository.save(new Avaliacao(inativo, 1, 1, 1, 1, 1, 1));
        inativo.registrarIndice(new BigDecimal("1.00"), 1);
        trechoRepository.save(inativo);
    }

    @Test
    void trechosCriticosOrdenamDoPiorParaOMelhorEFiltramPorRegiaoELimite() throws Exception {
        Regiao centro = regiao("Centro");
        Regiao norte = regiao("Zona Norte");
        Trecho a = trecho("Rua A", centro);
        Trecho b = trecho("Rua B", centro);
        Trecho c = trecho("Rua C", centro);
        Trecho d = trecho("Rua D", norte);
        avaliar(a, 2);
        avaliar(a, 4); // A: média 3,0 em todas as dimensões, 2 avaliações
        avaliarComCorpo(b, notas(3, 3, 9, 9, 3, 3)); // índice 4,80; iluminação 9
        avaliarComCorpo(c, notas(9, 9, 1, 7, 9, 9)); // índice 7,50; iluminação 1
        avaliar(d, 5);
        criarInativoAvaliado(centro); // índice 1,00: apareceria em primeiro se não fosse excluído

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].nome").value("Rua A"))
                .andExpect(jsonPath("$[0].trechoId").value(a.getId().toString()))
                .andExpect(jsonPath("$[0].regiaoNome").value("Centro"))
                .andExpect(jsonPath("$[0].valor").value(3.0))
                .andExpect(jsonPath("$[0].classificacao").value("RUIM"))
                .andExpect(jsonPath("$[0].totalAvaliacoes").value(2))
                .andExpect(jsonPath("$[1].nome").value("Rua B"))
                .andExpect(jsonPath("$[1].valor").value(4.8))
                .andExpect(jsonPath("$[1].classificacao").value("MEDIO"))
                .andExpect(jsonPath("$[1].totalAvaliacoes").value(1))
                .andExpect(jsonPath("$[2].nome").value("Rua D"))
                .andExpect(jsonPath("$[2].regiaoNome").value("Zona Norte"))
                .andExpect(jsonPath("$[2].valor").value(5.0))
                .andExpect(jsonPath("$[3].nome").value("Rua C"))
                .andExpect(jsonPath("$[3].valor").value(7.5))
                .andExpect(jsonPath("$[3].classificacao").value("BOM"));

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("limite", "2")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].nome").value("Rua A"))
                .andExpect(jsonPath("$[1].nome").value("Rua B"));

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("regiaoId", centro.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].nome").value("Rua A"))
                .andExpect(jsonPath("$[1].nome").value("Rua B"))
                .andExpect(jsonPath("$[2].nome").value("Rua C"));

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("regiaoId", norte.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Rua D"));
    }

    @Test
    void filtrarPorDimensaoReordenaPelaMediaDaDimensaoENaoPeloIndice() throws Exception {
        Regiao centro = regiao("Centro");
        Regiao norte = regiao("Zona Norte");
        Trecho a = trecho("Rua A", centro);
        Trecho b = trecho("Rua B", centro);
        Trecho c = trecho("Rua C", centro);
        Trecho d = trecho("Rua D", norte);
        avaliar(a, 2);
        avaliar(a, 4); // iluminação média 3,0
        avaliarComCorpo(b, notas(3, 3, 9, 9, 3, 3)); // iluminação 9
        avaliarComCorpo(c, notas(9, 9, 1, 7, 9, 9)); // iluminação 1: pior trecho nela, melhor no índice
        avaliar(d, 5);
        criarInativoAvaliado(centro);

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("dimensao", "ILUMINACAO")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].nome").value("Rua C"))
                .andExpect(jsonPath("$[0].valor").value(1.0))
                .andExpect(jsonPath("$[0].classificacao").value("RUIM"))
                .andExpect(jsonPath("$[1].nome").value("Rua A"))
                .andExpect(jsonPath("$[1].valor").value(3.0))
                .andExpect(jsonPath("$[2].nome").value("Rua D"))
                .andExpect(jsonPath("$[2].valor").value(5.0))
                .andExpect(jsonPath("$[3].nome").value("Rua B"))
                .andExpect(jsonPath("$[3].valor").value(9.0))
                .andExpect(jsonPath("$[3].classificacao").value("BOM"));

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("dimensao", "ILUMINACAO").param("limite", "1")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Rua C"));

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("dimensao", "CALCADA")
                        .param("regiaoId", centro.getId().toString())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].nome").value("Rua A"))
                .andExpect(jsonPath("$[0].valor").value(3.0))
                .andExpect(jsonPath("$[1].nome").value("Rua B"))
                .andExpect(jsonPath("$[1].valor").value(3.0))
                .andExpect(jsonPath("$[2].nome").value("Rua C"))
                .andExpect(jsonPath("$[2].valor").value(9.0));
    }

    @Test
    void limiteForaDaFaixaUsaOPadraoOuOMaximo() throws Exception {
        Regiao centro = regiao("Centro");
        for (int i = 0; i < 12; i++) {
            avaliar(trecho("Rua %02d".formatted(i), centro), 5);
        }

        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("limite", "0")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(10));
        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("limite", "-3")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(10));
        mockMvc.perform(get("/api/v1/dashboard/trechos-criticos").param("limite", "500")
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.length()").value(12));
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
        avaliar(trecho, 8);

        mockMvc.perform(get("/api/v1/dashboard/trechos/{id}/historico", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trechoId").value(trecho.getId().toString()))
                .andExpect(jsonPath("$.trechoNome").value("Rua A"))
                .andExpect(jsonPath("$.pontos.length()").value(3))
                .andExpect(jsonPath("$.pontos[0].indice").value(2.0))
                .andExpect(jsonPath("$.pontos[0].totalAvaliacoes").value(1))
                .andExpect(jsonPath("$.pontos[1].indice").value(5.0))
                .andExpect(jsonPath("$.pontos[1].totalAvaliacoes").value(2))
                .andExpect(jsonPath("$.pontos[2].indice").value(6.0))
                .andExpect(jsonPath("$.pontos[2].totalAvaliacoes").value(3))
                .andExpect(jsonPath("$.pontos[0].criadoEm").exists());
    }

    @Test
    void historicoNaoGanhaPontoQuandoOUsuarioReavalia() throws Exception {
        Trecho trecho = trecho("Rua A", regiao("Centro"));
        String primeiro = autorizacao(Perfil.CIDADAO);
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", primeiro).contentType(MediaType.APPLICATION_JSON).content(notas(2)))
                .andExpect(status().isCreated());
        avaliar(trecho, 8);
        // Reavaliação: substitui a avaliação do primeiro usuário (200), sem criar um terceiro ponto.
        mockMvc.perform(post("/api/v1/trechos/{id}/avaliacoes", trecho.getId())
                        .header("Authorization", primeiro).contentType(MediaType.APPLICATION_JSON).content(notas(6)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/dashboard/trechos/{id}/historico", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(jsonPath("$.pontos.length()").value(2))
                .andExpect(jsonPath("$.pontos[0].indice").value(6.0))
                .andExpect(jsonPath("$.pontos[0].totalAvaliacoes").value(1))
                .andExpect(jsonPath("$.pontos[1].indice").value(7.0))
                .andExpect(jsonPath("$.pontos[1].totalAvaliacoes").value(2));
    }

    @Test
    void historicoDeTrechoSemAvaliacoesDevolveListaVazia() throws Exception {
        Trecho trecho = trecho("Rua A", regiao("Centro"));

        mockMvc.perform(get("/api/v1/dashboard/trechos/{id}/historico", trecho.getId())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trechoNome").value("Rua A"))
                .andExpect(jsonPath("$.pontos.length()").value(0));
    }

    @Test
    void historicoDeTrechoInexistenteDevolve404() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard/trechos/{id}/historico", UUID.randomUUID())
                        .header("Authorization", autorizacao(Perfil.CIDADAO)))
                .andExpect(status().isNotFound());
    }
}
