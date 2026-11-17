package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LoginLimiteIntegracaoTest extends IntegracaoBase {

    private static String corpo(String email) {
        return "{\"email\":\"" + email + "\",\"senha\":\"SenhaErrada@1\"}";
    }

    private void tentar(String email, int esperado) throws Exception {
        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(corpo(email)))
                .andExpect(status().is(esperado));
    }

    @Test
    void sextaTentativaErradaDoMesmoEmailDevolve429ComRetryAfter() throws Exception {
        for (int i = 0; i < 5; i++) {
            tentar("ana@teste.com", 401);
        }

        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(corpo("ana@teste.com")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.mensagem", containsString("Muitas tentativas")));
    }

    @Test
    void emailMaiorQue254CaracteresDevolve400ENaoAlimentaOLimitador() throws Exception {
        String enorme = "a".repeat(250) + "@t.com";
        for (int i = 0; i < 25; i++) {
            tentar(i + enorme, 400);
        }

        tentar("ana@teste.com", 401);
    }

    @Test
    void bloquearUmEmailNaoImpedeOutroEmail() throws Exception {
        for (int i = 0; i < 5; i++) {
            tentar("ana@teste.com", 401);
        }

        tentar("bia@teste.com", 401);
    }
}
