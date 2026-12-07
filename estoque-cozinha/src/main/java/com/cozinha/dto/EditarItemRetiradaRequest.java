package com.cozinha.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record EditarItemRetiradaRequest(@NotNull @PositiveOrZero BigDecimal quantidade) {}
