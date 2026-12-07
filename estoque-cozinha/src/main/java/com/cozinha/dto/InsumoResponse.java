package com.cozinha.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record InsumoResponse(
        Long id,
        Long alimentoId,
        String alimento,
        String unidade,
        BigDecimal quantidade,
        String lote,
        LocalDate validade,
        LocalDate dataEntrada) {}
