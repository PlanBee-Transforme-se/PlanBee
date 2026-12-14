// Planejamento dos eventos da conta atual. Dependências: storage.js e main.js.

(() => {
    const CHAVE_EVENTO = "planbee_evento_selecionado";
    const PRIO = { alta: "Alta", media: "Média", baixa: "Baixa" };
    const COLUNAS = [
        ["pendente", "A fazer", "square"],
        ["em-andamento", "Em andamento", "clock"],
        ["concluido", "Concluído", "square-check"],
    ];

    const usuarioLogado = obterUsuarioDaSessao();
    if (!usuarioLogado) {
        window.location.href = "../index.html";
        return;
    }

    // ---------- Utilidades ----------
    const $ = (s) => document.querySelector(s);
    const esc = (t) =>
        String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const paraData = (s) => {
        return new Date(s + "T00:00:00");
    };
    const dataValida = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
        Number.isFinite(paraData(s).getTime()) && iso(paraData(s)) === s;
    const hoje = () => iso(new Date());
    const mesCurto = (d) => d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const fmt = (s, ano = false) => {
        if (!dataValida(s)) return "Data não definida";
        const d = paraData(s);
        return `${String(d.getDate()).padStart(2, "0")} ${mesCurto(d)}${ano ? " " + d.getFullYear() : ""}`;
    };
    const icones = () => typeof lucide !== "undefined" && lucide.createIcons();

    let tempoAviso;
    function aviso(texto) {
        const el = $("#toast");
        el.textContent = texto;
        el.hidden = false;
        clearTimeout(tempoAviso);
        tempoAviso = setTimeout(() => (el.hidden = true), 2600);
    }

    // ---------- Estado e dados ----------
    const estado = { eventos: [], tarefas: [], lembretes: [], eventoId: null, dadosProntos: false,
        vista: "kanban", filtro: "todas", mes: new Date(), dia: hoje() };
    estado.mes.setDate(1);

    // Mantém a leitura dos eventos antigos sem regravar seus dados.
    const normalizar = (e) => ({
        id: e.id,
        nome: e.nome || e.titulo || "Evento sem nome",
        data: e.data || e.dataEvento || "",
        local: e.local || "",
        convidados: e.convidados ?? "",
    });

    const evento = () => estado.eventos.find((e) => e.id === estado.eventoId);
    const tarefas = () => estado.tarefas.filter((t) => t.eventoId === estado.eventoId);
    const lembretes = () => estado.lembretes.filter((l) => l.eventoId === estado.eventoId);

    function conferirSessao() {
        if (obterUsuarioDaSessao(usuarioLogado.id)) return true;
        fecharDialogos();
        window.location.href = "../index.html";
        return false;
    }

    function exibirErro(texto, campo) {
        if (campo) {
            campo.textContent = texto;
            campo.hidden = false;
        } else aviso(texto);
    }

    function alterarColecao(chave, alterar, eventoId = estado.eventoId, erro = null) {
        if (!conferirSessao()) return false;
        if (!estado.dadosProntos || eventoId !== estado.eventoId || !obterEventoDaConta(eventoId, usuarioLogado.id)) {
            iniciar();
            exibirErro("O evento não está mais disponível. Selecione um evento válido.", erro);
            return false;
        }
        const salvo = alterarRegistrosDoEvento(chave, eventoId, usuarioLogado.id, alterar);
        if (!salvo) {
            renderTudo();
            exibirErro("Não foi possível salvar. Os dados podem ter mudado ou o armazenamento está indisponível. Tente novamente.", erro);
            return false;
        }
        iniciar();
        return true;
    }

    function alterarTarefas(alterar, eventoId = estado.eventoId, erro = null) {
        return alterarColecao(STORAGE_KEYS.TAREFAS, (lista) => alterar(lista.map((t) => ({
            ...t, status: normalizarStatusTarefa(t.status)
        }))), eventoId, erro);
    }

    function exigirRegistro(lista, id) {
        if (!lista.some((item) => item.id === id)) throw new Error("Este registro não existe mais.");
    }

    function mudarStatus(id, status) {
        if (!COLUNAS.some(([valor]) => valor === status)) return;
        alterarTarefas((lista) => {
            exigirRegistro(lista, id);
            return lista.map((t) => t.id === id ? { ...t, status } : t);
        });
    }

    const FILTROS = {
        todas: () => true,
        alta: (t) => t.prioridade === "alta",
        media: (t) => t.prioridade === "media",
        baixa: (t) => t.prioridade === "baixa",
        atrasadas: (t) => t.status !== "concluido" && dataValida(t.prazo) && t.prazo < hoje(),
        semana: (t) => {
            const limite = new Date();
            limite.setDate(limite.getDate() + 7);
            return t.status !== "concluido" && dataValida(t.prazo) && t.prazo >= hoje() && t.prazo <= iso(limite);
        },
    };

    // ---------- Render: evento, equipe e marco ----------
    function renderEvento() {
        const ev = evento();
        $("#sel-evento").innerHTML = estado.eventos
            .map((e) => `<option value="${esc(e.id)}"${e.id === ev.id ? " selected" : ""}>${esc(e.nome)}</option>`)
            .join("");
        const chips = [];
        if (dataValida(ev.data)) chips.push(["calendar", fmt(ev.data, true)]);
        if (ev.local) chips.push(["map-pin", esc(ev.local)]);
        if (ev.convidados !== "") chips.push(["users", `${esc(ev.convidados)} convidados`]);
        $("#chips").innerHTML = chips.map(([i, t]) => `<li><i data-lucide="${i}"></i>${t}</li>`).join("");
    }

    function renderEquipe() {
        const ts = tarefas();
        const nomes = [...new Set(ts.map((t) => String(t.responsavel || "").trim()).filter(Boolean))];
        const avatares = nomes
            .slice(0, 3)
            .map((n) => `<span class="av" title="${esc(n)}"><span aria-hidden="true">${esc(n[0].toUpperCase())}</span><span class="sr">${esc(n)}</span></span>`)
            .join("");
        const extra = nomes.length > 3 ? `<span class="av-mais">+${nomes.length - 3}</span>` : "";
        $("#equipe").innerHTML = nomes.length ? avatares + extra : "Ninguém atribuído ainda.";

        const pendentes = ts.filter((t) => t.status !== "concluido" && dataValida(t.prazo)).sort((a, b) => a.prazo.localeCompare(b.prazo));
        const proximo = pendentes.find((t) => t.prazo >= hoje()) || pendentes[0];
        $("#marco").innerHTML = proximo
            ? `${esc(proximo.titulo)} <span class="chip-data">${fmt(proximo.prazo)}</span>`
            : "Nenhuma tarefa pendente com prazo.";
    }

    // ---------- Render: calendário e lembretes ----------
    function renderCalendario() {
        const m = estado.mes;
        const nomeMes = m.toLocaleDateString("pt-BR", { month: "long" });
        $("#cal-titulo").textContent = `${nomeMes[0].toUpperCase()}${nomeMes.slice(1)} ${m.getFullYear()}`;

        const marcados = new Set([...tarefas().map((t) => t.prazo), ...lembretes().map((l) => l.data)]);
        const inicio = new Date(m.getFullYear(), m.getMonth(), 1);
        inicio.setDate(1 - inicio.getDay());

        let html = [..."DSTQQSS"].map((d) => `<span class="cal-dia-sem" aria-hidden="true">${d}</span>`).join("");
        for (let i = 0; i < 42; i++) {
            const d = new Date(inicio);
            d.setDate(inicio.getDate() + i);
            const s = iso(d);
            const cls = [d.getMonth() !== m.getMonth() && "fora", s === hoje() && "hoje", s === estado.dia && "sel", marcados.has(s) && "tem"]
                .filter(Boolean)
                .join(" ");
            const rotulo = d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
            html += `<button type="button" class="cal-dia ${cls}" data-dia="${s}" aria-pressed="${s === estado.dia}" aria-label="${rotulo}">${d.getDate()}</button>`;
        }
        $("#cal-grade").innerHTML = html;
    }

    function renderLembretes() {
        const d = paraData(estado.dia);
        $("#lemb-dia").textContent = `Dia ${d.getDate()} ${mesCurto(d)}:`;
        const doDia = [
            ...tarefas().filter((t) => t.prazo === estado.dia).map((t) => `<li><span>• ${esc(t.titulo)}</span></li>`),
            ...lembretes().filter((l) => l.data === estado.dia).map(
                (l) => `<li><span>• ${esc(l.texto)}</span><button type="button" data-remover="${esc(l.id)}" aria-label="Remover lembrete ${esc(l.texto)}">✕</button></li>`
            ),
        ];
        $("#lemb-lista").innerHTML = doDia.join("") || '<li class="vazio-lista">Nada marcado para este dia.</li>';
    }

    // ---------- Render: tarefas ----------
    function cartao(t) {
        const atrasada = t.status !== "concluido" && dataValida(t.prazo) && t.prazo < hoje();
        return `<article class="tarefa" draggable="true" data-id="${esc(t.id)}">
            <input type="checkbox" class="tarefa-ok" aria-label="Concluir: ${esc(t.titulo)}"${t.status === "concluido" ? " checked" : ""}>
            <div>
                <button type="button" class="tarefa-titulo" data-editar>${esc(t.titulo)}</button>
                <p class="tarefa-meta">
                    <span><i data-lucide="user-round"></i>${esc(t.responsavel || "Sem responsável")}</span>
                    <span class="${atrasada ? "atrasada" : ""}"><i data-lucide="calendar"></i>${t.prazo ? fmt(t.prazo) : "Sem prazo"}${atrasada ? " (atrasada)" : ""}</span>
                </p>
            </div>
            <span class="prio prio-${esc(t.prioridade)}">● ${PRIO[t.prioridade] || "Média"}</span>
        </article>`;
    }

    function renderQuadro() {
        const lista = tarefas().filter(FILTROS[estado.filtro]);
        if (estado.vista === "kanban") {
            $("#quadro").innerHTML = `<div class="kanban">${COLUNAS.map(([id, nome, icone]) => {
                const ts = lista.filter((t) => t.status === id);
                return `<section class="coluna coluna-${id}" data-status="${id}" aria-label="${nome}">
                    <header><i data-lucide="${icone}"></i><h3>${nome}</h3><span class="contagem">${ts.length}</span></header>
                    <div class="coluna-corpo">${ts.map(cartao).join("") || '<p class="vazio-col">Nenhuma tarefa</p>'}</div>
                </section>`;
            }).join("")}</div>`;
        } else {
            const linhas = [...lista].sort((a, b) => (a.prazo || "9999").localeCompare(b.prazo || "9999"));
            $("#quadro").innerHTML = `<div class="lista-wrap"><table class="lista">
                <thead><tr><th><span class="sr">Concluída</span></th><th>Tarefa</th><th>Responsável</th><th>Prazo</th><th>Prioridade</th><th>Status</th></tr></thead>
                <tbody>${linhas.map((t) => `<tr data-id="${esc(t.id)}">
                    <td><input type="checkbox" class="tarefa-ok" aria-label="Concluir: ${esc(t.titulo)}"${t.status === "concluido" ? " checked" : ""}></td>
                    <td><button type="button" class="tarefa-titulo" data-editar>${esc(t.titulo)}</button></td>
                    <td>${esc(t.responsavel || "—")}</td>
                    <td>${t.prazo ? fmt(t.prazo) : "—"}</td>
                    <td><span class="prio prio-${esc(t.prioridade)}">● ${PRIO[t.prioridade] || "Média"}</span></td>
                    <td><select class="status-sel" aria-label="Status de ${esc(t.titulo)}">${COLUNAS.map(([id, nome]) => `<option value="${id}"${t.status === id ? " selected" : ""}>${nome}</option>`).join("")}</select></td>
                </tr>`).join("") || '<tr><td colspan="6">Nenhuma tarefa encontrada.</td></tr>'}</tbody></table></div>`;
        }
    }

    function renderTudo() {
        if (!estado.dadosProntos || !evento()) return;
        renderEvento();
        renderEquipe();
        renderCalendario();
        renderLembretes();
        renderQuadro();
        icones();
    }

    function fecharDialogos() {
        document.querySelectorAll(".dlg[open]").forEach((dialogo) => dialogo.close());
        document.body.classList.remove("planejamento-dialog-aberto");
    }

    // Uma leitura inválida bloqueia as ações; nunca vira uma coleção vazia a salvar.
    function iniciar() {
        if (!conferirSessao()) return false;
        try {
            const todosEventos = lerListaDoArmazenamento(STORAGE_KEYS.EVENTOS);
            const eventos = todosEventos.filter((e) => e?.usuarioId === usuarioLogado.id && typeof e.id === "string");
            const ids = new Set(eventos.map((e) => e.id));
            if (ids.size !== eventos.length || todosEventos.some((e) => e?.usuarioId !== usuarioLogado.id && ids.has(e?.id))) {
                throw new Error("Há eventos com identificadores repetidos.");
            }
            const todasTarefas = lerListaDoArmazenamento(STORAGE_KEYS.TAREFAS);
            const todosLembretes = lerListaDoArmazenamento(STORAGE_KEYS.LEMBRETES);
            let selecao = estado.eventoId;
            if (!selecao) {
                // Uma preferência de seleção inválida não altera os dados dos eventos.
                try { selecao = buscarDados(CHAVE_EVENTO, null); } catch {}
            }
            const anterior = estado.eventoId;
            estado.eventos = eventos.map(normalizar);
            estado.tarefas = todasTarefas.filter((t) => t && typeof t === "object" && ids.has(t.eventoId))
                .map((t) => ({ ...t, status: normalizarStatusTarefa(t.status) }));
            estado.lembretes = todosLembretes.filter((l) => l && typeof l === "object" && ids.has(l.eventoId));
            estado.eventoId = eventos.some((e) => e.id === selecao) ? selecao : eventos[0]?.id || null;
            estado.dadosProntos = true;

            const vazio = !estado.eventoId;
            $("#plan-erro").hidden = true;
            $("#vazio").hidden = !vazio;
            $("#plan-conteudo").hidden = vazio;
            $("#btn-tarefa").disabled = vazio;
            $("#btn-lembrete").disabled = vazio;
            if (anterior !== estado.eventoId || vazio) fecharDialogos();
            if (vazio) {
                $("#sel-evento").replaceChildren();
                $("#quadro").replaceChildren();
            } else renderTudo();
            icones();
            return true;
        } catch {
            estado.dadosProntos = false;
            $("#plan-erro").hidden = false;
            $("#vazio").hidden = true;
            $("#plan-conteudo").hidden = true;
            $("#btn-tarefa").disabled = true;
            $("#btn-lembrete").disabled = true;
            fecharDialogos();
            return false;
        }
    }

    // ---------- Eventos da interface ----------
    $("#btn-recarregar").addEventListener("click", iniciar);
    $("#sel-evento").addEventListener("change", (e) => {
        const escolhido = e.target.value;
        estado.eventoId = escolhido;
        fecharDialogos();
        if (!iniciar()) return;
        if (estado.eventoId !== escolhido) {
            aviso("O evento selecionado não está mais disponível.");
            return;
        }
        try { salvarDados(CHAVE_EVENTO, estado.eventoId); }
        catch { aviso("A seleção foi alterada, mas não pôde ser lembrada para o próximo acesso."); }
    });

    $("#filtro").addEventListener("change", (e) => {
        estado.filtro = Object.hasOwn(FILTROS, e.target.value) ? e.target.value : "todas";
        renderTudo();
    });

    document.querySelectorAll("[data-vista]").forEach((b) =>
        b.addEventListener("click", () => {
            if (!["kanban", "lista"].includes(b.dataset.vista)) return;
            estado.vista = b.dataset.vista;
            document.querySelectorAll("[data-vista]").forEach((o) => o.setAttribute("aria-pressed", o === b));
            renderTudo();
        })
    );

    // Calendário
    const irMes = (n) => {
        const proximo = new Date(estado.mes);
        proximo.setMonth(proximo.getMonth() + n);
        if (proximo.getFullYear() < 100 || proximo.getFullYear() > 9999) return;
        estado.mes = proximo;
        renderCalendario();
    };
    $("#cal-ant").addEventListener("click", () => irMes(-1));
    $("#cal-prox").addEventListener("click", () => irMes(1));
    $("#cal-grade").addEventListener("click", (e) => {
        const b = e.target.closest("[data-dia]");
        if (!b || !dataValida(b.dataset.dia)) return;
        estado.dia = b.dataset.dia;
        const d = paraData(estado.dia);
        estado.mes = new Date(d.getFullYear(), d.getMonth(), 1);
        renderCalendario();
        renderLembretes();
        Array.from(document.querySelectorAll("[data-dia]")).find((el) => el.dataset.dia === estado.dia)?.focus();
    });

    // Diálogos nativos: Escape, foco inicial e retorno ao acionador.
    const focosDialogos = new WeakMap();
    function abrirDialogo(dialogo) {
        if (dialogo.open) return;
        focosDialogos.set(dialogo, document.activeElement);
        dialogo.showModal();
        document.body.classList.add("planejamento-dialog-aberto");
    }
    document.querySelectorAll(".dlg").forEach((dialogo) => {
        dialogo.addEventListener("close", () => {
            if (!document.querySelector(".dlg[open]")) document.body.classList.remove("planejamento-dialog-aberto");
            const acionador = focosDialogos.get(dialogo);
            if (acionador?.isConnected && !acionador.closest("[hidden]") && !acionador.disabled) acionador.focus();
            else if (estado.eventoId && estado.dadosProntos) $("#btn-tarefa").focus();
        });
    });
    document.querySelectorAll("[data-fechar]").forEach((b) =>
        b.addEventListener("click", () => b.closest("dialog").close())
    );

    // Lembretes
    const dlgLembrete = $("#dlg-lembrete");
    const erroLembrete = $("#l-erro");
    $("#btn-lembrete").addEventListener("click", () => {
        if (!iniciar() || !evento() || !dataValida(estado.dia)) return;
        const d = paraData(estado.dia);
        $("#l-dia").textContent = "Para " + d.getDate() + " de " + d.toLocaleDateString("pt-BR", { month: "long" }) + " de " + d.getFullYear();
        $("#form-lembrete").reset();
        erroLembrete.hidden = true;
        dlgLembrete.dataset.eventoId = estado.eventoId;
        dlgLembrete.dataset.dia = estado.dia;
        abrirDialogo(dlgLembrete);
    });

    $("#form-lembrete").addEventListener("submit", (e) => {
        e.preventDefault();
        const texto = $("#l-texto").value.trim();
        const data = dlgLembrete.dataset.dia;
        const eventoId = dlgLembrete.dataset.eventoId;
        erroLembrete.hidden = true;
        if (!texto || texto.length > 80 || !dataValida(data)) {
            exibirErro("Informe um lembrete de até 80 caracteres para uma data válida.", erroLembrete);
            return;
        }
        const salvo = alterarColecao(STORAGE_KEYS.LEMBRETES, (lista) =>
            [...lista, { id: gerarId(), eventoId, data, texto }], eventoId, erroLembrete);
        if (!salvo) return;
        dlgLembrete.close();
        aviso("Lembrete criado.");
    });

    $("#lemb-lista").addEventListener("click", (e) => {
        const b = e.target.closest("[data-remover]");
        if (!b) return;
        const id = b.dataset.remover;
        const salvo = alterarColecao(STORAGE_KEYS.LEMBRETES, (lista) => {
            exigirRegistro(lista, id);
            return lista.filter((l) => l.id !== id);
        });
        if (salvo) aviso("Lembrete removido.");
    });

    // Tarefas: nova, editar, excluir
    const dlgTarefa = $("#dlg-tarefa");
    const excluir = $("#t-excluir");
    const erroTarefa = $("#t-erro");

    function abrirTarefa(id) {
        if (!iniciar() || !evento()) return;
        const t = id ? tarefas().find((x) => x.id === id) : null;
        if (id && !t) {
            aviso("Essa tarefa não está mais disponível.");
            return;
        }
        dlgTarefa.dataset.id = t ? t.id : "";
        dlgTarefa.dataset.eventoId = estado.eventoId;
        $("#dlg-tarefa-titulo").textContent = t ? "Editar tarefa" : "Nova tarefa";
        $("#t-titulo").value = t?.titulo || "";
        $("#t-resp").value = t?.responsavel || "";
        $("#t-prazo").value = dataValida(t?.prazo) ? t.prazo : "";
        $("#t-prio").value = Object.hasOwn(PRIO, t?.prioridade) ? t.prioridade : "media";
        $("#t-status").value = t?.status || "pendente";
        erroTarefa.hidden = true;
        excluir.hidden = !t;
        excluir.textContent = "Excluir";
        delete excluir.dataset.confirma;
        abrirDialogo(dlgTarefa);
    }

    $("#btn-tarefa").addEventListener("click", () => abrirTarefa());

    $("#form-tarefa").addEventListener("submit", (e) => {
        e.preventDefault();
        const dados = {
            titulo: $("#t-titulo").value.trim(),
            responsavel: $("#t-resp").value.trim(),
            prazo: $("#t-prazo").value,
            prioridade: $("#t-prio").value,
            status: $("#t-status").value,
        };
        erroTarefa.hidden = true;
        const erro = !dados.titulo || dados.titulo.length > 80 ? "Informe um título de até 80 caracteres."
            : dados.responsavel.length > 40 ? "Use até 40 caracteres no nome do responsável."
            : dados.prazo && !dataValida(dados.prazo) ? "Informe uma data válida para o prazo."
            : !Object.hasOwn(PRIO, dados.prioridade) || !COLUNAS.some(([status]) => status === dados.status) ? "Selecione prioridade e status válidos."
            : "";
        if (erro) {
            exibirErro(erro, erroTarefa);
            return;
        }
        const id = dlgTarefa.dataset.id;
        const eventoId = dlgTarefa.dataset.eventoId;
        const salvo = alterarTarefas((lista) => {
            if (id) {
                exigirRegistro(lista, id);
                return lista.map((t) => t.id === id ? { ...t, ...dados } : t);
            }
            return [...lista, { id: gerarId(), eventoId, descricao: "", ...dados }];
        }, eventoId, erroTarefa);
        if (!salvo) return;
        dlgTarefa.close();
        aviso("Tarefa salva.");
    });

    excluir.addEventListener("click", () => {
        if (!excluir.dataset.confirma) {
            excluir.dataset.confirma = "1";
            excluir.textContent = "Confirmar exclusão";
            return;
        }
        const id = dlgTarefa.dataset.id;
        const salvo = alterarTarefas((lista) => {
            exigirRegistro(lista, id);
            return lista.filter((t) => t.id !== id);
        }, dlgTarefa.dataset.eventoId, erroTarefa);
        if (!salvo) return;
        dlgTarefa.close();
        aviso("Tarefa excluída.");
    });

    // Quadro: marcar, editar, mudar status e arrastar
    const quadro = $("#quadro");
    const idDe = (el) => el.closest("[data-id]")?.dataset.id;

    quadro.addEventListener("change", (e) => {
        if (e.target.matches(".tarefa-ok")) mudarStatus(idDe(e.target), e.target.checked ? "concluido" : "pendente");
        if (e.target.matches(".status-sel")) mudarStatus(idDe(e.target), e.target.value);
    });
    quadro.addEventListener("click", (e) => {
        if (e.target.closest("[data-editar]")) abrirTarefa(idDe(e.target));
    });
    quadro.addEventListener("dragstart", (e) => {
        const c = e.target.closest(".tarefa");
        if (!c || !e.dataTransfer) return;
        e.dataTransfer.setData("text/plain", c.dataset.id);
        e.dataTransfer.effectAllowed = "move";
        c.classList.add("arrastando");
    });
    const limparArrasto = () => document.querySelectorAll(".arrastando, .alvo")
        .forEach((el) => el.classList.remove("arrastando", "alvo"));
    quadro.addEventListener("dragend", limparArrasto);
    quadro.addEventListener("dragover", (e) => {
        const col = e.target.closest(".coluna");
        if (!col) return;
        e.preventDefault();
        document.querySelectorAll(".alvo").forEach((el) => el !== col && el.classList.remove("alvo"));
        col.classList.add("alvo");
    });
    quadro.addEventListener("drop", (e) => {
        const col = e.target.closest(".coluna");
        const id = e.dataTransfer?.getData("text/plain");
        if (col && id) {
            e.preventDefault();
            mudarStatus(id, col.dataset.status);
        }
        limparArrasto();
    });

    $("#btn-logout")?.addEventListener("click", () => {
        if (!conferirSessao()) return;
        try {
            removerDados(STORAGE_KEYS.SESSAO);
            window.location.href = "../index.html";
        } catch {
            aviso("Não foi possível sair da conta. Tente novamente.");
        }
    });

    window.addEventListener("storage", (e) => {
        if (e.key === null || [STORAGE_KEYS.SESSAO, STORAGE_KEYS.USUARIOS, STORAGE_KEYS.EVENTOS,
            STORAGE_KEYS.TAREFAS, STORAGE_KEYS.LEMBRETES].includes(e.key)) iniciar();
    });
    window.addEventListener("pageshow", (e) => { if (e.persisted) iniciar(); });
    window.addEventListener("focus", iniciar);

    iniciar();
})();
