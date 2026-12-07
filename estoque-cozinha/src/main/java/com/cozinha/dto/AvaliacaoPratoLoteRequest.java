package com.cozinha.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record AvaliacaoPratoLoteRequest(
        String clienteToken,
        @NotEmpty List<@Valid AvaliacaoPratoItemRequest> avaliacoes) {}
