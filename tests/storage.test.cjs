// Execute na raiz do projeto: node --test tests/storage.test.cjs
// Datas de renovação usam UTC neste processo para resultados reproduzíveis.
process.env.TZ = "UTC";

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'storage.js'), 'utf8');
const keys = {
  usuarios: 'planbee_usuarios', sessao: 'planbee_sessao', eventos: 'planbee_eventos',
  tarefas: 'planbee_tarefas', despesas: 'planbee_despesas', lembretes: 'planbee_lembretes',
  config: 'planbee_configuracoes'
};
const plain = (value) => value === undefined ? value : JSON.parse(JSON.stringify(value));

function app({ now = '2027-01-31T12:00:00.000Z', overrides = {} } = {}) {
  const seed = {
    [keys.usuarios]: [
      { id: 'a', nome: 'Ana', email: 'ana@example.test', plano: 'gratis', periodo: 'mensal', senha: 'NAO-EXPORTAR' },
      { id: 'b', nome: 'Bia', email: 'bia@example.test', plano: 'equipe', periodo: 'anual' }
    ],
    [keys.sessao]: { usuarioId: 'a' },
    [keys.eventos]: [{ id: 'ea', usuarioId: 'a', nome: 'Evento Ana' }, { id: 'eb', usuarioId: 'b', nome: 'Evento Bia' }],
    [keys.tarefas]: [{ id: 'ta', eventoId: 'ea' }, { id: 'tb', eventoId: 'eb' }, { id: 'orfao' }],
    [keys.despesas]: [{ id: 'da', eventoId: 'ea', valor: 1 }, { id: 'db', eventoId: 'eb', valor: 2 }],
    [keys.lembretes]: [{ id: 'la', eventoId: 'ea', texto: 'Lembrete Ana' }, { id: 'lb', eventoId: 'eb', texto: 'Lembrete Bia' }, { id: 'lo', eventoId: 'evento-inexistente' }],
    [keys.config]: { versao: 2, usuarios: { a: { nome: 'Ana pessoal', tema: 'escuro' }, b: { nome: 'Bia pessoal', cor: 'lilas' } } },
    outro_aplicativo: { preservar: true },
    ...overrides
  };
  const values = new Map(Object.entries(seed).map(([key, value]) => [key, JSON.stringify(value)]));
  let writes = 0;
  let failOnWrite = Infinity;
  const fail = () => {
    writes++;
    if (writes === failOnWrite) throw new Error('QuotaExceededError (simulado)');
  };
  const storage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => { fail(); values.set(key, String(value)); },
    removeItem: (key) => { fail(); values.delete(key); }
  };
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return new Date(now).getTime(); }
  }
  const context = vm.createContext({ localStorage: storage, Date: TestDate, console, crypto: { randomUUID: () => 'teste-id' } });
  vm.runInContext(code, context);
  const run = (expression) => plain(vm.runInContext(expression, context));
  return {
    run, storage, values,
    get: (key) => JSON.parse(storage.getItem(key)),
    set: (key, value) => values.set(key, JSON.stringify(value)),
    session: (id) => values.set(keys.sessao, JSON.stringify({ usuarioId: id })),
    snapshot: () => [...values.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    failNext: (number) => { failOnWrite = writes + number; },
    writes: () => writes
  };
}

test('preferências e nome permanecem isolados entre duas contas', () => {
  const env = app();
  assert.equal(env.run('obterNomeExibicao()'), 'Ana pessoal');
  assert.equal(env.run('salvarConfiguracoes({...obterConfiguracoes(), nome:"Nova Ana", tema:"automatico"}, "a")'), true);
  env.session('b');
  assert.equal(env.run('obterNomeExibicao()'), 'Bia pessoal');
  assert.equal(env.run('obterConfiguracoes().tema'), 'claro');
  assert.equal(env.run('obterConfiguracoes().plano'), 'equipe');
  assert.equal(env.run('obterConfiguracoes().periodo'), 'anual');
  env.session('a');
  assert.equal(env.run('obterNomeExibicao()'), 'Nova Ana');
  assert.equal(env.run('obterConfiguracoes().tema'), 'automatico');
});

