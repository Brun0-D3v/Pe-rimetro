package br.com.perimetro.controller;

import br.com.perimetro.dto.AlterarTrechoRequestDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.TrechoModeracaoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.service.ModeracaoTrechoService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Rotas de moderação de trechos; só o administrador chega aqui (ver SegurancaConfig). */
@RestController
@RequestMapping("/api/v1/trechos")
public class TrechoModeracaoController {

    private final ModeracaoTrechoService moderacaoTrechoService;

    public TrechoModeracaoController(ModeracaoTrechoService moderacaoTrechoService) {
        this.moderacaoTrechoService = moderacaoTrechoService;
    }

    @GetMapping("/moderacao")
    public PaginaDto<TrechoModeracaoDto> listar(@RequestParam(required = false) AtivoInativo status,
                                                @RequestParam(defaultValue = "0") int pagina,
                                                @RequestParam(defaultValue = "20") int tamanho) {
        return moderacaoTrechoService.listar(status, pagina, tamanho);
    }

    @PatchMapping("/{id}")
    public TrechoModeracaoDto moderar(@PathVariable UUID id, @Valid @RequestBody AlterarTrechoRequestDto dto) {
        return moderacaoTrechoService.moderar(id, dto);
    }
}
