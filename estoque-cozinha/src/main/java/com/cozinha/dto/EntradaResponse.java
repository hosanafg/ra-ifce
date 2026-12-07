package com.cozinha.dto;

import java.time.LocalDate;
import java.util.List;

public record EntradaResponse(Long notaId, LocalDate dataEntrada, List<InsumoResponse> insumos) {}
