package br.com.perimetro.controller;

import br.com.perimetro.dto.HistoricoTrechoDto;
import br.com.perimetro.dto.IndicadoresDto;
import br.com.perimetro.dto.OcorrenciaResponseDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.TrechoCriticoDto;
import br.com.perimetro.service.DashboardService;
import br.com.perimetro.service.Dimensao;
import br.com.perimetro.service.OcorrenciaService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final OcorrenciaService ocorrenciaService;

    public DashboardController(DashboardService dashboardService, OcorrenciaService ocorrenciaService) {
        this.dashboardService = dashboardService;
        this.ocorrenciaService = ocorrenciaService;
    }

    @GetMapping("/indicadores")
    public IndicadoresDto indicadores(@RequestParam(required = false) UUID regiaoId) {
        return dashboardService.indicadores(regiaoId);
    }

    @GetMapping("/trechos-criticos")
    public List<TrechoCriticoDto> trechosCriticos(@RequestParam(required = false) Dimensao dimensao,
                                                  @RequestParam(required = false) UUID regiaoId,
                                                  @RequestParam(defaultValue = "10") int limite) {
        return dashboardService.trechosCriticos(dimensao, regiaoId, limite);
    }

    @GetMapping("/trechos/{trechoId}/historico")
    public HistoricoTrechoDto historico(@PathVariable UUID trechoId) {
        return dashboardService.historico(trechoId);
    }

    @GetMapping("/ocorrencias")
    public PaginaDto<OcorrenciaResponseDto> ocorrencias(@RequestParam(required = false) UUID regiaoId,
                                                        @RequestParam(required = false) UUID categoriaId,
                                                        @RequestParam(defaultValue = "0") int pagina,
                                                        @RequestParam(defaultValue = "10") int tamanho) {
        return ocorrenciaService.listarPublicas(regiaoId, categoriaId, pagina, tamanho);
    }
}
