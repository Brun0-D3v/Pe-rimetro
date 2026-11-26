package br.com.perimetro.service;

import br.com.perimetro.repository.AvaliacaoRepository.MediasPorDimensao;

import java.util.function.Function;

/** As 6 dimensões do índice, para filtrar e ordenar o Dashboard. */
public enum Dimensao {
    CALCADA(MediasPorDimensao::getCalcada),
    ACESSIBILIDADE(MediasPorDimensao::getAcessibilidade),
    ILUMINACAO(MediasPorDimensao::getIluminacao),
    ARBORIZACAO(MediasPorDimensao::getArborizacao),
    TRAVESSIAS(MediasPorDimensao::getTravessias),
    MOBILIARIO(MediasPorDimensao::getMobiliario);

    private final Function<MediasPorDimensao, Double> extrator;

    Dimensao(Function<MediasPorDimensao, Double> extrator) {
        this.extrator = extrator;
    }

    public Double mediaDe(MediasPorDimensao medias) {
        return extrator.apply(medias);
    }
}
