package com.cozinha.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;

public record CardapioRequest(@NotNull LocalDate semanaInicio, @NotEmpty List<@Valid ItemCardapioRequest> itens) {}
