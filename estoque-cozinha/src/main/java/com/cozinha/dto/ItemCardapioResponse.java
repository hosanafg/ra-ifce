package com.cozinha.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ItemCardapioResponse(
        Long id,
        Long pratoId,
        String prato,
        String categoria,
        LocalDate dia,
        BigDecimal pesoKg) {}
