# 🐝 PlanBee

**Planejamento, colaboração e controle em um só lugar.**

Grupo 1 - Projeto 23: Evento em Equipe

## 📖 Sobre o projeto

O PlanBee é uma plataforma web desenvolvida para facilitar o planejamento, a organização e o gerenciamento de eventos, centralizando informações, tarefas, responsabilidades e recursos financeiros em um único ambiente.

O projeto nasceu da necessidade de simplificar a organização de eventos, reduzindo a dependência de planilhas, anotações e diferentes ferramentas que dificultam o acompanhamento das atividades.

Com uma interface intuitiva, responsiva e personalizável, o PlanBee busca proporcionar uma experiência mais prática e organizada, desde a criação de um evento até a sua conclusão.

## 🎯 Objetivos

- Centralizar as informações dos eventos.
- Facilitar a organização de tarefas, prazos e responsabilidades.
- Auxiliar no planejamento e controle financeiro.
- Proporcionar uma visão geral do andamento dos eventos.
- Incentivar a organização e a colaboração em equipe.
- Oferecer uma experiência de utilização simples e intuitiva.

## 🚀 Funcionalidades

- **Home:** apresentação da plataforma, cadastro, login e consulta de planos.
- **Dashboard:** visualização de indicadores, orçamento, próximas tarefas e eventos cadastrados.
- **Eventos:** criação, edição, visualização, duplicação, exclusão, busca e filtragem de eventos.
- **Planejamento (em desenvolvimento):** organização de tarefas, prazos, prioridades e responsáveis.
- **Orçamento (em desenvolvimento):** acompanhamento de despesas e controle financeiro dos eventos.
- **Configurações:** personalização do perfil, temas, cores, planos e preferências da conta.

## 💻 Tecnologias utilizadas

- HTML5 — estruturação das páginas.
- CSS3 — estilização, responsividade e padronização visual.
- JavaScript — interatividade, funcionalidades e manipulação de dados.
- LocalStorage — persistência demonstrativa dos dados.
- Lucide Icons — biblioteca de ícones.
- Figma — prototipação e identidade visual.
- Git e GitHub — versionamento e colaboração.
- GitHub Pages — publicação da aplicação.

## ⚙️ Desenvolvimento

O projeto foi desenvolvido com uma arquitetura modular, utilizando componentes compartilhados, armazenamento centralizado e padrões de código para garantir a integração entre as páginas.

O versionamento foi organizado por meio de branches de funcionalidades, Pull Requests, revisões de código e testes de integração.

## 🌐 Acesse o projeto

