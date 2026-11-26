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
                .andExpect(jsonPath("$.fotoVersao").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void semTokenRetorna401() throws Exception {
        mockMvc.perform(get("/api/v1/usuarios/me/foto")).andExpect(status().isUnauthorized());
    }
}
