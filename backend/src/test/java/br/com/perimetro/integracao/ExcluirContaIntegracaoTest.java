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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

    @Test
    void tokenDeAdministradorExcluidoNaoModeraMaisERecebe401() throws Exception {
        Conta ana = cadastrar("ana@exemplo.com");
        Trecho trecho = trechoDe(null);
        UUID categoria = categoriaRepository.findAllByOrderByNomeAsc().get(0).getId();
        String criada = mockMvc.perform(post("/api/v1/trechos/{id}/ocorrencias", trecho.getId())
                        .header("Authorization", ana.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoriaId\":\"" + categoria + "\",\"descricao\":\"x\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String ocorrenciaId = objectMapper.readTree(criada).get("id").asString();
        Conta admin = administrador("admin@exemplo.com");
        administrador("outro-admin@exemplo.com");
        excluir(admin.bearer(), "{\"senha\":\"" + SENHA + "\"}").andExpect(status().isNoContent());

        mockMvc.perform(patch("/api/v1/ocorrencias/{id}", ocorrenciaId).header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"OCULTA\"}"))
                .andExpect(status().isUnauthorized());
    }
}
