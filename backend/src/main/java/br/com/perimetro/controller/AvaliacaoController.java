package br.com.perimetro.controller;

import br.com.perimetro.dto.AvaliacaoRequestDto;
import br.com.perimetro.dto.AvaliacaoResponseDto;
import br.com.perimetro.service.AvaliacaoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/trechos/{trechoId}/avaliacoes")
public class AvaliacaoController {

    private final AvaliacaoService avaliacaoService;

    public AvaliacaoController(AvaliacaoService avaliacaoService) {
        this.avaliacaoService = avaliacaoService;
    }

    @PostMapping
    public ResponseEntity<AvaliacaoResponseDto> criar(@PathVariable UUID trechoId,
                                                      @Valid @RequestBody AvaliacaoRequestDto dto,
                                                      Authentication autenticacao) {
        AvaliacaoResponseDto resposta = avaliacaoService.criar(trechoId, dto, UUID.fromString(autenticacao.getName()));
        return ResponseEntity.status(resposta.isSubstituida() ? HttpStatus.OK : HttpStatus.CREATED).body(resposta);
    }
}
