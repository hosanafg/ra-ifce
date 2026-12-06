package com.cozinha.service;

import com.cozinha.config.Datas;
import com.cozinha.dto.*;
import com.cozinha.exception.RegraNegocioException;
import com.cozinha.model.AvaliacaoPrato;
import com.cozinha.model.Prato;
import com.cozinha.repository.AvaliacaoPratoRepository;
import com.cozinha.repository.PratoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AvaliacaoPratoService {
    private static final int MAX_REQUISICOES_POR_MINUTO = 30;
    private static final long JANELA_MS = 60_000L;

    private final AvaliacaoPratoRepository avaliacoes;
    private final PratoRepository pratos;

    private final Map<String, Deque<Long>> rateLimitPorIp = new ConcurrentHashMap<>();

    public List<AvaliacaoVisitanteResponse> salvarLote(
            String clienteTokenRaw,
            List<AvaliacaoPratoItemRequest> itens,
            String ip) {
        verificarRateLimit(ip);
        String token = validarUuid(clienteTokenRaw);
        LocalDateTime agora = Datas.agora();

        List<AvaliacaoVisitanteResponse> resultado = new ArrayList<>();
        for (AvaliacaoPratoItemRequest item : itens) {
            Prato prato = pratos.findById(item.pratoId())
                    .orElseThrow(() -> RegraNegocioException.naoEncontrado("Prato"));

            String tipo = (item.tipoRefeicao() != null && !item.tipoRefeicao().isBlank())
                    ? item.tipoRefeicao().trim()
                    : (prato.getCategoria() != null && !prato.getCategoria().isBlank()
                            ? prato.getCategoria().trim()
                            : "Geral");

            AvaliacaoPrato entidade = avaliacoes
                    .findByPratoIdAndDataRefeicaoAndClienteToken(prato.getId(), item.data(), token)
                    .orElseGet(() -> {
                        AvaliacaoPrato nova = new AvaliacaoPrato();
                        nova.setPrato(prato);
                        nova.setDataRefeicao(item.data());
                        nova.setClienteToken(token);
                        nova.setCriadoEm(agora);
                        return nova;
                    });

            entidade.setTipoRefeicao(tipo);
            entidade.setNota(item.nota().shortValue());
            entidade.setAtualizadoEm(agora);
            avaliacoes.save(entidade);

            resultado.add(new AvaliacaoVisitanteResponse(
                    prato.getId(), entidade.getDataRefeicao(), entidade.getNota(), entidade.getTipoRefeicao()));
        }
        return resultado;
    }

    @Transactional(readOnly = true)
    public List<AvaliacaoVisitanteResponse> buscarDoVisitante(LocalDate data, String clienteTokenRaw) {
        String token = validarUuid(clienteTokenRaw);
        return avaliacoes.findByDataRefeicaoAndClienteToken(data, token).stream()
                .map(a -> new AvaliacaoVisitanteResponse(
                        a.getPrato().getId(), a.getDataRefeicao(), a.getNota(), a.getTipoRefeicao()))
                .toList();
    }

    @Transactional(readOnly = true)
    public EstatisticasAvaliacoesResponse estatisticas(LocalDate de, LocalDate ate, String tipoRefeicao) {
        String tipoFiltro = (tipoRefeicao == null || tipoRefeicao.isBlank()) ? null : tipoRefeicao.trim();
        List<AvaliacaoPrato> lista = avaliacoes.listarTodasComPrato().stream()
                .filter(a -> de == null || !a.getDataRefeicao().isBefore(de))
                .filter(a -> ate == null || !a.getDataRefeicao().isAfter(ate))
                .filter(a -> tipoFiltro == null
                        || (a.getTipoRefeicao() != null && a.getTipoRefeicao().equalsIgnoreCase(tipoFiltro)))
                .toList();
        List<String> tiposDisponiveis = avaliacoes.listarTiposRefeicao();

        Map<Integer, Long> distGeral = novaDistribuicaoVazia();
        if (lista.isEmpty()) {
            return new EstatisticasAvaliacoesResponse(
                    0.0, 0L, null, null, distGeral, List.of(), List.of(), List.of(), tiposDisponiveis);
        }

        long somaGeral = 0L;
        for (AvaliacaoPrato a : lista) {
            int n = a.getNota();
            somaGeral += n;
            distGeral.merge(n, 1L, Long::sum);
        }
        double mediaGeral = arredondar((double) somaGeral / lista.size());

        // Estatísticas agrupadas por prato
        Map<Long, List<AvaliacaoPrato>> porPrato = lista.stream()
                .collect(Collectors.groupingBy(a -> a.getPrato().getId()));

        List<EstatisticaPrato> statsPratos = new ArrayList<>();
        for (List<AvaliacaoPrato> grupo : porPrato.values()) {
            Prato prato = grupo.get(0).getPrato();
            Map<Integer, Long> dist = novaDistribuicaoVazia();
            long soma = 0L;
            LocalDateTime ultima = null;
            String tipoMaisRecente = prato.getCategoria();

            for (AvaliacaoPrato a : grupo) {
                int n = a.getNota();
                soma += n;
                dist.merge(n, 1L, Long::sum);
                if (ultima == null || a.getAtualizadoEm().isAfter(ultima)) {
                    ultima = a.getAtualizadoEm();
                    if (a.getTipoRefeicao() != null && !a.getTipoRefeicao().isBlank()) {
                        tipoMaisRecente = a.getTipoRefeicao();
                    }
                }
            }

            statsPratos.add(new EstatisticaPrato(
                    prato.getId(),
                    prato.getNome(),
                    tipoMaisRecente,
                    arredondar((double) soma / grupo.size()),
                    grupo.size(),
                    dist,
                    ultima
            ));
        }

        statsPratos.sort(
                Comparator.comparingDouble(EstatisticaPrato::media).reversed()
                        .thenComparing(Comparator.comparingLong(EstatisticaPrato::total).reversed())
        );

        EstatisticaPrato melhorPrato = statsPratos.get(0);
        EstatisticaPrato piorPrato = statsPratos.stream()
                .min(Comparator.comparingDouble(EstatisticaPrato::media)
                        .thenComparing(Comparator.comparingLong(EstatisticaPrato::total).reversed()))
                .orElse(null);

        // Série diária de médias (geral)
        Map<LocalDate, List<AvaliacaoPrato>> porDia = new TreeMap<>();
        for (AvaliacaoPrato a : lista) {
            porDia.computeIfAbsent(a.getDataRefeicao(), k -> new ArrayList<>()).add(a);
        }
        List<MediaDiaria> serieDiaria = porDia.entrySet().stream()
                .map(e -> {
                    double m = e.getValue().stream().mapToInt(AvaliacaoPrato::getNota).average().orElse(0.0);
                    return new MediaDiaria(e.getKey(), arredondar(m), e.getValue().size());
                })
                .toList();

        // Série diária por refeição: média aritmética simples dos itens (pratos) que compõem a refeição no dia
        List<MediaDiariaRefeicao> serieDiariaPorRefeicao = new ArrayList<>();
        for (Map.Entry<LocalDate, List<AvaliacaoPrato>> diaEntry : porDia.entrySet()) {
            LocalDate data = diaEntry.getKey();
            Map<String, List<AvaliacaoPrato>> porRefeicao = new TreeMap<>();
            for (AvaliacaoPrato a : diaEntry.getValue()) {
                String refeicao = (a.getTipoRefeicao() != null && !a.getTipoRefeicao().isBlank())
                        ? a.getTipoRefeicao().trim()
                        : "Refeição";
                porRefeicao.computeIfAbsent(refeicao, k -> new ArrayList<>()).add(a);
            }
            for (Map.Entry<String, List<AvaliacaoPrato>> refEntry : porRefeicao.entrySet()) {
                Map<Long, List<AvaliacaoPrato>> porPratoNaRefeicao = refEntry.getValue().stream()
                        .collect(Collectors.groupingBy(a -> a.getPrato().getId()));
                double mediaAritmeticaItens = porPratoNaRefeicao.values().stream()
                        .mapToDouble(avals -> avals.stream().mapToInt(AvaliacaoPrato::getNota).average().orElse(0.0))
                        .average()
                        .orElse(0.0);
                serieDiariaPorRefeicao.add(new MediaDiariaRefeicao(
                        data,
                        refEntry.getKey(),
                        arredondar(mediaAritmeticaItens),
                        refEntry.getValue().size()
                ));
            }
        }

        return new EstatisticasAvaliacoesResponse(
                mediaGeral,
                lista.size(),
                melhorPrato,
                piorPrato,
                distGeral,
                serieDiaria,
                serieDiariaPorRefeicao,
                statsPratos,
                tiposDisponiveis
        );
    }

    private String validarUuid(String raw) {
        if (raw == null || raw.isBlank()) {
            throw RegraNegocioException.invalido("Token de cliente obrigatório.");
        }
        try {
            return UUID.fromString(raw.trim()).toString();
        } catch (IllegalArgumentException e) {
            throw RegraNegocioException.invalido("Token de cliente inválido (UUID esperado).");
        }
    }

    private void verificarRateLimit(String ip) {
        String chave = (ip == null || ip.isBlank()) ? "unknown" : ip;
        long agora = System.currentTimeMillis();
        Deque<Long> timestamps = rateLimitPorIp.computeIfAbsent(chave, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && agora - timestamps.peekFirst() > JANELA_MS) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= MAX_REQUISICOES_POR_MINUTO) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Muitas avaliações enviadas. Aguarde um minuto e tente novamente.");
            }
            timestamps.addLast(agora);
        }
    }

    private static Map<Integer, Long> novaDistribuicaoVazia() {
        Map<Integer, Long> dist = new LinkedHashMap<>();
        for (int i = 1; i <= 5; i++) dist.put(i, 0L);
        return dist;
    }

    private static double arredondar(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
