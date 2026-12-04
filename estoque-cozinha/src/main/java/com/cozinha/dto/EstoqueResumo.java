package com.cozinha.dto;

import java.math.BigDecimal;

public record EstoqueResumo(Long alimentoId, String alimento, String unidade, BigDecimal quantidadeDisponivel) {}
