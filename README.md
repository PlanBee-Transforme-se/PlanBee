# PlanBee
Grupo 1 - Projeto 23: Evento em Equipe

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