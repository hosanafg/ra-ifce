package com.cozinha.service;

import com.cozinha.dto.*;
import com.cozinha.model.*;
import java.util.List;

/** Converte entidades em DTOs. Chamar sempre dentro de uma transação (há relações lazy). */
public final class Mapeador {
    private Mapeador() {}

    public static UsuarioResponse usuario(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getLogin(), u.getNome(), u.getPapel(), u.isAtivo(), u.isPrecisaRedefinirSenha());
    }

    public static UsuarioResponse usuarioMascarado(Usuario u) {
        return new UsuarioResponse(u.getId(), mascararLogin(u.getLogin()), u.getNome(), u.getPapel(), u.isAtivo(), u.isPrecisaRedefinirSenha());
    }

    public static String mascararLogin(String login) {
        if (login != null && login.matches("\\d{11}")) {
            return login.substring(0, 3) + ".***.***-*" + login.charAt(10);
        }
        return login;
    }

    public static AlimentoResponse alimento(Alimento a) {
        return new AlimentoResponse(a.getId(), a.getNome(), a.getUnidade(), a.getCategoria());
    }

    public static InsumoResponse insumo(Insumo i) {
        return new InsumoResponse(i.getId(), i.getAlimento().getId(), i.getAlimento().getNome(),
                i.getAlimento().getUnidade(), i.getQuantidade(), i.getLote(), i.getValidade(), i.getDataEntrada());
    }

    public static PratoResponse prato(Prato p) {
        List<IngredienteResponse> ficha = p.getFichaTecnica().stream()
                .map(i -> new IngredienteResponse(i.getAlimento().getId(), i.getAlimento().getNome(),
                        i.getAlimento().getUnidade(), i.getQuantidadePorKg()))
                .toList();
        Receita r = p.getReceita();
        ReceitaDto receita = r == null ? null
                : new ReceitaDto(r.getModoPreparo(), r.getTempoPreparoMinutos(), r.getRendimentoPorcoes());
        return new PratoResponse(p.getId(), p.getNome(), p.getCategoria(), ficha, receita);
    }

    public static ItemCardapioResponse item(ItemCardapio i) {
        return new ItemCardapioResponse(i.getId(), i.getPrato().getId(), i.getPrato().getNome(),
                i.getPrato().getCategoria(), i.getDia(), i.getPesoKg());
    }

    public static CardapioResponse cardapio(Cardapio c) {
        return cardapio(c, null);
    }

    public static CardapioResponse cardapio(Cardapio c, NotaRetirada nota) {
        return new CardapioResponse(c.getId(), c.getSemanaInicio(),
                c.getCriador() == null ? null : c.getCriador().getNome(),
                nota == null ? null : nota.getId(),
                nota == null ? null : nota.getStatus(),
                c.getItens().stream().map(Mapeador::item).toList());
    }

    public static NotaRetiradaResponse nota(NotaRetirada n) {
        return new NotaRetiradaResponse(n.getId(), n.getCardapio().getId(), n.getStatus(), n.getCriadaEm(), n.getRetiradaEm(),
                n.getItens().stream()
                        .map(i -> new ItemRetiradaResponse(i.getId(), i.getAlimento().getId(), i.getAlimento().getNome(),
                                i.getAlimento().getUnidade(), i.getQuantidade()))
                        .toList());
    }
}