test('preferências globais legadas não são atribuídas a nenhuma conta', () => {
  const legado = { nome: 'Outra pessoa', foto: 'data:image/jpeg;base64,AAA=', plano: 'pro', tema: 'escuro' };
  const env = app({ overrides: { [keys.config]: legado } });
  const before = env.snapshot();
  assert.equal(env.run('obterNomeExibicao()'), 'Ana');
  assert.equal(env.run('obterConfiguracoes().plano'), 'gratis');
  assert.equal(env.run('obterConfiguracoes().foto'), null);
  assert.deepEqual(env.snapshot(), before);
  assert.equal(env.run('salvarConfiguracoes({...obterConfiguracoes(), cor:"rosa"}, "a")'), true);
  assert.deepEqual(env.get(keys.config).legado, legado);
  env.session('b');
  assert.equal(env.run('obterNomeExibicao()'), 'Bia');
  assert.equal(env.run('obterConfiguracoes().cor'), 'amarelo');
  assert.equal(env.run('obterConfiguracoes().plano'), 'equipe');
});

test('plano e período canônicos vêm do cadastro, não da preferência', () => {
  const env = app();
  assert.equal(env.run('salvarConfiguracoes({...obterConfiguracoes(), plano:"pro", periodo:"anual"}, "a")'), true);
  assert.equal(env.run('obterConfiguracoes().plano'), 'gratis');
  assert.equal(env.run('obterConfiguracoes().periodo'), 'mensal');
  assert.equal(env.get(keys.config).usuarios.a.plano, undefined);
  assert.equal(env.get(keys.config).usuarios.a.periodo, undefined);
  assert.equal(env.run('alterarPlanoUsuario("pro", "anual", "a")'), true);
  assert.equal(env.get(keys.usuarios)[0].plano, 'pro');
  assert.equal(env.get(keys.usuarios)[0].periodo, 'anual');
  assert.equal(env.get(keys.usuarios)[1].plano, 'equipe');
  assert.equal(env.run('obterConfiguracoes().plano'), 'pro');
  assert.equal(env.run('alterarPlanoUsuario("gratis", "anual", "a")'), true);
  assert.equal(env.run('obterConfiguracoes().periodo'), 'mensal');
  assert.equal(env.run('obterConfiguracoes().renovacao'), null);
});

test('renovação mensal respeita fim de mês e não muda quando a tela lê os dados', () => {
  const env = app();
  assert.equal(env.run('alterarPlanoUsuario("pro", "mensal", "a")'), true);
  assert.equal(env.run('obterConfiguracoes().renovacao'), '2027-02-28T12:00:00.000Z');
  const before = env.snapshot();
  const writes = env.writes();
  env.run('obterConfiguracoes(); obterNomeExibicao(); obterDadosExportacao("a")');
  assert.equal(env.run('alterarPlanoUsuario("pro", "mensal", "a")'), true);
  assert.deepEqual(env.snapshot(), before);
  assert.equal(env.writes(), writes);
});

test('renovação anual em ano bissexto não salta para março', () => {
  const env = app({ now: '2028-02-29T12:00:00.000Z' });
  assert.equal(env.run('alterarPlanoUsuario("pro", "anual", "a")'), true);
  assert.equal(env.run('obterConfiguracoes().renovacao'), '2029-02-28T12:00:00.000Z');
});

test('exportação inclui somente cadastro permitido, eventos e dependências da conta atual', () => {
  const env = app();
  const data = env.run('obterDadosExportacao("a")');
  assert.equal(data.usuario.nome, 'Ana');
  assert.equal(data.usuario.senha, undefined);
  assert.equal(data.sessao, undefined);
  assert.deepEqual(data.eventos.map((row) => row.id), ['ea']);
  assert.deepEqual(data.tarefas.map((row) => row.id), ['ta']);
  assert.deepEqual(data.despesas.map((row) => row.id), ['da']);
  assert.deepEqual(data.lembretes.map((row) => row.id), ['la']);
  assert.equal(data.configuracoes.nome, 'Ana pessoal');
  assert.equal(JSON.stringify(data).includes('Bia'), false);
  assert.equal(env.writes(), 0);
});

test('exclusão remove só a conta ativa, preservando outra conta e registros não relacionados', () => {
  const env = app();
  assert.equal(env.run('excluirContaUsuario("a")'), true);
  assert.equal(env.get(keys.sessao), null);
  assert.deepEqual(env.get(keys.usuarios).map((row) => row.id), ['b']);
  assert.deepEqual(env.get(keys.eventos).map((row) => row.id), ['eb']);
  assert.deepEqual(env.get(keys.tarefas).map((row) => row.id), ['tb', 'orfao']);
  assert.deepEqual(env.get(keys.despesas).map((row) => row.id), ['db']);
  assert.deepEqual(env.get(keys.lembretes).map((row) => row.id), ['lb', 'lo']);
  assert.equal(env.get(keys.config).usuarios.a, undefined);
  assert.equal(env.get(keys.config).usuarios.b.nome, 'Bia pessoal');
  assert.deepEqual(env.get('outro_aplicativo'), { preservar: true });
});

