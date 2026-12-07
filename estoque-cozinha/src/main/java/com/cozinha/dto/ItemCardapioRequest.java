package com.cozinha.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ItemCardapioRequest(@NotNull Long pratoId, @NotNull LocalDate dia, @NotNull @Positive BigDecimal pesoKg) {}
