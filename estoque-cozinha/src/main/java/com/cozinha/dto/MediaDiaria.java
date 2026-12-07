package com.cozinha.dto;

import java.time.LocalDate;

public record MediaDiaria(LocalDate data, double media, long total) {}
