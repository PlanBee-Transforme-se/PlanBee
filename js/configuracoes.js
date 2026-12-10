// Preferências locais da interface. Dependências: storage.js e main.js.

(() => {

// ---------- Utilidades ----------
const toast = document.querySelector("#toast");
let toastTimer;

function avisar(mensagem) {
    toast.textContent = mensagem;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 2800);
}

function atualizarPreferencias(alterar) {
    const prefs = obterConfiguracoes();
    alterar(prefs);
    return salvarConfiguracoes(prefs);
}

// ---------- Abas ----------
const abas = [...document.querySelectorAll(".aba")];

function abrirAba(aba, foco = false) {
    abas.forEach((a) => {
        const ativa = a === aba;
        a.setAttribute("aria-selected", ativa);
        a.tabIndex = ativa ? 0 : -1;
        document.getElementById(a.getAttribute("aria-controls")).hidden = !ativa;
    });
    if (foco) aba.focus();
    history.replaceState(null, "", "#" + aba.id.replace("aba-", ""));
}

abas.forEach((aba, i) => {
    aba.addEventListener("click", () => abrirAba(aba));
    aba.addEventListener("keydown", (e) => {
        const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (passo) {
            e.preventDefault();
            abrirAba(abas[(i + passo + abas.length) % abas.length], true);
        }
        if (e.key === "Home") abrirAba(abas[0], true);
        if (e.key === "End") abrirAba(abas[abas.length - 1], true);
    });
});

const abaInicial = document.querySelector(`#aba-${location.hash.slice(1)}`);
if (abaInicial) abrirAba(abaInicial);

// ---------- Perfil: nome e foto ----------
const campoNome = document.querySelector("#nome-exibicao");
const fotoAvatar = document.querySelector("#foto-avatar");
const fotoInput = document.querySelector("#foto-input");
const fotoRemover = document.querySelector("#foto-remover");

function desenharAvatar() {
    const foto = obterConfiguracoes().foto;
    const nome = obterNomeExibicao();
    fotoAvatar.innerHTML = "";
    if (foto) {
        const img = document.createElement("img");
        img.src = foto;
        img.alt = "";
        fotoAvatar.appendChild(img);
    } else {
        fotoAvatar.textContent = (nome.trim()[0] || "U").toUpperCase();
    }
    fotoRemover.hidden = !foto;
}

campoNome.value = obterNomeExibicao();
campoNome.placeholder = obterNomeUsuarioLogado() || "Usuário";
campoNome.addEventListener("input", () => {
    const nome = campoNome.value.trim(); // vazio = volta a usar o nome do cadastro
    atualizarPreferencias((p) => (p.nome = nome));
    aplicarPreferencias();
    desenharAvatar();
});

document.querySelector("#foto-botao").addEventListener("click", () => fotoInput.click());

fotoInput.addEventListener("change", () => {
    const arquivo = fotoInput.files[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return avisar("Escolha um arquivo de imagem.");

    const leitor = new FileReader();
    leitor.onload = () => {
        const img = new Image();
        img.onload = () => {
            // Reduz para 160 px para caber no localStorage.
            const lado = 160;
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = lado;
            const corte = Math.min(img.width, img.height);
            canvas
                .getContext("2d")
                .drawImage(img, (img.width - corte) / 2, (img.height - corte) / 2, corte, corte, 0, 0, lado, lado);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
            if (atualizarPreferencias((p) => (p.foto = dataUrl))) {
                desenharAvatar();
                aplicarPreferencias();
                avisar("Foto atualizada.");
            } else {
                avisar("Não foi possível salvar a foto. Tente uma imagem menor.");
            }
        };
        img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
    fotoInput.value = "";
});

fotoRemover.addEventListener("click", () => {
    atualizarPreferencias((p) => (p.foto = null));
    desenharAvatar();
    location.reload(); // restaura o ícone padrão do cabeçalho
});

desenharAvatar();

// ---------- Tema e cor ----------
function marcarRadio(nome, valor) {
    const radio = document.querySelector(`input[name="${nome}"][value="${valor}"]`);
    if (radio) radio.checked = true;
}

const prefsIniciais = obterConfiguracoes();
marcarRadio("tema", prefsIniciais.tema);
marcarRadio("cor", prefsIniciais.cor);

document.querySelectorAll('input[name="tema"]').forEach((r) =>
    r.addEventListener("change", () => {
        atualizarPreferencias((p) => (p.tema = r.value));
        aplicarPreferencias();
    })
);

document.querySelectorAll('input[name="cor"]').forEach((r) =>
    r.addEventListener("change", () => {
        atualizarPreferencias((p) => (p.cor = r.value));
        aplicarPreferencias();
    })
);

// ---------- Interruptores (data-pref="grupo.chave") ----------
document.querySelectorAll("input[data-pref]").forEach((input) => {
    const [grupo, chave] = input.dataset.pref.split(".");
    input.checked = Boolean(obterConfiguracoes()[grupo][chave]);
    input.addEventListener("change", () => {
        atualizarPreferencias((p) => (p[grupo][chave] = input.checked));
        avisar("Preferência salva.");
    });
});

// ---------- Planos (demonstrativo, sem cobrança real) ----------
// Mantenha nomes, preços e recursos iguais aos do planos.js / modal de Planos da Home.
const PLANOS = {
    gratuito: {
        nome: "Gratuito",
        preco: "R$ 0",
        recursos: ["Até 3 eventos", "Tarefas e orçamento básicos"],
    },
    pro: {
        nome: "Pro",
        preco: "R$ 29,90",
        recursos: ["Eventos ilimitados", "Relatórios avançados", "Suporte prioritário"],
    },
    equipe: {
        nome: "Equipe",
        preco: "R$ 79,90",
        recursos: ["Tudo do plano Pro", "Até 10 membros na equipe", "Tarefas compartilhadas por responsável"],
    },
};
const ORDEM_PLANOS = ["gratuito", "pro", "equipe"];

const planoResumo = document.querySelector("#plano-resumo");
const planoRenovacao = document.querySelector("#plano-renovacao");
const planosGrade = document.querySelector("#planos-grade");

function proximaRenovacao() {
    const data = new Date();
    data.setMonth(data.getMonth() + 1);
    return data.toISOString();
}

function planoAtual() {
    const config = obterConfiguracoes();
    const id = PLANOS[config.plano] ? config.plano : "gratuito";
    if (id !== "gratuito" && (!config.renovacao || new Date(config.renovacao) < new Date())) {
        config.renovacao = proximaRenovacao();
        salvarConfiguracoes(config);
    }
    return { id, renovacao: config.renovacao };
}

const itensRecursos = (plano) =>
    plano.recursos.map((r) => `<li><i data-lucide="check"></i>${r}</li>`).join("");

function renderizarPlanos() {
    const { id: atual, renovacao } = planoAtual();
    const plano = PLANOS[atual];

    // Resumo da aba Personalização
    planoResumo.innerHTML = `
        <p class="plano-nome">Plano ${plano.nome} <span class="selo">Ativo</span></p>
        <p class="plano-preco">${plano.preco} <small>/mês</small></p>
        <ul class="plano-lista">${itensRecursos(plano)}</ul>
        <button class="btn-contorno" type="button" data-acao="ir-planos">
            Gerenciar plano <i data-lucide="arrow-right"></i>
        </button>`;

    planoRenovacao.textContent =
        atual === "gratuito"
            ? "Você está no plano gratuito. Faça upgrade quando quiser."
            : "Sua assinatura renova em " +
              new Date(renovacao).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) +
              ".";

    // Cards da aba Planos
    planosGrade.innerHTML = ORDEM_PLANOS.map((chave) => {
        const p = PLANOS[chave];
        const ativo = chave === atual;
        let botao = `<button class="btn-contorno" type="button" data-escolher="${chave}">Escolher plano</button>`;
        if (ativo && chave === "gratuito") {
            botao = `<button class="btn-contorno perigo" type="button" data-acao="excluir"><i data-lucide="trash-2"></i>Excluir conta</button>`;
        } else if (ativo) {
            botao = `<button class="btn-contorno perigo" type="button" data-acao="cancelar">Cancelar assinatura</button>`;
        }
        return `
            <div class="plano-item${ativo ? " ativo" : ""}">
                <h3>${p.nome}${ativo ? ' <span class="selo">Ativo</span>' : ""}</h3>
                <p class="plano-preco">${p.preco} <small>/mês</small></p>
                <ul class="plano-lista">${itensRecursos(p)}</ul>
                ${botao}
            </div>`;
    }).join("");

    if (typeof lucide !== "undefined") lucide.createIcons();
}

function definirPlano(id, mensagem) {
    atualizarPreferencias((p) => {
        p.plano = id;
        p.renovacao = id === "gratuito" ? null : proximaRenovacao();
    });
    renderizarPlanos();
    avisar(mensagem || `Plano ${PLANOS[id].nome} ativado (demonstração).`);
    // O botão clicado foi recriado: devolve o foco ao botão do plano ativo.
    planosGrade.querySelector(".plano-item.ativo button")?.focus();
}

renderizarPlanos();

// ---------- Segurança (demonstrativo) ----------
const formSenha = document.querySelector("#form-senha");
const erroSenha = document.querySelector("#senha-erro");

formSenha.addEventListener("submit", (e) => {
    e.preventDefault();
    const atual = formSenha.querySelector("#senha-atual").value;
    const nova = formSenha.querySelector("#senha-nova").value;
    const confirma = formSenha.querySelector("#senha-confirma").value;

    let erro = "";
    if (!atual) erro = "Digite sua senha atual.";
    else if (nova.length < 8) erro = "A nova senha precisa ter pelo menos 8 caracteres.";
    else if (nova !== confirma) erro = "As senhas não são iguais. Digite a mesma senha nos dois campos.";

    erroSenha.textContent = erro;
    erroSenha.hidden = !erro;
    if (!erro) {
        formSenha.reset();
        avisar("Senha alterada (demonstração).");
    }
});

// ---------- Diálogo de confirmação ----------
const dialogo = document.querySelector("#dialogo");
const dialogoTitulo = document.querySelector("#dialogo-titulo");
const dialogoTexto = document.querySelector("#dialogo-texto");
const dialogoConfirmar = document.querySelector("#dialogo-confirmar");

function confirmar({ titulo, texto, botao, perigo = false, aoConfirmar }) {
    dialogoTitulo.textContent = titulo;
    dialogoTexto.textContent = texto;
    dialogoConfirmar.textContent = botao;
    dialogoConfirmar.classList.toggle("perigo", perigo);
    dialogo.returnValue = "";
    dialogo.onclose = () => {
        if (dialogo.returnValue === "confirmar") aoConfirmar();
    };
    dialogo.showModal();
}

// ---------- Ações: exportar, excluir e sair ----------
const IR_PARA_INICIO = "../index.html";

function exportarDados() {
    // Usuários e sessão ficam de fora: podem conter dados de login.
    const dados = {};
    ["EVENTOS", "TAREFAS", "DESPESAS", "CONFIGURACOES"].forEach((nome) => {
        dados[nome.toLowerCase()] = buscarDados(STORAGE_KEYS[nome]);
    });
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "planbee-meus-dados.json";
    link.click();
    URL.revokeObjectURL(link.href);
    avisar("Dados exportados.");
}

const acoes = {
    exportar: exportarDados,
    "ir-planos": () => abrirAba(document.querySelector("#aba-planos"), true),
    cancelar: () =>
        confirmar({
            titulo: "Cancelar assinatura?",
            texto: `Você voltará ao plano Gratuito e perderá os recursos do plano ${PLANOS[planoAtual().id].nome}.`,
            botao: "Cancelar assinatura",
            perigo: true,
            aoConfirmar: () => definirPlano("gratuito", "Assinatura cancelada. Você voltou ao plano Gratuito."),
        }),
    excluir: () =>
        confirmar({
            titulo: "Excluir sua conta?",
            texto: "Todos os dados salvos neste navegador serão apagados. Essa ação não pode ser desfeita.",
            botao: "Excluir conta",
            perigo: true,
            aoConfirmar: () => {
                Object.values(STORAGE_KEYS).forEach(removerDados);
                location.href = IR_PARA_INICIO;
            },
        }),
    sair: () =>
        confirmar({
            titulo: "Sair do PlanBee?",
            texto: "Você poderá acessar sua conta novamente a qualquer momento.",
            botao: "Sair da conta",
            aoConfirmar: () => {
                removerDados(STORAGE_KEYS.SESSAO);
                location.href = IR_PARA_INICIO;
            },
        }),
};

// Delegação: também funciona para os botões recriados em renderizarPlanos().
document.addEventListener("click", (e) => {
    const escolha = e.target.closest("[data-escolher]");
    if (escolha) return definirPlano(escolha.dataset.escolher);

    const botao = e.target.closest("[data-acao]");
    if (botao && acoes[botao.dataset.acao]) acoes[botao.dataset.acao]();
});
})();