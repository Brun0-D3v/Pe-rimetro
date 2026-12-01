package br.com.perimetro.controller;

import br.com.perimetro.dto.AlterarSenhaRequestDto;
import br.com.perimetro.dto.AtualizarUsuarioRequestDto;
import br.com.perimetro.dto.ExcluirContaRequestDto;
import br.com.perimetro.dto.MinhaAvaliacaoDto;
import br.com.perimetro.dto.OcorrenciaResponseDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.ResumoAtividadeDto;
import br.com.perimetro.dto.TrechoResponseDto;
import br.com.perimetro.dto.UsuarioResponseDto;
import br.com.perimetro.entity.StatusOcorrencia;
import br.com.perimetro.service.AvaliacaoService;
import br.com.perimetro.service.FotoPerfilService;
import br.com.perimetro.service.FotoPerfilService.FotoPerfil;
import br.com.perimetro.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;
    private final FotoPerfilService fotoPerfilService;
    private final AvaliacaoService avaliacaoService;

    public UsuarioController(UsuarioService usuarioService, FotoPerfilService fotoPerfilService,
                             AvaliacaoService avaliacaoService) {
        this.usuarioService = usuarioService;
        this.fotoPerfilService = fotoPerfilService;
        this.avaliacaoService = avaliacaoService;
    }

    private static UUID idDe(Authentication autenticacao) {
        return UUID.fromString(autenticacao.getName());
    }

    @GetMapping("/me")
    public UsuarioResponseDto buscarMeusDados(Authentication autenticacao) {
        return usuarioService.buscar(idDe(autenticacao));
    }

    @PutMapping("/me")
    public UsuarioResponseDto atualizarMeusDados(Authentication autenticacao,
                                                 @Valid @RequestBody AtualizarUsuarioRequestDto dto) {
        return usuarioService.atualizar(idDe(autenticacao), dto);
    }

    @PutMapping("/me/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void alterarMinhaSenha(Authentication autenticacao, @Valid @RequestBody AlterarSenhaRequestDto dto) {
        usuarioService.alterarSenha(idDe(autenticacao), dto);
    }

    @GetMapping("/me/avaliacoes")
    public PaginaDto<MinhaAvaliacaoDto> minhasAvaliacoes(Authentication autenticacao,
                                                         @RequestParam(defaultValue = "0") int pagina,
                                                         @RequestParam(defaultValue = "20") int tamanho) {
        return usuarioService.minhasAvaliacoes(idDe(autenticacao), pagina, tamanho);
    }

    @GetMapping("/me/avaliacoes/trecho/{trechoId}")
    public MinhaAvaliacaoDto minhaAvaliacaoDoTrecho(Authentication autenticacao, @PathVariable UUID trechoId) {
        return usuarioService.minhaAvaliacaoDoTrecho(idDe(autenticacao), trechoId);
    }

    @DeleteMapping("/me/avaliacoes/trecho/{trechoId}")
    public TrechoResponseDto excluirMinhaAvaliacao(Authentication autenticacao, @PathVariable UUID trechoId) {
        return avaliacaoService.excluirMinha(trechoId, idDe(autenticacao));
    }

    @GetMapping("/me/ocorrencias")
    public PaginaDto<OcorrenciaResponseDto> minhasOcorrencias(Authentication autenticacao,
                                                              @RequestParam(required = false) StatusOcorrencia status,
                                                              @RequestParam(defaultValue = "0") int pagina,
                                                              @RequestParam(defaultValue = "20") int tamanho) {
        return usuarioService.minhasOcorrencias(idDe(autenticacao), status, pagina, tamanho);
    }

    @GetMapping("/me/resumo")
    public ResumoAtividadeDto meuResumo(Authentication autenticacao) {
        return usuarioService.resumo(idDe(autenticacao));
    }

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

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirMinhaConta(Authentication autenticacao, @Valid @RequestBody ExcluirContaRequestDto dto) {
        usuarioService.excluir(idDe(autenticacao), dto);
    }

    @DeleteMapping("/me/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerMinhaFoto(Authentication autenticacao) {
        fotoPerfilService.remover(idDe(autenticacao));
    }
}