test('troca de sessão impede gravação, alteração de plano, exportação e exclusão da tela antiga', () => {
  const env = app();
  env.session('b');
  const before = env.snapshot();
  assert.equal(env.run('obterUsuarioDaSessao("a")'), null);
  assert.equal(env.run('salvarConfiguracoes({nome:"Indevido"}, "a")'), false);
  assert.equal(env.run('alterarPlanoUsuario("pro", "mensal", "a")'), false);
  assert.equal(env.run('obterDadosExportacao("a")'), null);
  assert.equal(env.run('excluirContaUsuario("a")'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('sessão inexistente não usa preferências nem permite mutação de contas', () => {
  const env = app();
  env.session('nao-existe');
  const before = env.snapshot();
  assert.equal(env.run('obterUsuarioDaSessao()'), null);
  assert.equal(env.run('obterNomeExibicao()'), 'Usuário');
  assert.equal(env.run('salvarConfiguracoes({nome:"Indevido"})'), false);
  assert.equal(env.run('alterarPlanoUsuario("pro")'), false);
  assert.equal(env.run('obterDadosExportacao()'), null);
  assert.equal(env.run('excluirContaUsuario()'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('falha ao gravar preferências não modifica nenhuma conta', () => {
  const env = app();
  const before = env.snapshot();
  env.failNext(1);
  assert.equal(env.run('salvarConfiguracoes({...obterConfiguracoes(), nome:"Não salvo"}, "a")'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('falha na segunda escrita do plano restaura preferências e cadastro', () => {
  const env = app();
  const before = env.snapshot();
  env.failNext(2);
  assert.equal(env.run('alterarPlanoUsuario("pro", "anual", "a")'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('falha parcial na exclusão restaura dados e sessão originais', () => {
  for (const failurePosition of [1, 3, 5, 7]) {
    const env = app();
    const before = env.snapshot();
    env.failNext(failurePosition);
    assert.equal(env.run('excluirContaUsuario("a")'), false);
    assert.deepEqual(env.snapshot(), before);
  }
});

test('JSON de preferências corrompido não é sobrescrito, exportado como vazio nem excluído', () => {
  const env = app();
  env.values.set(keys.config, '{invalid-json');
  const before = env.snapshot();
  assert.equal(env.run('obterConfiguracoes().nome'), '');
  assert.equal(env.run('salvarConfiguracoes({nome:"Teste"}, "a")'), false);
  assert.equal(env.run('alterarPlanoUsuario("pro", "mensal", "a")'), false);
  assert.equal(env.run('obterDadosExportacao("a")'), null);
  assert.equal(env.run('excluirContaUsuario("a")'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('coleção inválida interrompe exportação e exclusão sem perda de dados', () => {
  const env = app({ overrides: { [keys.tarefas]: { invalido: true } } });
  const before = env.snapshot();
  assert.equal(env.run('obterDadosExportacao("a")'), null);
  assert.equal(env.run('excluirContaUsuario("a")'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('ID de evento duplicado entre contas não expõe ou apaga dependências ambíguas', () => {
  const env = app({ overrides: { [keys.eventos]: [{ id: 'x', usuarioId: 'a' }, { id: 'x', usuarioId: 'b' }] } });
  const before = env.snapshot();
  assert.equal(env.run('obterDadosExportacao("a")'), null);
  assert.equal(env.run('excluirContaUsuario("a")'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('status legados são lidos no padrão canônico sem regravar o armazenamento', () => {
  const env = app();
  const before = env.snapshot();
  assert.deepEqual(env.run('["fazer", "andamento", "pendente", "em-andamento", "concluido", "desconhecido", null].map(normalizarStatusTarefa)'),
    ['pendente', 'em-andamento', 'pendente', 'em-andamento', 'concluido', 'pendente', 'pendente']);
  assert.deepEqual(env.snapshot(), before);
  assert.equal(env.writes(), 0);
});

test('consulta de evento exige sessão, dono e identificador sem ambiguidade', () => {
  const env = app();
  assert.equal(env.run('obterEventoDaConta("ea", "a").nome'), 'Evento Ana');
  assert.equal(env.run('obterEventoDaConta("eb", "a")'), null);
  assert.equal(env.run('obterEventoDaConta("ausente", "a")'), null);
  env.session('b');
  assert.equal(env.run('obterEventoDaConta("ea", "a")'), null);
  for (const owner of ['a', 'b']) {
    const duplicate = app({ overrides: { [keys.eventos]: [{ id: 'ea', usuarioId: 'a' }, { id: 'ea', usuarioId: owner }] } });
    assert.equal(duplicate.run('obterEventoDaConta("ea", "a")'), null);
    assert.equal(duplicate.run('excluirEventoDaConta("ea", "a")'), false);
    assert.equal(duplicate.writes(), 0);
  }
});

test('alterações de tarefas, despesas e lembretes recebem e modificam só o evento escolhido', () => {
  for (const key of [keys.tarefas, keys.despesas, keys.lembretes]) {
    const records = [
      { id: 'atual', eventoId: 'ea', detalhe: { preservar: true } },
      { id: 'mesma-conta', eventoId: 'ea2' },
      { id: 'outra-conta', eventoId: 'eb' },
      { id: 'orfao' }
    ];
    const env = app({ overrides: { [key]: records } });
    env.set(keys.eventos, [...env.get(keys.eventos), { id: 'ea2', usuarioId: 'a' }]);
    const otherData = env.snapshot().filter(([storageKey]) => storageKey !== key);
    const result = env.run('alterarRegistrosDoEvento(' + JSON.stringify(key) + ', "ea", "a", (lista) => { if (lista.length !== 1 || lista[0].id !== "atual") throw new Error("Escopo incorreto"); return [...lista.map((registro) => ({...registro, revisado: true})), {id:"novo", eventoId:"ea"}]; })');
    assert.equal(result, true);
    assert.deepEqual(env.get(key).filter((record) => record.eventoId !== 'ea'), records.slice(1));
    assert.deepEqual(env.get(key).filter((record) => record.eventoId === 'ea'), [
      { ...records[0], revisado: true }, { id: 'novo', eventoId: 'ea' }
    ]);
    assert.deepEqual(env.snapshot().filter(([storageKey]) => storageKey !== key), otherData);
  }
});

test('callback inválido ou tentativa de vincular registros a outro evento não é gravado', () => {
  const callbacks = [
    '() => null',
    '() => ({})',
    '() => undefined',
    '() => [null]',
    '() => [{id:"",eventoId:"ea"}]',
    '() => [{id:123,eventoId:"ea"}]',
    '() => [{id:"novo",eventoId:"eb"}]',
    '() => [{id:"tb",eventoId:"ea"}]',
    '() => [{id:"novo",eventoId:"ea"},{id:"novo",eventoId:"ea"}]',
    '(lista) => { lista[0].id = "tb"; return lista; }',
    '() => { throw new Error("Falha do formulário"); }'
  ];
  for (const callback of callbacks) {
    const env = app();
    const before = env.snapshot();
    assert.equal(env.run('alterarRegistrosDoEvento(STORAGE_KEYS.TAREFAS, "ea", "a", ' + callback + ')'), false);
    assert.deepEqual(env.snapshot(), before);
    assert.equal(env.writes(), 0);
  }
  const env = app();
  const before = env.snapshot();
  for (const key of [keys.usuarios, keys.sessao, keys.eventos, keys.config, 'outro_aplicativo']) {
    assert.equal(env.run('alterarRegistrosDoEvento(' + JSON.stringify(key) + ', "ea", "a", () => [])'), false);
  }
  assert.deepEqual(env.snapshot(), before);
});

test('evento apagado, transferido ou sessão trocada impede gravação de dados da tela antiga', () => {
  const scenarios = [
    (env) => env.set(keys.eventos, env.get(keys.eventos).filter((event) => event.id !== 'ea')),
    (env) => env.set(keys.eventos, env.get(keys.eventos).map((event) => event.id === 'ea' ? {...event, usuarioId: 'b'} : event)),
    (env) => env.session('b'),
    (env) => env.values.delete(keys.sessao)
  ];
  for (const change of scenarios) {
    const env = app();
    change(env);
    const before = env.snapshot();
    assert.equal(env.run('alterarRegistrosDoEvento(STORAGE_KEYS.DESPESAS, "ea", "a", (lista) => [...lista,{id:"nova",eventoId:"ea",valor:10}])'), false);
    assert.equal(env.run('alterarEventoDaConta("ea", "a", (evento) => ({...evento, orcamento:50}))'), false);
    assert.equal(env.run('excluirEventoDaConta("ea", "a")'), false);
    assert.deepEqual(env.snapshot(), before);
    assert.equal(env.writes(), 0);
  }
});

test('coleções corrompidas não são sobrescritas pelas alterações ou exclusão de evento', () => {
  for (const key of [keys.eventos, keys.tarefas, keys.despesas, keys.lembretes]) {
    for (const invalid of ['{json-invalido', '{}', 'null']) {
      const env = app();
      env.values.set(key, invalid);
      const before = env.snapshot();
      if (key === keys.eventos) {
        assert.equal(env.run('obterEventoDaConta("ea", "a")'), null);
        assert.equal(env.run('alterarEventoDaConta("ea", "a", (evento) => ({...evento, orcamento:10}))'), false);
      } else {
        assert.equal(env.run('alterarRegistrosDoEvento(' + JSON.stringify(key) + ', "ea", "a", () => [])'), false);
      }
      assert.equal(env.run('excluirEventoDaConta("ea", "a")'), false);
      assert.equal(env.run('obterDadosExportacao("a")'), null);
      assert.equal(env.run('excluirContaUsuario("a")'), false);
      assert.deepEqual(env.snapshot(), before);
      assert.equal(env.writes(), 0);
    }
  }
});

test('falha de gravação de tarefas, despesas ou lembretes não confirma nem modifica dados', () => {
  for (const key of [keys.tarefas, keys.despesas, keys.lembretes]) {
    const env = app();
    const before = env.snapshot();
    env.failNext(1);
    assert.equal(env.run('alterarRegistrosDoEvento(' + JSON.stringify(key) + ', "ea", "a", (lista) => [...lista,{id:"novo",eventoId:"ea"}])'), false);
    assert.deepEqual(env.snapshot(), before);
  }
});

test('limites do orçamento alteram apenas o evento atual e mantêm os campos existentes', () => {
  const env = app();
  const otherEvent = env.get(keys.eventos)[1];
  assert.equal(env.run('alterarEventoDaConta("ea", "a", (evento) => ({...evento, orcamentoCategorias:{alimentacao:200}}))'), true);
  assert.deepEqual(env.get(keys.eventos)[0], {
    id: 'ea', usuarioId: 'a', nome: 'Evento Ana', orcamentoCategorias: { alimentacao: 200 }
  });
  assert.deepEqual(env.get(keys.eventos)[1], otherEvent);
  const before = env.snapshot();
  for (const callback of [
    '() => null',
    '(evento) => ({...evento,id:"eb"})',
    '(evento) => ({...evento,usuarioId:"b"})',
    '() => { throw new Error("Erro"); }'
  ]) {
    assert.equal(env.run('alterarEventoDaConta("ea", "a", ' + callback + ')'), false);
    assert.deepEqual(env.snapshot(), before);
  }
  env.failNext(1);
  assert.equal(env.run('alterarEventoDaConta("ea", "a", (evento) => ({...evento, nome:"Não salvo"}))'), false);
  assert.deepEqual(env.snapshot(), before);
});

test('exclusão de evento remove suas dependências e preserva a conta e os outros eventos', () => {
  const env = app();
  const accountBefore = env.get(keys.usuarios);
  const configBefore = env.get(keys.config);
  env.set(keys.eventos, [...env.get(keys.eventos), { id: 'ea2', usuarioId: 'a' }]);
  env.set(keys.lembretes, [...env.get(keys.lembretes), { id: 'la2', eventoId: 'ea2' }]);
  assert.equal(env.run('excluirEventoDaConta("ea", "a")'), true);
  assert.deepEqual(env.get(keys.eventos).map((row) => row.id), ['eb', 'ea2']);
  assert.deepEqual(env.get(keys.tarefas).map((row) => row.id), ['tb', 'orfao']);
  assert.deepEqual(env.get(keys.despesas).map((row) => row.id), ['db']);
  assert.deepEqual(env.get(keys.lembretes).map((row) => row.id), ['lb', 'lo', 'la2']);
  assert.deepEqual(env.get(keys.usuarios), accountBefore);
  assert.deepEqual(env.get(keys.config), configBefore);
  assert.equal(env.get(keys.sessao).usuarioId, 'a');
});

test('falha em cada etapa da exclusão de evento restaura evento, tarefas, despesas e lembretes', () => {
  for (const position of [1, 2, 3, 4]) {
    const env = app();
    const before = env.snapshot();
    env.failNext(position);
    assert.equal(env.run('excluirEventoDaConta("ea", "a")'), false);
    assert.deepEqual(env.snapshot(), before);
  }
});

test('contas anteriores à criação de lembretes continuam exportando e mantêm rollback correto', () => {
  const env = app();
  env.values.delete(keys.lembretes);
  assert.deepEqual(env.run('obterDadosExportacao("a").lembretes'), []);
  assert.equal(env.values.has(keys.lembretes), false);
  const before = env.snapshot();
  env.failNext(6);
  assert.equal(env.run('excluirContaUsuario("a")'), false);
  assert.deepEqual(env.snapshot(), before);
  assert.equal(env.values.has(keys.lembretes), false);
});
