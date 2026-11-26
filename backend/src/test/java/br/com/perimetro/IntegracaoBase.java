package br.com.perimetro;

import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.repository.AvaliacaoRepository;
import br.com.perimetro.repository.FotoRepository;
import br.com.perimetro.repository.OcorrenciaRepository;
import br.com.perimetro.repository.RegiaoRepository;
import br.com.perimetro.repository.TrechoRepository;
import br.com.perimetro.repository.UsuarioRepository;
import br.com.perimetro.service.LimitadorDeLogin;
import br.com.perimetro.service.TokenService;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.UUID;
import java.util.stream.Stream;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
public abstract class IntegracaoBase {

    /** Pasta temporária de upload: os testes nunca escrevem no diretório real de fotos. */
    protected static final Path PASTA_UPLOAD = criarPastaTemporaria();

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

    @DynamicPropertySource
    static void propriedadesDeUpload(DynamicPropertyRegistry registro) {
        registro.add("perimetro.upload.diretorio", () -> PASTA_UPLOAD.toString());
    }

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected RegiaoRepository regiaoRepository;

    @Autowired
    protected TrechoRepository trechoRepository;

    @Autowired
    protected AvaliacaoRepository avaliacaoRepository;

    @Autowired
    protected OcorrenciaRepository ocorrenciaRepository;

    @Autowired
    protected FotoRepository fotoRepository;

    @Autowired
    protected UsuarioRepository usuarioRepository;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private LimitadorDeLogin limitadorDeLogin;

    /** Cria um usuário com o perfil e devolve o valor do cabeçalho Authorization ("Bearer ..."). */
    protected String autorizacao(Perfil perfil) {
        Usuario usuario = usuarioRepository.save(new Usuario(
                "Usuário " + perfil, perfil.name().toLowerCase() + "-" + UUID.randomUUID() + "@teste.com", "hash-qualquer", perfil));
        return "Bearer " + tokenService.gerar(usuario).getToken();
    }

    @BeforeEach
    void limparBanco() {
        limitadorDeLogin.reiniciar();
        fotoRepository.deleteAll();
        ocorrenciaRepository.deleteAll();
        avaliacaoRepository.deleteAll();
        trechoRepository.deleteAll();
        regiaoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }
}
