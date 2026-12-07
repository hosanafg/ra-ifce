package com.cozinha.dto;

import java.time.LocalDate;

public record AvaliacaoVisitanteResponse(Long pratoId, LocalDate data, int nota, String tipoRefeicao) {}
