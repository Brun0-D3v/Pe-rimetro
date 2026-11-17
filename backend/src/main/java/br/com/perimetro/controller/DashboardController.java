package br.com.perimetro.controller;

import br.com.perimetro.dto.IndicadoresDto;
import br.com.perimetro.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/indicadores")
    public IndicadoresDto indicadores(@RequestParam(required = false) UUID regiaoId) {
        return dashboardService.indicadores(regiaoId);
    }
}
