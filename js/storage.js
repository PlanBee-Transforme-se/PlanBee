// Gerenciamento do armazenamento local de dados do PlanBee.

// Chaves de armazenamento do PlanBee

const STORAGE_KEYS = Object.freeze({
    USUARIOS: "planbee_usuarios",
    SESSAO: "planbee_sessao",
    EVENTOS: "planbee_eventos",
    TAREFAS: "planbee_tarefas",
    DESPESAS: "planbee_despesas",
    CONFIGURACOES: "planbee_configuracoes"
});

// Salvar dados

function salvarDados(chave, dados) {
    localStorage.setItem(chave, JSON.stringify(dados));
}

// Buscar dados

function buscarDados(chave, valorPadrao = null) {
    const dados = localStorage.getItem(chave);

    return dados !== null
        ? JSON.parse(dados)
        : valorPadrao;
}

// Remover dados

function removerDados(chave) {
    localStorage.removeItem(chave);
}

// Gerar identificadores únicos

function gerarId() {
    return crypto.randomUUID();
}