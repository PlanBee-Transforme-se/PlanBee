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

// Configurações da interface (usadas por configuracoes.js e main.js)

const CONFIG_PADRAO = Object.freeze({
    nome: "", // vazio = usar o nome do cadastro
    foto: null,
    tema: "claro",
    cor: "amarelo",
    notificacoes: { tarefas: true, orcamento: true, novidades: false },
    privacidade: { perfilVisivel: true, dadosUso: false },
    seguranca: { doisFatores: false },
    plano: "pro", // "gratuito" | "pro" | "equipe"
    renovacao: null // data ISO da próxima renovação (planos pagos)
});

function obterConfiguracoes() {
    let salvas = {};

    try {
        salvas = buscarDados(STORAGE_KEYS.CONFIGURACOES, {}) || {};
    } catch {
        salvas = {}; // JSON corrompido: volta ao padrão
    }

    return {
        ...CONFIG_PADRAO,
        ...salvas,
        notificacoes: { ...CONFIG_PADRAO.notificacoes, ...salvas.notificacoes },
        privacidade: { ...CONFIG_PADRAO.privacidade, ...salvas.privacidade },
        seguranca: { ...CONFIG_PADRAO.seguranca, ...salvas.seguranca }
    };
}

// Retorna true/false (salvarDados não retorna valor e lança erro se a cota estourar)
function salvarConfiguracoes(configuracoes) {
    try {
        salvarDados(STORAGE_KEYS.CONFIGURACOES, configuracoes);
        return true;
    } catch {
        return false;
    }
}

// Nome do usuário logado, conforme o cadastro (auth.js)
function obterNomeUsuarioLogado() {
    try {
        const sessao = buscarDados(STORAGE_KEYS.SESSAO, null);
        const usuarios = buscarDados(STORAGE_KEYS.USUARIOS, []);
        const usuario = usuarios.find((u) => u.id === sessao?.usuarioId);
        return usuario?.nome || null;
    } catch {
        return null;
    }
}

// Nome mostrado em todo o site: o das Configurações, se foi alterado;
// senão o do cadastro. ("Usuário" salvo é valor antigo do padrão e conta como vazio.)
function obterNomeExibicao() {
    const { nome } = obterConfiguracoes();
    const personalizado = nome && nome.trim() && nome.trim() !== "Usuário" ? nome.trim() : "";
    return personalizado || obterNomeUsuarioLogado() || "Usuário";
}