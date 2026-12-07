package com.cozinha.dto;

import java.time.LocalDateTime;

public record AvaliacaoDetalhe(Long id, String nomeAvaliador, int nota, LocalDateTime criadaEm) {}
