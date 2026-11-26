package br.com.perimetro.controller;

import br.com.perimetro.dto.LoginRequestDto;
import br.com.perimetro.dto.RegistroRequestDto;
import br.com.perimetro.dto.TokenResponseDto;
import br.com.perimetro.exception.CredenciaisInvalidasException;
import br.com.perimetro.service.AutenticacaoService;
import br.com.perimetro.service.LimitadorDeLogin;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AutenticacaoController {

    private final AutenticacaoService autenticacaoService;
    private final LimitadorDeLogin limitador;

    public AutenticacaoController(AutenticacaoService autenticacaoService, LimitadorDeLogin limitador) {
        this.autenticacaoService = autenticacaoService;
        this.limitador = limitador;
    }

    @PostMapping("/registrar")
    @ResponseStatus(HttpStatus.CREATED)
    public TokenResponseDto registrar(@Valid @RequestBody RegistroRequestDto dto) {
        return autenticacaoService.registrar(dto);
    }

    @PostMapping("/login")
    public TokenResponseDto login(@Valid @RequestBody LoginRequestDto dto, HttpServletRequest requisicao) {
        String ip = requisicao.getRemoteAddr();
        String email = AutenticacaoService.normalizarEmail(dto.getEmail());
        Instant reserva = limitador.tentar(email, ip);
        try {
            TokenResponseDto token = autenticacaoService.login(dto);
            limitador.registrarSucesso(email, ip, reserva);
            return token;
        } catch (CredenciaisInvalidasException excecao) {
            throw excecao;
        } catch (RuntimeException excecao) {
            limitador.desfazer(email, ip, reserva);
            throw excecao;
        }
    }
}
