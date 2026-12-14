// Gerenciamento do armazenamento local de dados do PlanBee.

// Chaves de armazenamento do PlanBee

const STORAGE_KEYS = Object.freeze({
    USUARIOS: "planbee_usuarios",
    SESSAO: "planbee_sessao",
    EVENTOS: "planbee_eventos",
    TAREFAS: "planbee_tarefas",
    DESPESAS: "planbee_despesas",
    LEMBRETES: "planbee_lembretes",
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

// Configurações da interface, separadas por conta neste navegador.

const CONFIG_PADRAO = Object.freeze({
    nome: "", // vazio = usar o nome do cadastro
    foto: null,
    tema: "claro",
    cor: "amarelo",
    notificacoes: { tarefas: true, orcamento: true, novidades: false },
    privacidade: { perfilVisivel: true, dadosUso: false },
    seguranca: { doisFatores: false },
    plano: "gratis",
    periodo: "mensal",
    renovacao: null // data demonstrativa; não representa uma cobrança real
});

function lerListaDoArmazenamento(chave) {
    const lista = buscarDados(chave, []);
    if (!Array.isArray(lista)) {
        throw new Error("Os dados salvos não estão no formato esperado.");
    }
    return lista;
}

// O ID esperado impede uma ação antiga de atingir outra conta após troca de sessão.
function obterUsuarioDaSessao(usuarioIdEsperado = null) {
    try {
        const sessao = buscarDados(STORAGE_KEYS.SESSAO, null);
        if (!sessao?.usuarioId ||
            (usuarioIdEsperado !== null && sessao.usuarioId !== usuarioIdEsperado)) {
            return null;
        }
        return lerListaDoArmazenamento(STORAGE_KEYS.USUARIOS)
            .find((usuario) => usuario?.id === sessao.usuarioId) || null;
    } catch {
        return null;
    }
}

function objetoDeConfiguracaoValido(valor) {
    return valor !== null && typeof valor === "object" && !Array.isArray(valor);
}

// Compatibilidade com as tarefas criadas na primeira versão do Planejamento.
// A leitura não regrava dados; as páginas usam o status canônico ao salvar.
function normalizarStatusTarefa(status) {
    if (status === "fazer") return "pendente";
    if (status === "andamento") return "em-andamento";
    return ["pendente", "em-andamento", "concluido"].includes(status)
        ? status : "pendente";
}

function lerEventoDaConta(eventoId, usuarioIdEsperado = null) {
    const usuario = obterUsuarioDaSessao(usuarioIdEsperado);
    if (!usuario || typeof eventoId !== "string" || !eventoId.trim()) {
        throw new Error("A sessão ou o evento não está disponível.");
    }
    const eventos = lerListaDoArmazenamento(STORAGE_KEYS.EVENTOS);
    const encontrados = eventos.filter((evento) => evento?.id === eventoId);
    if (encontrados.length !== 1 || encontrados[0].usuarioId !== usuario.id) {
        throw new Error("O evento não pertence à conta atual ou possui um ID duplicado.");
    }
    return { usuario, eventos, evento: encontrados[0] };
}

function obterEventoDaConta(eventoId, usuarioIdEsperado = null) {
    try {
        return lerEventoDaConta(eventoId, usuarioIdEsperado).evento;
    } catch {
        return null;
    }
}

// O callback recebe apenas registros do evento validado. Erros e dados inválidos
// interrompem a operação, sem transformar uma coleção corrompida em lista vazia.
function alterarRegistrosDoEvento(chave, eventoId, usuarioIdEsperado, atualizar) {
    const permitidas = [STORAGE_KEYS.TAREFAS, STORAGE_KEYS.DESPESAS, STORAGE_KEYS.LEMBRETES];
    if (!permitidas.includes(chave) || typeof atualizar !== "function") return false;
    try {
        lerEventoDaConta(eventoId, usuarioIdEsperado);
        const todos = lerListaDoArmazenamento(chave);
        const doEvento = todos.filter((registro) => registro?.eventoId === eventoId);
        const outros = todos.filter((registro) => registro?.eventoId !== eventoId);
        const atualizados = atualizar(JSON.parse(JSON.stringify(doEvento)));
        if (!Array.isArray(atualizados)) return false;
        const ids = new Set(outros.map((registro) => registro?.id));
        for (const registro of atualizados) {
            if (!objetoDeConfiguracaoValido(registro) ||
                typeof registro.id !== "string" || !registro.id.trim() ||
                registro.eventoId !== eventoId || ids.has(registro.id)) {
                return false;
            }
            ids.add(registro.id);
        }
        // Reconfere a conta e a existência do evento antes da gravação.
        lerEventoDaConta(eventoId, usuarioIdEsperado);
        salvarDados(chave, [...outros, ...atualizados]);
        return true;
    } catch {
        return false;
    }
}

function alterarEventoDaConta(eventoId, usuarioIdEsperado, atualizar) {
    if (typeof atualizar !== "function") return false;
    try {
        const { usuario, eventos, evento } = lerEventoDaConta(eventoId, usuarioIdEsperado);
        const atualizado = atualizar(JSON.parse(JSON.stringify(evento)));
        if (!objetoDeConfiguracaoValido(atualizado) ||
            atualizado.id !== eventoId || atualizado.usuarioId !== usuario.id) {
            return false;
        }
        lerEventoDaConta(eventoId, usuarioIdEsperado);
        salvarDados(STORAGE_KEYS.EVENTOS, eventos.map((item) => item?.id === eventoId ? atualizado : item));
        return true;
    } catch {
        return false;
    }
}

function excluirEventoDaConta(eventoId, usuarioIdEsperado = null) {
    try {
        const { eventos } = lerEventoDaConta(eventoId, usuarioIdEsperado);
        const tarefas = lerListaDoArmazenamento(STORAGE_KEYS.TAREFAS);
        const despesas = lerListaDoArmazenamento(STORAGE_KEYS.DESPESAS);
        const lembretes = lerListaDoArmazenamento(STORAGE_KEYS.LEMBRETES);
        return salvarAlteracoesDaConta([
            [STORAGE_KEYS.EVENTOS, eventos.filter((evento) => evento?.id !== eventoId)],
            [STORAGE_KEYS.TAREFAS, tarefas.filter((tarefa) => tarefa?.eventoId !== eventoId)],
            [STORAGE_KEYS.DESPESAS, despesas.filter((despesa) => despesa?.eventoId !== eventoId)],
            [STORAGE_KEYS.LEMBRETES, lembretes.filter((lembrete) => lembrete?.eventoId !== eventoId)]
        ]);
    } catch {
        return false;
    }
}

function lerRepositorioConfiguracoes() {
    const salvas = buscarDados(STORAGE_KEYS.CONFIGURACOES, null);
    if (salvas === null) return { versao: 2, usuarios: {} };
    if (!objetoDeConfiguracaoValido(salvas)) {
        throw new Error("As configurações salvas não estão no formato esperado.");
    }
    if (salvas.versao === 2 && objetoDeConfiguracaoValido(salvas.usuarios)) {
        return salvas;
    }
    if (salvas.versao !== undefined) {
        throw new Error("A versão das configurações não é compatível.");
    }
    // O formato antigo não informa o dono. Preservamos uma cópia sem aplicá-la
    // nem associar nome, foto ou plano à primeira pessoa que entrar no site.
    return { versao: 2, usuarios: {}, legado: salvas };
}

function normalizarPreferencias(salvas, usuario) {
    const dados = objetoDeConfiguracaoValido(salvas) ? salvas : {};
    const grupos = {};
    for (const grupo of ["notificacoes", "privacidade", "seguranca"]) {
        grupos[grupo] = {};
        for (const [chave, padrao] of Object.entries(CONFIG_PADRAO[grupo])) {
            const valor = dados[grupo]?.[chave];
            grupos[grupo][chave] = typeof valor === "boolean" ? valor : padrao;
        }
    }
    const plano = ["gratis", "pro", "equipe"].includes(usuario?.plano)
        ? usuario.plano : "gratis";
    const nome = typeof dados.nome === "string" ? dados.nome.trim().slice(0, 100) : "";
    return {
        nome: nome === "Usuário" ? "" : nome,
        foto: typeof dados.foto === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(dados.foto)
            ? dados.foto : null,
        tema: ["claro", "escuro", "automatico"].includes(dados.tema) ? dados.tema : "claro",
        cor: ["amarelo", "azul", "lilas", "verde", "rosa"].includes(dados.cor) ? dados.cor : "amarelo",
        ...grupos,
        // Cadastro é a fonte do plano e do período, como em auth.js e planos.js.
        plano,
        periodo: usuario?.periodo === "anual" ? "anual" : "mensal",
        renovacao: plano !== "gratis" && typeof dados.renovacao === "string" &&
            Number.isFinite(new Date(dados.renovacao).getTime()) ? dados.renovacao : null
    };
}

function obterConfiguracoes() {
    const usuario = obterUsuarioDaSessao();
    let salvas = {};
    if (usuario) {
        try {
            const repositorio = lerRepositorioConfiguracoes();
            if (Object.hasOwn(repositorio.usuarios, usuario.id)) {
                salvas = repositorio.usuarios[usuario.id];
            }
        } catch {
            // A tela pode abrir com padrões; uma gravação não sobrescreve dados corrompidos.
        }
    }
    return normalizarPreferencias(salvas, usuario);
}

// Retorna true/false: salvarDados lança erro quando o navegador bloqueia a gravação.
function salvarConfiguracoes(configuracoes, usuarioIdEsperado = null) {
    try {
        const usuario = obterUsuarioDaSessao(usuarioIdEsperado);
        if (!usuario || !objetoDeConfiguracaoValido(configuracoes)) return false;
        const repositorio = lerRepositorioConfiguracoes();
        const preferencias = normalizarPreferencias(configuracoes, usuario);
        // Plano e período pertencem ao cadastro, não a uma segunda cópia nas preferências.
        delete preferencias.plano;
        delete preferencias.periodo;
        repositorio.usuarios = { ...repositorio.usuarios, [usuario.id]: preferencias };
        salvarDados(STORAGE_KEYS.CONFIGURACOES, repositorio);
        return true;
    } catch {
        return false;
    }
}

// O localStorage não tem transações. Guardamos os valores originais para restaurar
// as chaves já alteradas caso uma gravação falhe no meio de uma operação da conta.
function salvarAlteracoesDaConta(alteracoes) {
    const anteriores = [];
    try {
        const preparadas = alteracoes.map(([chave, dados]) => ({
            chave,
            novoValor: dados === null ? null : JSON.stringify(dados),
            anterior: localStorage.getItem(chave)
        }));
        for (const { chave, novoValor, anterior } of preparadas) {
            if (novoValor === null) localStorage.removeItem(chave);
            else localStorage.setItem(chave, novoValor);
            anteriores.push([chave, anterior]);
        }
        return true;
    } catch {
        for (const [chave, anterior] of anteriores.reverse()) {
            try {
                if (anterior === null) localStorage.removeItem(chave);
                else localStorage.setItem(chave, anterior);
            } catch (erro) {
                console.error("Não foi possível restaurar uma alteração local da conta.", erro);
            }
        }
        return false;
    }
}

function alterarPlanoUsuario(plano, periodo = "mensal", usuarioIdEsperado = null) {
    if (!["gratis", "pro", "equipe"].includes(plano) || !["mensal", "anual"].includes(periodo)) {
        return false;
    }
    try {
        const usuario = obterUsuarioDaSessao(usuarioIdEsperado);
        if (!usuario) return false;
        const usuarios = lerListaDoArmazenamento(STORAGE_KEYS.USUARIOS);
        const repositorio = lerRepositorioConfiguracoes();
        const atuais = obterConfiguracoes();
        const proximoPeriodo = plano === "gratis" ? "mensal" : periodo;
        if (atuais.plano === plano && atuais.periodo === proximoPeriodo) return true;

        let renovacao = null;
        if (plano !== "gratis") {
            const data = new Date();
            const dia = data.getDate();
            data.setDate(1);
            data.setMonth(data.getMonth() + (proximoPeriodo === "anual" ? 12 : 1));
            const ultimoDia = new Date(data.getFullYear(), data.getMonth() + 1, 0).getDate();
            data.setDate(Math.min(dia, ultimoDia));
            renovacao = data.toISOString();
        }
        const preferencias = { ...atuais, renovacao };
        delete preferencias.plano;
        delete preferencias.periodo;
        repositorio.usuarios = { ...repositorio.usuarios, [usuario.id]: preferencias };
        return salvarAlteracoesDaConta([
            [STORAGE_KEYS.CONFIGURACOES, repositorio],
            [STORAGE_KEYS.USUARIOS, usuarios.map((item) => item?.id === usuario.id
                ? { ...item, plano, periodo: proximoPeriodo } : item)]
        ]);
    } catch {
        return false;
    }
}

function obterRegistrosDaConta(usuario) {
    const eventos = lerListaDoArmazenamento(STORAGE_KEYS.EVENTOS);
    const tarefas = lerListaDoArmazenamento(STORAGE_KEYS.TAREFAS);
    const despesas = lerListaDoArmazenamento(STORAGE_KEYS.DESPESAS);
    const lembretes = lerListaDoArmazenamento(STORAGE_KEYS.LEMBRETES);
    const eventosDoUsuario = eventos.filter((evento) => evento?.usuarioId === usuario.id);
    const ids = new Set(eventosDoUsuario.map((evento) => evento.id).filter(Boolean));
    if (eventos.some((evento) => evento?.usuarioId !== usuario.id && ids.has(evento?.id))) {
        throw new Error("Há eventos de contas diferentes com o mesmo identificador.");
    }
    return { eventos, tarefas, despesas, lembretes, eventosDoUsuario, ids };
}

function obterDadosExportacao(usuarioIdEsperado = null) {
    try {
        const usuario = obterUsuarioDaSessao(usuarioIdEsperado);
        if (!usuario) return null;
        const { eventosDoUsuario, tarefas, despesas, lembretes, ids } = obterRegistrosDaConta(usuario);
        // Não exportar silenciosamente configurações padrão por cima de dados inválidos.
        lerRepositorioConfiguracoes();
        const configuracoes = obterConfiguracoes();
        return {
            versao: 2,
            exportadoEm: new Date().toISOString(),
            usuario: {
                id: usuario.id, nome: usuario.nome, email: usuario.email,
                plano: configuracoes.plano, periodo: configuracoes.periodo
            },
            eventos: eventosDoUsuario,
            tarefas: tarefas.filter((tarefa) => ids.has(tarefa?.eventoId)),
            despesas: despesas.filter((despesa) => ids.has(despesa?.eventoId)),
            lembretes: lembretes.filter((lembrete) => ids.has(lembrete?.eventoId)),
            configuracoes
        };
    } catch {
        return null;
    }
}

function excluirContaUsuario(usuarioIdEsperado = null) {
    try {
        const usuario = obterUsuarioDaSessao(usuarioIdEsperado);
        if (!usuario) return false;
        const usuarios = lerListaDoArmazenamento(STORAGE_KEYS.USUARIOS);
        const { eventos, tarefas, despesas, lembretes, ids } = obterRegistrosDaConta(usuario);
        const repositorio = lerRepositorioConfiguracoes();
        delete repositorio.usuarios[usuario.id];
        return salvarAlteracoesDaConta([
            [STORAGE_KEYS.CONFIGURACOES, repositorio],
            [STORAGE_KEYS.EVENTOS, eventos.filter((evento) => evento?.usuarioId !== usuario.id)],
            [STORAGE_KEYS.TAREFAS, tarefas.filter((tarefa) => !ids.has(tarefa?.eventoId))],
            [STORAGE_KEYS.DESPESAS, despesas.filter((despesa) => !ids.has(despesa?.eventoId))],
            [STORAGE_KEYS.LEMBRETES, lembretes.filter((lembrete) => !ids.has(lembrete?.eventoId))],
            [STORAGE_KEYS.USUARIOS, usuarios.filter((item) => item?.id !== usuario.id)],
            [STORAGE_KEYS.SESSAO, null]
        ]);
    } catch {
        return false;
    }
}

function obterNomeUsuarioLogado() {
    return obterUsuarioDaSessao()?.nome || null;
}

// Nome mostrado no site: a preferência da conta ativa ou o nome do cadastro.
function obterNomeExibicao() {
    return obterConfiguracoes().nome || obterNomeUsuarioLogado() || "Usuário";
}
