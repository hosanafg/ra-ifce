package com.cozinha.dto;

import java.util.List;

public record DisponibilidadeResponse(boolean possivel, List<String> faltas) {}
