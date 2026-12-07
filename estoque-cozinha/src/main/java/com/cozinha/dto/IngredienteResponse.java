package com.cozinha.dto;

import java.math.BigDecimal;

public record IngredienteResponse(Long alimentoId, String alimento, String unidade, BigDecimal quantidadePorKg) {}
