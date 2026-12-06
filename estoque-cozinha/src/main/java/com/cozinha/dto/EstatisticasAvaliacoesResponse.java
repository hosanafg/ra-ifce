package com.cozinha.dto;

import java.util.List;
import java.util.Map;

public record EstatisticasAvaliacoesResponse(
        double mediaGeral,
        long totalAvaliacoes,
        EstatisticaPrato melhorPrato,
        EstatisticaPrato piorPrato,
        Map<Integer, Long> distribuicaoGeral,
        List<MediaDiaria> serieDiaria,
        List<MediaDiariaRefeicao> serieDiariaPorRefeicao,
        List<EstatisticaPrato> pratos,
        List<String> tiposDisponiveis) {}
