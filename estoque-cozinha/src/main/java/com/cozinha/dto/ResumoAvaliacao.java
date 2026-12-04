package com.cozinha.dto;

import java.time.LocalDate;

public record ResumoAvaliacao(Long itemCardapioId, String prato, LocalDate dia, Double media, long totalAvaliacoes) {}
