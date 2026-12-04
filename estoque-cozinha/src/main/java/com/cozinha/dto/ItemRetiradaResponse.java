package com.cozinha.dto;

import java.math.BigDecimal;

public record ItemRetiradaResponse(Long id, Long alimentoId, String alimento, String unidade, BigDecimal quantidade) {}
