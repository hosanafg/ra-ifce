package com.cozinha.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.time.LocalDate;
import java.util.List;

public record EntradaRequest(LocalDate dataEntrada, @NotEmpty List<@Valid ItemEntradaRequest> itens) {}
