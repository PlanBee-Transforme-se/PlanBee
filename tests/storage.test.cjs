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
  tarefas: 'planbee_tarefas', despesas: 'planbee_despesas', config: 'planbee_configuracoes'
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
  for (const failurePosition of [1, 3, 6]) {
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
