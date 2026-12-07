package com.cozinha.dto;

import java.time.LocalDate;

public record MediaDiariaRefeicao(
        LocalDate data,
        String tipoRefeicao,
        double media,
        long total) {}
