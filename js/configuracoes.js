// Configurações da conta demonstrativa. Dependências: storage.js, main.js e planos.js.

(() => {
    const IR_PARA_INICIO = "../index.html";
    const usuarioInicial = obterUsuarioDaSessao();

    if (!usuarioInicial) {
        location.replace(IR_PARA_INICIO);
        return;
    }

    const usuarioId = usuarioInicial.id;
    const toast = document.querySelector("#toast");
    let toastTimer;

    function avisar(mensagem) {
        toast.textContent = mensagem;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => (toast.hidden = true), 4500);
    }

    function validarSessao() {
        if (obterUsuarioDaSessao(usuarioId)) return true;
        location.replace(IR_PARA_INICIO);
        return false;
    }

    function atualizarPreferencias(alterar) {
        if (!validarSessao()) return false;
        const prefs = obterConfiguracoes();
        alterar(prefs);
        if (salvarConfiguracoes(prefs, usuarioId)) return true;
        avisar("Não foi possível salvar. Verifique o espaço disponível e o armazenamento do navegador.");
        return false;
    }

    // ---------- Abas e navegação por teclado ----------
    const abas = [...document.querySelectorAll(".aba")];

    function abrirAba(aba, foco = false) {
        if (!abas.includes(aba)) return;
        abas.forEach((item) => {
            const ativa = item === aba;
            item.setAttribute("aria-selected", String(ativa));
            item.tabIndex = ativa ? 0 : -1;
            document.getElementById(item.getAttribute("aria-controls")).hidden = !ativa;
        });
        if (foco) aba.focus();
        history.replaceState(null, "", "#" + aba.id.replace("aba-", ""));
    }

    function abrirAbaDaUrl() {
        const id = "aba-" + location.hash.slice(1);
        abrirAba(abas.find((aba) => aba.id === id) || abas[0]);
    }

    abas.forEach((aba, indice) => {
        aba.addEventListener("click", () => abrirAba(aba));
        aba.addEventListener("keydown", (event) => {
            let destino;
            if (event.key === "ArrowRight") destino = (indice + 1) % abas.length;
            if (event.key === "ArrowLeft") destino = (indice - 1 + abas.length) % abas.length;
            if (event.key === "Home") destino = 0;
            if (event.key === "End") destino = abas.length - 1;
            if (destino !== undefined) {
                event.preventDefault();
                abrirAba(abas[destino], true);
            }
        });
    });
    abrirAbaDaUrl();
    window.addEventListener("hashchange", abrirAbaDaUrl);

    // ---------- Perfil: nome e foto ----------
    const campoNome = document.querySelector("#nome-exibicao");
    const fotoAvatar = document.querySelector("#foto-avatar");
    const fotoInput = document.querySelector("#foto-input");
    const fotoBotao = document.querySelector("#foto-botao");
    const fotoRemover = document.querySelector("#foto-remover");
    let versaoFoto = 0;

    function desenharAvatar() {
        const foto = obterConfiguracoes().foto;
        const inicial = Array.from(obterNomeExibicao().trim())[0]?.toUpperCase() || "U";
        fotoAvatar.replaceChildren();
        if (foto) {
            const img = document.createElement("img");
            img.src = foto;
            img.alt = "";
            img.addEventListener("error", () => {
                if (img.parentNode === fotoAvatar) fotoAvatar.textContent = inicial;
            });
            fotoAvatar.appendChild(img);
        } else {
            fotoAvatar.textContent = inicial;
        }
        fotoRemover.hidden = !foto;
    }

    campoNome.placeholder = obterNomeUsuarioLogado() || "Usuário";
    campoNome.value = obterNomeExibicao();
    campoNome.addEventListener("input", () => {
        if (atualizarPreferencias((prefs) => { prefs.nome = campoNome.value.trim(); })) {
            aplicarPreferencias();
            desenharAvatar();
        } else {
            campoNome.value = obterConfiguracoes().nome;
        }
    });

    fotoBotao.addEventListener("click", () => fotoInput.click());
    fotoInput.addEventListener("change", () => {
        const arquivo = fotoInput.files[0];
        fotoInput.value = "";
        if (!arquivo || !validarSessao()) return;
        if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(arquivo.type)) {
            avisar("Escolha uma imagem JPG, PNG, WebP ou GIF.");
            return;
        }
        if (arquivo.size > 5 * 1024 * 1024) {
            avisar("Escolha uma imagem de até 5 MB.");
            return;
        }

        const versao = ++versaoFoto;
        fotoBotao.disabled = true;

        function finalizarFoto(mensagem) {
            if (versao !== versaoFoto) return;
            fotoBotao.disabled = false;
            if (mensagem) avisar(mensagem);
        }

        const leitor = new FileReader();
        leitor.onerror = () => finalizarFoto("Não foi possível ler a imagem. Escolha outro arquivo.");
        leitor.onabort = () => finalizarFoto();
        leitor.onload = () => {
            if (versao !== versaoFoto || !validarSessao()) return;
            const img = new Image();
            img.onerror = () => finalizarFoto("A imagem não pôde ser aberta. Escolha outro arquivo.");
            img.onload = () => {
                if (versao !== versaoFoto || !validarSessao()) return;
                try {
                    // Recorta e reduz a foto para não ocupar o armazenamento dos eventos.
                    const lado = 160;
                    const canvas = document.createElement("canvas");
                    canvas.width = canvas.height = lado;
                    const corte = Math.min(img.naturalWidth, img.naturalHeight);
                    const contexto = canvas.getContext("2d");
                    if (!contexto || !corte) throw new Error("Imagem inválida.");
                    contexto.drawImage(img, (img.naturalWidth - corte) / 2,
                        (img.naturalHeight - corte) / 2, corte, corte, 0, 0, lado, lado);
                    const foto = canvas.toDataURL("image/jpeg", 0.85);
                    if (atualizarPreferencias((prefs) => { prefs.foto = foto; })) {
                        desenharAvatar();
                        aplicarPreferencias();
                        finalizarFoto("Foto atualizada.");
                    } else {
                        finalizarFoto();
                    }
                } catch {
                    finalizarFoto("Não foi possível preparar a foto. Tente outra imagem.");
                }
            };
            img.src = leitor.result;
        };
        leitor.readAsDataURL(arquivo);
    });

    fotoRemover.addEventListener("click", () => {
        versaoFoto++;
        fotoBotao.disabled = false;
        if (!atualizarPreferencias((prefs) => { prefs.foto = null; })) return;
        desenharAvatar();
        aplicarPreferencias();
        avisar("Foto removida.");
    });

    // ---------- Tema, cor e preferências demonstrativas ----------
    function atualizarCamposPreferencias() {
        const prefs = obterConfiguracoes();
        document.querySelectorAll('input[name="tema"], input[name="cor"]').forEach((input) => {
            input.checked = prefs[input.name] === input.value;
        });
        document.querySelectorAll("input[data-pref]").forEach((input) => {
            const [grupo, chave] = input.dataset.pref.split(".");
            input.checked = Boolean(prefs[grupo]?.[chave]);
        });
    }

    document.querySelectorAll('input[name="tema"], input[name="cor"]').forEach((input) => {
        input.addEventListener("change", () => {
            if (atualizarPreferencias((prefs) => { prefs[input.name] = input.value; })) {
                aplicarPreferencias();
            }
            atualizarCamposPreferencias();
        });
    });

    document.querySelectorAll("input[data-pref]").forEach((input) => {
        input.addEventListener("change", () => {
            const [grupo, chave] = input.dataset.pref.split(".");
            if (atualizarPreferencias((prefs) => { prefs[grupo][chave] = input.checked; })) {
                avisar("Preferência salva nesta conta.");
            }
            atualizarCamposPreferencias();
        });
    });

    // ---------- Planos (mesmo catálogo e cadastro da Home) ----------
    const planoResumo = document.querySelector("#plano-resumo");
    const planoRenovacao = document.querySelector("#plano-renovacao");
    const planosGrade = document.querySelector("#planos-grade");
    const campoPeriodo = document.querySelector("#config-periodo");
    campoPeriodo.value = obterConfiguracoes().periodo;

    function itensRecursos(plano) {
        return plano.recursos.map((recurso) => '<li><i data-lucide="check"></i>' + recurso + "</li>").join("");
    }

    function textoPeriodo(id, periodo) {
        return id === "gratis" ? "para sempre" : periodo === "anual" ? "/ano" : "/mês";
    }

    function renderizarPlanos() {
        const prefs = obterConfiguracoes();
        const atual = prefs.plano;
        const plano = PLANOS_PLANBEE[atual];
        planoResumo.innerHTML =
            '<p class="plano-nome">Plano ' + plano.nome + ' <span class="selo">Ativo</span></p>' +
            '<p class="plano-preco">' + formatarPrecoPlano(atual, prefs.periodo) +
            " <small>" + textoPeriodo(atual, prefs.periodo) + "</small></p>" +
            '<ul class="plano-lista">' + itensRecursos(plano) + "</ul>" +
            '<button class="btn-contorno" type="button" data-acao="ir-planos">' +
            'Gerenciar plano <i data-lucide="arrow-right"></i></button>';

        const data = prefs.renovacao ? new Date(prefs.renovacao) : null;
        planoRenovacao.textContent = atual === "gratis"
            ? "Você está no plano Grátis."
            : data && !Number.isNaN(data.getTime())
                ? "Renovação demonstrativa: " + data.toLocaleDateString("pt-BR") + ". Sem cobrança real."
                : "Plano demonstrativo, sem cobrança automática.";

        planosGrade.innerHTML = Object.entries(PLANOS_PLANBEE).map(([id, dados]) => {
            const ativo = id === atual;
            const mesmoPeriodo = id === "gratis" || campoPeriodo.value === prefs.periodo;
            let botao;
            if (ativo && mesmoPeriodo && id === "gratis") {
                botao = '<button class="btn-contorno" type="button" disabled>Plano atual</button>';
            } else if (ativo && mesmoPeriodo) {
                botao = '<button class="btn-contorno perigo" type="button" data-acao="cancelar">Cancelar assinatura</button>';
            } else {
                botao = '<button class="btn-contorno" type="button" data-escolher="' + id + '">' +
                    (ativo ? "Alterar para " + (campoPeriodo.value === "anual" ? "anual" : "mensal") : "Escolher plano") + "</button>";
            }
            return '<div class="plano-item' + (ativo ? " ativo" : "") + '">' +
                "<h3>" + dados.nome + (ativo ? ' <span class="selo">Ativo</span>' : "") + "</h3>" +
                '<p class="plano-preco">' + formatarPrecoPlano(id, campoPeriodo.value) +
                " <small>" + textoPeriodo(id, campoPeriodo.value) + "</small></p>" +
                '<ul class="plano-lista">' + itensRecursos(dados) + "</ul>" + botao + "</div>";
        }).join("");
        if (typeof lucide !== "undefined") lucide.createIcons();
    }

    function definirPlano(id, mensagem) {
        if (!Object.hasOwn(PLANOS_PLANBEE, id) || !validarSessao()) return;
        if (!alterarPlanoUsuario(id, campoPeriodo.value, usuarioId)) {
            avisar("Não foi possível salvar o plano. Sua seleção anterior foi mantida.");
            return;
        }
        campoPeriodo.value = obterConfiguracoes().periodo;
        renderizarPlanos();
        avisar(mensagem || "Plano " + PLANOS_PLANBEE[id].nome + " selecionado na demonstração.");
        planosGrade.querySelector(".plano-item.ativo button:not(:disabled)")?.focus();
    }

    campoPeriodo.addEventListener("change", renderizarPlanos);

    // ---------- Formulário demonstrativo de senha ----------
    const formSenha = document.querySelector("#form-senha");
    const erroSenha = document.querySelector("#senha-erro");
    formSenha.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!validarSessao()) return;
        const atual = formSenha.querySelector("#senha-atual");
        const nova = formSenha.querySelector("#senha-nova");
        const confirma = formSenha.querySelector("#senha-confirma");
        [atual, nova, confirma].forEach((input) => input.removeAttribute("aria-invalid"));
        let campo;
        let erro = "";
        if (!atual.value) {
            campo = atual;
            erro = "Digite uma senha fictícia no campo de senha atual.";
        } else if (nova.value.length < 6) {
            campo = nova;
            erro = "A nova senha precisa ter pelo menos 6 caracteres.";
        } else if (nova.value !== confirma.value) {
            campo = confirma;
            erro = "As senhas não são iguais. Digite a mesma senha nos dois campos.";
        }
        erroSenha.textContent = erro;
        erroSenha.hidden = !erro;
        if (campo) {
            campo.setAttribute("aria-invalid", "true");
            campo.focus();
            return;
        }
        formSenha.reset();
        avisar("Simulação concluída. Nenhuma senha foi alterada ou armazenada.");
    });

    // ---------- Confirmações, exportação, exclusão e saída ----------
    const dialogo = document.querySelector("#dialogo");
    const dialogoTitulo = document.querySelector("#dialogo-titulo");
    const dialogoTexto = document.querySelector("#dialogo-texto");
    const dialogoConfirmar = document.querySelector("#dialogo-confirmar");

    function confirmar({ titulo, texto, botao, perigo = false, aoConfirmar }) {
        if (!validarSessao() || dialogo.open) return;
        const origem = document.activeElement;
        dialogoTitulo.textContent = titulo;
        dialogoTexto.textContent = texto;
        dialogoConfirmar.textContent = botao;
        dialogoConfirmar.classList.toggle("perigo", perigo);
        dialogo.returnValue = "";
        dialogo.oncancel = () => { dialogo.returnValue = ""; };
        dialogo.onclose = () => {
            if (dialogo.returnValue === "confirmar" && validarSessao()) {
                aoConfirmar();
            }
            if (origem?.isConnected && !origem.disabled) origem.focus();
        };
        dialogo.showModal();
    }

    function exportarDados() {
        if (!validarSessao()) return;
        const dados = obterDadosExportacao(usuarioId);
        if (!dados) {
            avisar("Não foi possível ler seus dados para exportação.");
            return;
        }
        let url;
        try {
            const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
            url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "planbee-meus-dados.json";
            document.body.appendChild(link);
            link.click();
            link.remove();
            avisar("Arquivo preparado para download.");
        } catch {
            avisar("Não foi possível preparar o arquivo de exportação.");
        } finally {
            if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
    }

    const acoes = {
        exportar: exportarDados,
        "ir-planos": () => abrirAba(document.querySelector("#aba-planos"), true),
        cancelar: () => confirmar({
            titulo: "Cancelar assinatura demonstrativa?",
            texto: "Você voltará ao plano Grátis. Seus eventos, tarefas, despesas e lembretes serão mantidos.",
            botao: "Cancelar assinatura",
            perigo: true,
            aoConfirmar: () => definirPlano("gratis", "Você voltou ao plano Grátis na demonstração.")
        }),
        excluir: () => confirmar({
            titulo: "Excluir sua conta?",
            texto: "Sua conta, suas preferências e seus eventos, tarefas, despesas e lembretes serão excluídos deste navegador. Essa ação não pode ser desfeita.",
            botao: "Excluir conta",
            perigo: true,
            aoConfirmar: () => {
                if (!excluirContaUsuario(usuarioId)) {
                    avisar("Não foi possível concluir a exclusão. Seus dados foram preservados sempre que possível; tente novamente.");
                    return;
                }
                location.replace(IR_PARA_INICIO);
            }
        }),
        sair: () => confirmar({
            titulo: "Sair do PlanBee?",
            texto: "Você poderá acessar sua conta novamente a qualquer momento.",
            botao: "Sair da conta",
            aoConfirmar: () => {
                try {
                    removerDados(STORAGE_KEYS.SESSAO);
                    location.replace(IR_PARA_INICIO);
                } catch {
                    avisar("Não foi possível encerrar a sessão. Tente novamente.");
                }
            }
        })
    };

    document.querySelector("#btn-logout")?.addEventListener("click", acoes.sair);
    document.addEventListener("click", (event) => {
        const escolha = event.target.closest("[data-escolher]");
        if (escolha) {
            definirPlano(escolha.dataset.escolher);
            return;
        }
        const botao = event.target.closest("[data-acao]");
        if (botao && Object.hasOwn(acoes, botao.dataset.acao)) acoes[botao.dataset.acao]();
    });

    window.addEventListener("storage", (event) => {
        if (![null, STORAGE_KEYS.CONFIGURACOES, STORAGE_KEYS.USUARIOS, STORAGE_KEYS.SESSAO].includes(event.key)) return;
        if (!validarSessao()) return;
        versaoFoto++;
        fotoBotao.disabled = false;
        campoNome.value = obterNomeExibicao();
        campoPeriodo.value = obterConfiguracoes().periodo;
        atualizarCamposPreferencias();
        desenharAvatar();
        renderizarPlanos();
    });

    atualizarCamposPreferencias();
    desenharAvatar();
    renderizarPlanos();
    aplicarPreferencias();
})();
