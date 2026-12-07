package com.cozinha.service;

import com.cozinha.config.JwtService;
import com.cozinha.dto.*;
import com.cozinha.exception.RegraNegocioException;
import com.cozinha.model.Papel;
import com.cozinha.model.Usuario;
import com.cozinha.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {
    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    @Value("${app.registro-publico}") private boolean registroPublico;

    /** Rota desabilitada: apenas o administrador pode cadastrar usuários (Estoquista e Nutricionista). */
    public UsuarioResponse registrarPublico(RegistroRequest r) {
        throw new RegraNegocioException(
                "Cadastro público desabilitado. Apenas o administrador pode cadastrar usuários.",
                HttpStatus.FORBIDDEN);
    }

    /** Usado pelo admin: cria Estoquista ou Nutricionista usando CPF como login e senha inicial, com primeiro acesso pendente. */
    public UsuarioResponse criar(RegistroRequest r) {
        if (r.papel() == Papel.ADMIN)
            throw new RegraNegocioException(
                    "Não é permitido cadastrar outros administradores. Apenas Estoquista e Nutricionista podem ser criados.",
                    HttpStatus.FORBIDDEN);
        String cpf = r.login().replaceAll("\\D", "");
        if (!cpfValido(cpf))
            throw RegraNegocioException.invalido("CPF inválido. Informe um CPF válido com 11 dígitos.");
        if (usuarios.existsByLogin(cpf))
            throw RegraNegocioException.conflito("Esse CPF já está cadastrado.");
        Usuario u = new Usuario();
        u.setLogin(cpf);
        u.setNome(r.nome().trim());
        u.setPapel(r.papel());
        u.setSenhaHash(encoder.encode(cpf));
        u.setPrecisaRedefinirSenha(true);
        return Mapeador.usuario(usuarios.save(u));
    }

    /** Redefine a senha padrão do primeiro acesso do administrador e retorna novo token atualizado. */
    public TokenResponse redefinirSenhaInicial(String login, RedefinirSenhaPrimeiroAcessoRequest r) {
        Usuario u = usuarios.findByLogin(login)
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Usuário"));
        if (!u.isPrecisaRedefinirSenha())
            throw RegraNegocioException.invalido("A senha inicial já foi redefinida.");
        if (!r.novaSenha().equals(r.confirmarSenha()))
            throw RegraNegocioException.invalido("A nova senha e a confirmação não coincidem.");
        if (encoder.matches(r.novaSenha(), u.getSenhaHash()))
            throw RegraNegocioException.invalido("A nova senha não pode ser igual à senha padrão.");

        u.setSenhaHash(encoder.encode(r.novaSenha()));
        u.setPrecisaRedefinirSenha(false);
        return token(usuarios.save(u));
    }

    /** Permite que qualquer usuário autenticado altere a própria senha. */
    public void alterarSenha(String login, AlterarSenhaRequest r) {
        Usuario u = usuarios.findByLogin(login)
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Usuário"));
        if (!encoder.matches(r.senhaAtual(), u.getSenhaHash()))
            throw RegraNegocioException.invalido("Senha atual incorreta.");
        if (!r.novaSenha().equals(r.confirmarSenha()))
            throw RegraNegocioException.invalido("A nova senha e a confirmação não coincidem.");
        if (encoder.matches(r.novaSenha(), u.getSenhaHash()))
            throw RegraNegocioException.invalido("A nova senha deve ser diferente da senha atual.");
        u.setSenhaHash(encoder.encode(r.novaSenha()));
        u.setPrecisaRedefinirSenha(false);
        usuarios.save(u);
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest r) {
        String raw = r.login().trim();
        String normalizado = raw.equalsIgnoreCase("admin")
                ? "admin"
                : (raw.matches(".*[a-zA-Z].*") ? raw.toLowerCase() : raw.replaceAll("\\D", ""));

        Usuario u = usuarios.findByLogin(normalizado)
                .filter(Usuario::isAtivo)
                .filter(x -> {
                    if (encoder.matches(r.senha(), x.getSenhaHash())) return true;
                    if (x.isPrecisaRedefinirSenha() && x.getPapel() != Papel.ADMIN) {
                        String senhaDigitos = r.senha().replaceAll("\\D", "");
                        return !senhaDigitos.isEmpty() && encoder.matches(senhaDigitos, x.getSenhaHash());
                    }
                    return false;
                })
                .orElseThrow(() -> new RegraNegocioException("CPF/usuário ou senha inválidos.", HttpStatus.UNAUTHORIZED));
        return token(u);
    }

    private static boolean cpfValido(String cpf) {
        if (cpf == null || cpf.length() != 11) return false;
        if (cpf.chars().distinct().count() == 1) return false;
        for (int t = 9; t < 11; t++) {
            int soma = 0;
            for (int i = 0; i < t; i++) {
                soma += (cpf.charAt(i) - '0') * ((t + 1) - i);
            }
            int dig = (soma * 10) % 11;
            if (dig == 10) dig = 0;
            if (dig != (cpf.charAt(t) - '0')) return false;
        }
        return true;
    }

    public TokenResponse token(Usuario u) {
        return new TokenResponse(jwt.gerar(u), "Bearer", jwt.getExpiracaoMinutos(), Mapeador.usuario(u));
    }

    @Transactional(readOnly = true)
    public UsuarioResponse eu(String login) {
        return Mapeador.usuario(usuarios.findByLogin(login).orElseThrow(() -> RegraNegocioException.naoEncontrado("Usuário")));
    }
}
