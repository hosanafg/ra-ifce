package com.cozinha.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Informe alimentoId (já cadastrado) OU novoAlimento (cadastra na hora, como no diagrama). */
public record ItemEntradaRequest(
        Long alimentoId,
        @Valid AlimentoRequest novoAlimento,
        @NotNull @Positive BigDecimal quantidade,
        @NotBlank String lote,
        @NotNull LocalDate validade) {}
