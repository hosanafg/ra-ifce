<div align="center">

<br/>

![IFCE Campus Maracanaú](https://img.shields.io/badge/IFCE-Campus%20Maracana%C3%BA-1A301E?style=for-the-badge&labelColor=D7DC9A)
![Sistema RUI](https://img.shields.io/badge/Sistema-RUI-581F0B?style=for-the-badge&labelColor=F4F2EA)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-1A301E?style=for-the-badge&logo=postgresql&logoColor=D7DC9A&labelColor=F4F2EA)
![Docker](https://img.shields.io/badge/Docker-Compose-1A301E?style=for-the-badge&logo=docker&logoColor=1A301E&labelColor=C1D032)

# RUI: Restaurante Universitário Integrado

**Gestão de insumos (PEPS), fichas técnicas, cardápios semanais, notas de retirada e avaliação pública das refeições — IFCE Campus Maracanaú.**

<sub>Av. Parque Central, 1315 — Jereissati — Setor A, Maracanaú - CE, 61939-140</sub>

</div>

---

## Sobre o Projeto

O **Sistema RUI** é uma aplicação web desenvolvida para a disciplina de **Banco de Dados** do **IFCE — Campus Maracanaú**. Ele integra o controle de estoque sob a política **PEPS** (*Primeiro que Entra, Primeiro que Sai*), o planejamento de cardápios semanais com validação automática de ingredientes, a emissão e baixa de notas de retirada e o portal público onde estudantes consultam o cardápio e avaliam os pratos servidos.

### Módulos e Perfis de Acesso

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="https://img.shields.io/badge/ESTOQUISTA-PEPS%20%26%20Entradas-1A301E?style=for-the-badge&labelColor=D7DC9A" alt="Estoquista"/><br/><br/>
      Cadastro de alimentos (unidade e categoria), registro de <strong>Notas de Entrada</strong> com lote e validade, monitoramento de vencimentos e consulta de resumo de retiradas.
    </td>
    <td width="50%" valign="top">
      <img src="https://img.shields.io/badge/NUTRICIONISTA-Pratos%20%26%20Card%C3%A1pios-581F0B?style=for-the-badge&labelColor=F4F2EA" alt="Nutricionista"/><br/><br/>
      Cadastro de pratos, receitas e fichas técnicas, planejamento de <strong>Cardápios Semanais</strong> validados contra o estoque e emissão/confirmação de <strong>Notas de Retirada</strong> (baixa PEPS).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="https://img.shields.io/badge/ADMIN-Usu%C3%A1rios%20%26%20Estat%C3%ADsticas-1A301E?style=for-the-badge&labelColor=C1D032" alt="Admin"/><br/><br/>
      Gestão completa de contas (cadastro por CPF, ativação/desativação, token de suporte), visão consolidada do fluxo do sistema e gráfico de médias das avaliações por dia.
    </td>
    <td width="50%" valign="top">
      <img src="https://img.shields.io/badge/ALUNO-Portal%20P%C3%BAblico-581F0B?style=for-the-badge&labelColor=D7DC9A" alt="Aluno"/><br/><br/>
      Consulta pública do cardápio semanal agrupado por categoria e avaliação anônima dos pratos de 1 a 5 estrelas (com controle de 1 voto por prato/dia e bloqueio para contas autenticadas).
    </td>
  </tr>
</table>

---

## Tecnologias Utilizadas

### Backend (`estoque-cozinha/`)
![Java 17](https://img.shields.io/badge/Java-17-1A301E?style=flat-square&logo=openjdk&logoColor=F4F2EA&labelColor=581F0B)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.5-1A301E?style=flat-square&logo=springboot&logoColor=C1D032&labelColor=F4F2EA)
![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT-1A301E?style=flat-square&logo=springsecurity&logoColor=D7DC9A&labelColor=F4F2EA)
![Hibernate / JPA](https://img.shields.io/badge/JPA-Hibernate-581F0B?style=flat-square&logo=hibernate&logoColor=F4F2EA&labelColor=D7DC9A)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-1A301E?style=flat-square&logo=postgresql&logoColor=1A301E&labelColor=D7DC9A)
![Maven](https://img.shields.io/badge/Maven-3.9-581F0B?style=flat-square&logo=apachemaven&logoColor=F4F2EA&labelColor=F4F2EA)

### Frontend (`frontend/`)
![React](https://img.shields.io/badge/React-19-1A301E?style=flat-square&logo=react&logoColor=1A301E&labelColor=D7DC9A)
![TypeScript](https://img.shields.io/badge/TypeScript-5-1A301E?style=flat-square&logo=typescript&logoColor=F4F2EA&labelColor=581F0B)
![Vite](https://img.shields.io/badge/Vite-8-1A301E?style=flat-square&logo=vite&logoColor=1A301E&labelColor=C1D032)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-1A301E?style=flat-square&logo=tailwindcss&logoColor=1A301E&labelColor=F4F2EA)
![Framer Motion](https://img.shields.io/badge/Framer%20Motion-Animations-581F0B?style=flat-square&logo=framer&logoColor=F4F2EA&labelColor=D7DC9A)
![Nginx](https://img.shields.io/badge/Nginx-Alpine-1A301E?style=flat-square&logo=nginx&logoColor=C1D032&labelColor=F4F2EA)

### Infraestrutura & Banco de Dados
![Docker](https://img.shields.io/badge/Docker-Multi--stage-1A301E?style=flat-square&logo=docker&logoColor=1A301E&labelColor=C1D032)
![Docker Compose](https://img.shields.io/badge/Docker%20Compose-Orquestra%C3%A7%C3%A3o-581F0B?style=flat-square&logo=docker&logoColor=F4F2EA&labelColor=F4F2EA)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-1A301E?style=flat-square&logo=supabase&logoColor=1A301E&labelColor=D7DC9A)

---

## Como Instalar e Rodar Localmente

### Pré-requisitos
- [Git](https://git-scm.com/)
- [Docker](https://www.docker.com/) e **Docker Compose** instalados e em execução

### 1. Clonar o repositório
```bash
git clone https://github.com/hosanafg/ra-ifce.git
cd ra-ifce
```

### 2. Configurar as variáveis de ambiente
Crie um arquivo `.env` na raiz do projeto a partir do modelo `.env.example`:

```bash
cp .env.example .env
```

Preencha as credenciais no `.env`:
```env
# Conexão PostgreSQL / Supabase (Session pooler)
SUPABASE_DB_URL=jdbc:postgresql://<host>:5432/postgres?sslmode=require
SUPABASE_DB_USER=<usuario_banco>
SUPABASE_DB_PASSWORD=<senha_banco>

# Autenticação JWT e conta inicial do Administrador
JWT_SECRET=uma-chave-aleatoria-com-mais-de-32-caracteres-aqui
ADMIN_LOGIN=admin
ADMIN_SENHA=ifce@2026
REGISTRO_PUBLICO=false
```

### 3. Subir a aplicação com Docker Compose
```bash
docker compose up -d --build
```

Após o build concluir, acesse no navegador:

| Serviço | URL | Descrição |
| :--- | :--- | :--- |
| **Frontend (Sistema RUI)** | http://localhost:5173 | Portal público do cardápio e painel autenticado |
| **Backend (API REST)** | http://localhost:8080 | API Spring Boot + JPA/Hibernate |

### 4. Primeiro acesso como Administrador
1. Acesse http://localhost:5173/login e clique em **Primeiro acesso Admin** (ou vá direto em http://localhost:5173/primeiro-acesso-admin).
2. Entre com o `ADMIN_LOGIN` e `ADMIN_SENHA` configurados no `.env` e defina sua senha definitiva.
3. No menu **Usuários**, cadastre as contas da equipe (`ESTOQUISTA` e `NUTRICIONISTA`) por CPF.

### Comandos úteis do Docker
```bash
# Ver logs dos containers em tempo real
docker compose logs -f

# Reiniciar após alterações de código
docker compose up -d --build

# Parar os containers preservando volumes e dados
docker compose down
```
> **Importante:** evite usar `docker compose down -v` para não remover volumes locais; os dados principais ficam persistidos no PostgreSQL/Supabase (`ddl-auto: update`).

---

## Design System e Uso de Skills

O projeto adota uma **Skill de agente** versionada em [`.agents/skills/editorial-design-system/`](.agents/skills/editorial-design-system/SKILL.md) (com referência detalhada em [`tokens-and-patterns.md`](.agents/skills/editorial-design-system/references/tokens-and-patterns.md)).

### Para que servem as Skills neste projeto?
As **skills** funcionam como um guia executável para assistentes de IA e desenvolvedores, garantindo que toda nova tela, modal ou componente mantenha identidade visual e acessibilidade consistentes sem regressões:

- **Paleta Editorial (Tema Claro e Tema Escuro WCAG AA/AAA):** fundo único `#F4F2EA` (claro) / `#0E1B12` (escuro), tipografia `Bricolage Grotesque` (títulos) + `Nunito Sans` (corpo) e textura sutil de papel.
- **Componentes Padronizados:** cards sem bordas (`rounded-[14px]`), subcards internos transparentes, botões com foco `#C1D032`, tooltips editoriais padronizadas (`.has-semi-tooltip` dentro de `@layer components` para compatibilidade com Tailwind v4), rodapé unificado com divisória fina e tela de login 50/50 com carrossel.
- **Produtividade e Consistência:** ao evoluir qualquer rota do frontend, a skill é consultada automaticamente para manter o mesmo padrão estético e funcional em todos os perfis (`ADMIN`, `ESTOQUISTA`, `NUTRICIONISTA` e público).

<div align="center">

![Fundo #F4F2EA](https://img.shields.io/badge/Fundo-%23F4F2EA-F4F2EA?style=flat-square&labelColor=1A301E)
![Primária #1A301E](https://img.shields.io/badge/Prim%C3%A1ria-%231A301E-1A301E?style=flat-square&labelColor=D7DC9A)
![Secundária #581F0B](https://img.shields.io/badge/Secund%C3%A1ria-%23581F0B-581F0B?style=flat-square&labelColor=F4F2EA)
![Destaque #C1D032](https://img.shields.io/badge/Destaque-%23C1D032-C1D032?style=flat-square&labelColor=1A301E)
![Suave #D7DC9A](https://img.shields.io/badge/Suave-%23D7DC9A-D7DC9A?style=flat-square&labelColor=1A301E)

</div>

---

## Equipe

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>Cauã Alburquerque</strong><br/><br/>
      <img src="https://img.shields.io/badge/Backend-1A301E?style=flat-square" alt="Backend"/>
      <img src="https://img.shields.io/badge/Banco%20de%20Dados-581F0B?style=flat-square" alt="Banco de Dados"/>
      <img src="https://img.shields.io/badge/Docker-C1D032?style=flat-square&logoColor=1A301E" alt="Docker"/>
    </td>
    <td width="33%" valign="top">
      <strong>Daniel Fernandes</strong><br/><br/>
      <img src="https://img.shields.io/badge/Documenta%C3%A7%C3%A3o-581F0B?style=flat-square&labelColor=F4F2EA" alt="Documentação"/>
    </td>
    <td width="33%" valign="top">
      <strong>Guilherme Vall</strong><br/><br/>
      <img src="https://img.shields.io/badge/Backend-1A301E?style=flat-square" alt="Backend"/>
      <img src="https://img.shields.io/badge/Banco%20de%20Dados-581F0B?style=flat-square" alt="Banco de Dados"/>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <strong>Hosana Fernandes Gomes</strong><br/><br/>
      <img src="https://img.shields.io/badge/UX%2FUI-581F0B?style=flat-square" alt="UX/UI"/>
      <img src="https://img.shields.io/badge/Frontend-1A301E?style=flat-square" alt="Frontend"/>
      <img src="https://img.shields.io/badge/Docker-C1D032?style=flat-square" alt="Docker"/>
    </td>
    <td width="33%" valign="top">
      <strong>Leonel Hagi</strong><br/><br/>
      <img src="https://img.shields.io/badge/Backend-1A301E?style=flat-square" alt="Backend"/>
      <img src="https://img.shields.io/badge/Banco%20de%20Dados-581F0B?style=flat-square" alt="Banco de Dados"/>
    </td>
    <td width="33%" valign="top">
      <strong>Valdemir Cavalcante</strong><br/><br/>
      <img src="https://img.shields.io/badge/Frontend-1A301E?style=flat-square" alt="Frontend"/>
      <img src="https://img.shields.io/badge/QA-D7DC9A?style=flat-square" alt="QA"/>
    </td>
  </tr>
</table>

---

<div align="center">
  <sub><strong>RUI: Restaurante Universitário Integrado</strong> · IFCE Campus Maracanaú · Disciplina de Banco de Dados</sub>
</div>
