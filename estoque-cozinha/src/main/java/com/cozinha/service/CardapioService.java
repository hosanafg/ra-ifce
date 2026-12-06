package com.cozinha.service;

import com.cozinha.dto.*;
import com.cozinha.exception.RegraNegocioException;
import com.cozinha.model.*;
import com.cozinha.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CardapioService {
    private final CardapioRepository cardapios;
    private final PratoRepository pratos;
    private final UsuarioRepository usuarios;
    private final EstoqueService estoque;
    private final NotaRetiradaRepository notasRetirada;
    private final AvaliacaoRepository avaliacoes;

    /**
     * Cria o cardápio semanal. Só aceita se o estoque (insumos não vencidos) cobrir a soma dos
     * ingredientes de todos os pratos/pesos informados.
     */
    public CardapioResponse criar(CardapioRequest r, String loginNutricionista) {
        Cardapio c = new Cardapio();
        c.setSemanaInicio(r.semanaInicio());
        c.setCriador(usuarios.findByLogin(loginNutricionista).orElse(null));

        Map<Long, Necessidade> total = new LinkedHashMap<>();
        for (ItemCardapioRequest ir : r.itens()) {
            if (ir.dia().isBefore(r.semanaInicio()) || ir.dia().isAfter(r.semanaInicio().plusDays(6)))
                throw RegraNegocioException.invalido("O dia " + ir.dia() + " está fora da semana que começa em " + r.semanaInicio() + ".");
            Prato prato = pratos.findById(ir.pratoId())
                    .orElseThrow(() -> RegraNegocioException.naoEncontrado("Prato " + ir.pratoId()));
            ItemCardapio item = new ItemCardapio();
            item.setCardapio(c);
            item.setPrato(prato);
            item.setDia(ir.dia());
            item.setPesoKg(ir.pesoKg());
            c.getItens().add(item);
            Necessidade.somar(total, prato, ir.pesoKg());
        }
        estoque.validarDisponibilidade(total);
        return Mapeador.cardapio(cardapios.save(c));
    }

    /** Atualiza um cardápio semanal que ainda não teve nota de retirada confirmada. */
    public CardapioResponse atualizar(Long id, CardapioRequest r) {
        Cardapio c = cardapios.findById(id).orElseThrow(() -> RegraNegocioException.naoEncontrado("Cardápio"));
        NotaRetirada nota = notasRetirada.findByCardapioId(id).orElse(null);
        if (nota != null && nota.getStatus() == StatusNota.RETIRADA) {
            throw RegraNegocioException.conflito("Não é possível editar um cardápio que já teve a retirada confirmada.");
        }
        if (nota != null) {
            notasRetirada.delete(nota);
            notasRetirada.flush();
        }
        avaliacoes.deleteByCardapioId(id);

        c.setSemanaInicio(r.semanaInicio());
        c.getItens().clear();
        cardapios.flush();

        Map<Long, Necessidade> total = new LinkedHashMap<>();
        for (ItemCardapioRequest ir : r.itens()) {
            if (ir.dia().isBefore(r.semanaInicio()) || ir.dia().isAfter(r.semanaInicio().plusDays(6)))
                throw RegraNegocioException.invalido("O dia " + ir.dia() + " está fora da semana que começa em " + r.semanaInicio() + ".");
            Prato prato = pratos.findById(ir.pratoId())
                    .orElseThrow(() -> RegraNegocioException.naoEncontrado("Prato " + ir.pratoId()));
            ItemCardapio item = new ItemCardapio();
            item.setCardapio(c);
            item.setPrato(prato);
            item.setDia(ir.dia());
            item.setPesoKg(ir.pesoKg());
            c.getItens().add(item);
            Necessidade.somar(total, prato, ir.pesoKg());
        }
        estoque.validarDisponibilidade(total);
        return Mapeador.cardapio(cardapios.save(c));
    }

    /** Exclui um cardápio semanal que ainda não teve nota de retirada confirmada. */
    public void excluir(Long id) {
        Cardapio c = cardapios.findById(id).orElseThrow(() -> RegraNegocioException.naoEncontrado("Cardápio"));
        NotaRetirada nota = notasRetirada.findByCardapioId(id).orElse(null);
        if (nota != null && nota.getStatus() == StatusNota.RETIRADA) {
            throw RegraNegocioException.conflito("Não é possível excluir um cardápio que já teve a retirada confirmada.");
        }
        if (nota != null) {
            notasRetirada.delete(nota);
            notasRetirada.flush();
        }
        avaliacoes.deleteByCardapioId(id);
        cardapios.delete(c);
    }

    @Transactional(readOnly = true)
    public List<CardapioResponse> listar() {
        List<Cardapio> lista = cardapios.findAllByOrderBySemanaInicioDesc();
        if (lista.isEmpty()) return List.of();
        List<Long> ids = lista.stream().map(Cardapio::getId).toList();
        Map<Long, NotaRetirada> notasPorCardapio = notasRetirada.findByCardapioIdIn(ids).stream()
                .collect(Collectors.toMap(n -> n.getCardapio().getId(), Function.identity()));
        return lista.stream()
                .map(c -> Mapeador.cardapio(c, notasPorCardapio.get(c.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public CardapioResponse buscar(Long id) {
        Cardapio c = cardapios.findById(id).orElseThrow(() -> RegraNegocioException.naoEncontrado("Cardápio"));
        NotaRetirada nota = notasRetirada.findByCardapioId(id).orElse(null);
        return Mapeador.cardapio(c, nota);
    }
}