[Conheça o PlanBee](https://planbee-transforme-se.github.io/PlanBee/)

## 📚 Contexto educacional

O PlanBee é um projeto educacional desenvolvido durante a formação do Instituto PROA, pelo Grupo 1 — Projeto 23: Evento em Equipe.

O projeto tem como finalidade aplicar conhecimentos de desenvolvimento web, experiência do usuário, metodologias ágeis, versionamento e trabalho em equipe na construção de uma solução funcional.

A versão atual possui caráter demonstrativo, utilizando armazenamento local, sem integração com servidores, autenticação real ou sistemas de pagamento.

**PlanBee — Grandes eventos começam com um bom planejamento.**

---

# Documentação técnica

## Armazenamento de dados

O PlanBee utiliza localStorage para simular a persistência
de dados, sem a necessidade de um back-end.

O gerenciamento do armazenamento é centralizado no
arquivo js/storage.js.

### Funções disponíveis

- salvarDados(chave, dados): armazena informações.
- buscarDados(chave, valorPadrao): recupera informações.
- removerDados(chave): remove informações.
- gerarId(): gera um identificador único.

### Chaves de armazenamento

- STORAGE_KEYS.USUARIOS
- STORAGE_KEYS.SESSAO
- STORAGE_KEYS.EVENTOS
- STORAGE_KEYS.TAREFAS
- STORAGE_KEYS.DESPESAS
- STORAGE_KEYS.CONFIGURACOES

### Relacionamento dos dados

Cada usuário possui um identificador único.

Os eventos são vinculados aos usuários pelo usuarioId.

As tarefas e despesas são vinculadas aos eventos
pelo eventoId.

O Dashboard consulta esses dados para calcular
e apresentar os indicadores da plataforma.

### Exemplo de utilização

```js
const eventos = buscarDados(STORAGE_KEYS.EVENTOS, []);
```

### Importante

Utilizar o Live Server durante o desenvolvimento.

Não armazenar senhas reais ou informações sensíveis.

A autenticação é exclusivamente demonstrativa.

## Estrutura dos dados

Todos os desenvolvedores devem seguir os padrões abaixo
para garantir a integração entre as páginas.

### Usuário

```js
{
    id: "usuario-01",
    nome: "Usuário Teste",
    email: "teste@exemplo.com",
    plano: "gratis",
    periodo: "mensal"
}
```

Planos: gratis, pro, equipe.
Períodos: mensal, anual.

### Sessão

```js
{
    usuarioId: "usuario-01"
}
```

### Evento

```js
{
    id: "evento-01",
    usuarioId: "usuario-01",
    nome: "Feira de Tecnologia",
    descricao: "Apresentação de projetos",
    data: "2026-12-15",
    local: "São Paulo",
    categoria: "academico",
    contato: "",
    convidados: 120,
    status: "planejando",
    orcamento: 5000
}
```

Status: planejando, em-andamento, concluido.

### Tarefa

```js
{
    id: "tarefa-01",
    eventoId: "evento-01",
    titulo: "Preparar apresentação",
    descricao: "",
    responsavel: "Ryan",
    prazo: "2026-12-10",
    prioridade: "alta",
    status: "pendente"
}
```

Prioridades: baixa, media, alta.
Status: pendente, em-andamento, concluido.

### Despesa

```js
{
    id: "despesa-01",
    eventoId: "evento-01",
    descricao: "Decoração",
    categoria: "decoracao",
    valor: 250,
    data: "2026-12-05",
    status: "pago"
}
```

Status: pendente, pago.

### Regras gerais

- Gerar IDs utilizando a função gerarId().
- Armazenar datas no formato AAAA-MM-DD.
- Armazenar valores monetários como números.
- Armazenar usuários, eventos, tarefas e despesas em arrays.
- Armazenar a sessão como um objeto.
- Utilizar as chaves definidas em STORAGE_KEYS.
- Filtrar os eventos pelo ID do usuário logado.
- Filtrar tarefas e despesas pelo ID do evento.
- Não armazenar senhas reais.

## Configurações por conta

As preferências são acessadas por `obterConfiguracoes()` e
`salvarConfiguracoes(configuracoes, usuarioIdEsperado)`. O segundo argumento
impede que uma página aberta com uma conta grave alterações depois que a sessão
for trocada em outra aba.

A chave `STORAGE_KEYS.CONFIGURACOES` guarda um repositório por usuário:

```js
{
    versao: 2,
    usuarios: {
        "usuario-01": {
            nome: "", // vazio usa o nome do cadastro
            foto: null,
            tema: "claro", // claro, escuro ou automatico
            cor: "amarelo", // amarelo, azul, lilas, verde ou rosa
            notificacoes: { tarefas: true, orcamento: true, novidades: false },
            privacidade: { perfilVisivel: true, dadosUso: false },
            seguranca: { doisFatores: false },
            renovacao: null
        }
    }
}
```

O formato antigo guardava uma única configuração sem identificar seu dono.
Esses valores são preservados em `legado` na primeira gravação, mas não são
aplicados automaticamente a nenhuma conta. Cada usuário deve escolher novamente
suas preferências. Cadastros, eventos, tarefas e despesas mantêm o formato anterior.

Plano e período continuam no cadastro do usuário. `obterConfiguracoes()` inclui
esses valores na leitura; a alteração deve usar
`alterarPlanoUsuario(plano, periodo, usuarioIdEsperado)`. O catálogo de preços
da Home e de Configurações é compartilhado em `js/planos.js`.

Outros helpers da conta:

- `obterUsuarioDaSessao(usuarioIdEsperado)`: retorna a conta da sessão ou `null`.
- `obterDadosExportacao(usuarioIdEsperado)`: reúne somente os dados da conta atual,
  sem sessão ou senhas. Tarefas e despesas são selecionadas pelos IDs dos eventos.
- `excluirContaUsuario(usuarioIdEsperado)`: exclui somente a conta atual e seus
  registros vinculados, preservando outras contas.

Gravações retornam `false` quando não podem ser concluídas. Operações que alteram
várias chaves tentam restaurar os valores originais em caso de falha; o
`localStorage` não oferece transações entre chaves ou abas.

### Escopo demonstrativo

Login, formulário de senha e seleção de planos são demonstrativos. Não há cobrança,
validação de senha, envio de e-mails, verificação em duas etapas ou compartilhamento
real entre equipes. Preferências de notificações e privacidade ficam salvas para
a demonstração. A escolha de plano não limita nem remove eventos nesta versão.

### Testes de armazenamento

Com Node.js instalado, execute na raiz do repositório:

```bash
node --test tests/storage.test.cjs
```

Os testes usam dados fictícios e armazenamento em memória. Cobrem isolamento entre
contas, exportação, exclusão, migração das preferências, planos, troca de sessão,
dados inválidos e falhas de gravação.
