// Funcionalidades da página planejamento.

// Funcionalidades da página planejamento.
// Dependências: storage.js e main.js. Dados em localStorage (STORAGE_KEYS.EVENTOS e TAREFAS).

(() => {
    const CHAVE_EVENTO = "planbee_evento_selecionado";
    const CHAVE_LEMBRETES = "planbee_lembretes";
    const PRIO = { alta: "Alta", media: "Média", baixa: "Baixa" };
    const COLUNAS = [
        ["fazer", "A fazer", "square"],
        ["andamento", "Em andamento", "clock"],
        ["concluido", "Concluído", "square-check"],
    ];

    // Mesma regra da página Eventos: exige sessão válida e usuário existente.
    function obterUsuarioLogado() {
        try {
            const sessao = buscarDados(STORAGE_KEYS.SESSAO, null);
            const usuario = (buscarDados(STORAGE_KEYS.USUARIOS, []) || []).find((u) => u.id === sessao?.usuarioId);
            if (usuario) return usuario;
            if (sessao) removerDados(STORAGE_KEYS.SESSAO);
        } catch {}
        window.location.href = "../index.html";
        return null;
    }

    const usuarioLogado = obterUsuarioLogado();
    if (!usuarioLogado) return;

    // ---------- Utilidades ----------
    const $ = (s) => document.querySelector(s);
    const ler = (chave, padrao) => {
        try {
            return buscarDados(chave, padrao) ?? padrao;
        } catch {
            return padrao;
        }
    };
    const gravar = (chave, valor) => {
        try {
            salvarDados(chave, valor);
        } catch {
            aviso("Não foi possível salvar os dados neste navegador.");
        }
    };
    const esc = (t) =>
        String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const paraData = (s) => {
        const [a, m, d] = s.split("-").map(Number);
        return new Date(a, m - 1, d);
    };
    const hoje = () => iso(new Date());
    const mesCurto = (d) => d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const fmt = (s, ano = false) => {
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
    const estado = { eventos: [], eventoId: null, vista: "kanban", filtro: "todas", mes: new Date(), dia: hoje() };
    estado.mes.setDate(1);

    // Aceita variações de nomes de campo vindas da página Eventos.
    const normalizar = (e) => ({
        id: e.id,
        nome: e.nome || e.titulo || "Evento sem nome",
        data: e.data || e.dataEvento || "",
        local: e.local || "",
        convidados: e.convidados ?? "",
    });

    const evento = () => estado.eventos.find((e) => e.id === estado.eventoId);
    const tarefas = () => ler(STORAGE_KEYS.TAREFAS, []).filter((t) => t.eventoId === estado.eventoId);
    const lembretes = () => ler(CHAVE_LEMBRETES, []).filter((l) => l.eventoId === estado.eventoId);

    function alterarTarefas(alterar) {
        gravar(STORAGE_KEYS.TAREFAS, alterar(ler(STORAGE_KEYS.TAREFAS, [])));
        renderTudo();
    }

    const mudarStatus = (id, status) =>
        alterarTarefas((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));

    const FILTROS = {
        todas: () => true,
        alta: (t) => t.prioridade === "alta",
        media: (t) => t.prioridade === "media",
        baixa: (t) => t.prioridade === "baixa",
        atrasadas: (t) => t.status !== "concluido" && t.prazo && t.prazo < hoje(),
        semana: (t) => {
            const limite = new Date();
            limite.setDate(limite.getDate() + 7);
            return t.status !== "concluido" && t.prazo >= hoje() && t.prazo <= iso(limite);
        },
    };

    // ---------- Render: evento, equipe e marco ----------
    function renderEvento() {
        const ev = evento();
        $("#sel-evento").innerHTML = estado.eventos
            .map((e) => `<option value="${esc(e.id)}"${e.id === ev.id ? " selected" : ""}>${esc(e.nome)}</option>`)
            .join("");
        const chips = [];
        if (/^\d{4}-\d{2}-\d{2}$/.test(ev.data)) chips.push(["calendar", fmt(ev.data, true)]);
        if (ev.local) chips.push(["map-pin", esc(ev.local)]);
        if (ev.convidados !== "") chips.push(["users", `${esc(ev.convidados)} convidados`]);
        $("#chips").innerHTML = chips.map(([i, t]) => `<li><i data-lucide="${i}"></i>${t}</li>`).join("");
    }

    function renderEquipe() {
        const ts = tarefas();
        const nomes = [...new Set(ts.map((t) => (t.responsavel || "").trim()).filter(Boolean))];
        const avatares = nomes
            .slice(0, 3)
            .map((n) => `<span class="av" title="${esc(n)}"><span aria-hidden="true">${esc(n[0].toUpperCase())}</span><span class="sr">${esc(n)}</span></span>`)
            .join("");
        const extra = nomes.length > 3 ? `<span class="av-mais">+${nomes.length - 3}</span>` : "";
        $("#equipe").innerHTML = nomes.length ? avatares + extra : "Ninguém atribuído ainda.";

        const pendentes = ts.filter((t) => t.status !== "concluido" && t.prazo).sort((a, b) => a.prazo.localeCompare(b.prazo));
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
        const atrasada = t.status !== "concluido" && t.prazo && t.prazo < hoje();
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
        renderEvento();
        renderEquipe();
        renderCalendario();
        renderLembretes();
        renderQuadro();
        icones();
    }

    // ---------- Início ----------
    function iniciar() {
        estado.eventos = ler(STORAGE_KEYS.EVENTOS, [])
            .filter((e) => e.usuarioId === usuarioLogado.id)
            .map(normalizar);
        const vazio = estado.eventos.length === 0;
        $("#vazio").hidden = !vazio;
        $("#plan-conteudo").hidden = vazio;
        if (vazio) return;
        const salvo = ler(CHAVE_EVENTO, null);
        estado.eventoId = estado.eventos.some((e) => e.id === salvo) ? salvo : estado.eventos[0].id;
        renderTudo();
    }

    function carregarExemplo() {
        const dia = (n) => {
            const d = new Date();
            d.setDate(d.getDate() + n);
            return iso(d);
        };
        const id = gerarId();
        gravar(STORAGE_KEYS.EVENTOS, [
            ...ler(STORAGE_KEYS.EVENTOS, []),
            { id, usuarioId: usuarioLogado.id, nome: "Aniversário da Ana", data: dia(38), local: "Salão Vitória", convidados: 120, status: "em-andamento" },
        ]);
        const t = (titulo, responsavel, prazo, prioridade, status) => ({ id: gerarId(), eventoId: id, titulo, responsavel, prazo: dia(prazo), prioridade, status });
        gravar(STORAGE_KEYS.TAREFAS, [
            ...ler(STORAGE_KEYS.TAREFAS, []),
            t("Definir decoração", "Carla Souza", 5, "alta", "fazer"),
            t("Fechar buffet", "Paulo Mendes", 7, "alta", "fazer"),
            t("Contratar fotógrafo", "Juliana Lima", 9, "media", "fazer"),
            t("Organizar lista de convites", "Mariana Costa", 5, "baixa", "fazer"),
            t("Confirmar local do evento", "Thiago Oliveira", 2, "alta", "andamento"),
            t("Negociar itens de decoração", "Carla Souza", 5, "media", "andamento"),
            t("Revisar orçamento final", "Mariana Costa", 10, "media", "andamento"),
            t("Definir data e horário", "Mariana Costa", -6, "alta", "concluido"),
            t("Alinhar equipe principal", "Paulo Mendes", -4, "baixa", "concluido"),
        ]);
        gravar(CHAVE_EVENTO, id);
        iniciar();
    }

    // ---------- Eventos da interface ----------
    $("#btn-exemplo").addEventListener("click", carregarExemplo);

    $("#sel-evento").addEventListener("change", (e) => {
        estado.eventoId = e.target.value;
        gravar(CHAVE_EVENTO, estado.eventoId);
        renderTudo();
    });

    $("#filtro").addEventListener("change", (e) => {
        estado.filtro = e.target.value;
        renderQuadro();
        icones();
    });

    document.querySelectorAll("[data-vista]").forEach((b) =>
        b.addEventListener("click", () => {
            estado.vista = b.dataset.vista;
            document.querySelectorAll("[data-vista]").forEach((o) => o.setAttribute("aria-pressed", o === b));
            renderQuadro();
            icones();
        })
    );

    // Calendário
    const irMes = (n) => {
        estado.mes.setMonth(estado.mes.getMonth() + n);
        renderCalendario();
    };
    $("#cal-ant").addEventListener("click", () => irMes(-1));
    $("#cal-prox").addEventListener("click", () => irMes(1));
    $("#cal-grade").addEventListener("click", (e) => {
        const b = e.target.closest("[data-dia]");
        if (!b) return;
        estado.dia = b.dataset.dia;
        const d = paraData(estado.dia);
        estado.mes = new Date(d.getFullYear(), d.getMonth(), 1);
        renderCalendario();
        renderLembretes();
        $(`[data-dia="${estado.dia}"]`)?.focus();
    });

    // Lembretes
    $("#btn-lembrete").addEventListener("click", () => {
        const d = paraData(estado.dia);
        $("#l-dia").textContent = `Para ${d.getDate()} de ${d.toLocaleDateString("pt-BR", { month: "long" })} de ${d.getFullYear()}`;
        $("#form-lembrete").reset();
        $("#dlg-lembrete").showModal();
    });

    $("#form-lembrete").addEventListener("submit", (e) => {
        e.preventDefault();
        const texto = $("#l-texto").value.trim();
        if (!texto) return;
        gravar(CHAVE_LEMBRETES, [...ler(CHAVE_LEMBRETES, []), { id: gerarId(), eventoId: estado.eventoId, data: estado.dia, texto }]);
        $("#dlg-lembrete").close();
        renderCalendario();
        renderLembretes();
        aviso("Lembrete criado.");
    });

    $("#lemb-lista").addEventListener("click", (e) => {
        const b = e.target.closest("[data-remover]");
        if (!b) return;
        gravar(CHAVE_LEMBRETES, ler(CHAVE_LEMBRETES, []).filter((l) => l.id !== b.dataset.remover));
        renderCalendario();
        renderLembretes();
    });

    // Tarefas: nova, editar, excluir
    const dlgTarefa = $("#dlg-tarefa");
    const excluir = $("#t-excluir");

    function abrirTarefa(id) {
        const t = id ? tarefas().find((x) => x.id === id) : null;
        dlgTarefa.dataset.id = t ? t.id : "";
        $("#dlg-tarefa-titulo").textContent = t ? "Editar tarefa" : "Nova tarefa";
        $("#t-titulo").value = t?.titulo || "";
        $("#t-resp").value = t?.responsavel || "";
        $("#t-prazo").value = t?.prazo || "";
        $("#t-prio").value = t?.prioridade || "media";
        $("#t-status").value = t?.status || "fazer";
        excluir.hidden = !t;
        excluir.textContent = "Excluir";
        delete excluir.dataset.confirma;
        dlgTarefa.showModal();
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
        if (!dados.titulo) return;
        const id = dlgTarefa.dataset.id;
        alterarTarefas((ts) =>
            id ? ts.map((t) => (t.id === id ? { ...t, ...dados } : t)) : [...ts, { id: gerarId(), eventoId: estado.eventoId, ...dados }]
        );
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
        alterarTarefas((ts) => ts.filter((t) => t.id !== id));
        dlgTarefa.close();
        aviso("Tarefa excluída.");
    });

    document.querySelectorAll("[data-fechar]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

    // Quadro: marcar, editar, mudar status e arrastar
    const quadro = $("#quadro");
    const idDe = (el) => el.closest("[data-id]")?.dataset.id;

    quadro.addEventListener("change", (e) => {
        if (e.target.matches(".tarefa-ok")) mudarStatus(idDe(e.target), e.target.checked ? "concluido" : "fazer");
        if (e.target.matches(".status-sel")) mudarStatus(idDe(e.target), e.target.value);
    });
    quadro.addEventListener("click", (e) => {
        if (e.target.closest("[data-editar]")) abrirTarefa(idDe(e.target));
    });
    quadro.addEventListener("dragstart", (e) => {
        const c = e.target.closest(".tarefa");
        if (!c) return;
        e.dataTransfer.setData("text/plain", c.dataset.id);
        e.dataTransfer.effectAllowed = "move";
        c.classList.add("arrastando");
    });
    quadro.addEventListener("dragend", () => {
        document.querySelectorAll(".arrastando, .alvo").forEach((el) => el.classList.remove("arrastando", "alvo"));
    });
    quadro.addEventListener("dragover", (e) => {
        const col = e.target.closest(".coluna");
        if (!col) return;
        e.preventDefault();
        document.querySelectorAll(".alvo").forEach((el) => el !== col && el.classList.remove("alvo"));
        col.classList.add("alvo");
    });
    quadro.addEventListener("drop", (e) => {
        const col = e.target.closest(".coluna");
        const id = e.dataTransfer.getData("text/plain");
        if (col && id) {
            e.preventDefault();
            mudarStatus(id, col.dataset.status);
        }
    });

    iniciar();
})();