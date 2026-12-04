package com.cozinha.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public record IngredienteRequest(@NotNull Long alimentoId, @NotNull @Positive BigDecimal quantidadePorKg) {}
