package com.cozinha.dto;

import java.time.LocalDateTime;
import java.util.Map;

public record EstatisticaPrato(
        Long pratoId,
        String prato,
        String tipoRefeicao,
        double media,
        long total,
        Map<Integer, Long> distribuicao,
        LocalDateTime ultimaAvaliacao) {}
