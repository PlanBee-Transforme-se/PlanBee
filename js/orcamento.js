// Funcionalidades da página orcamento.

// Funcionalidades da página orcamento.
// Dependências: storage.js e main.js. Despesas em STORAGE_KEYS.DESPESAS:
// { id, eventoId, item, categoria, data (AAAA-MM-DD), valor, status: "pago" | "pendente" }
// (eventoId, status e valor são os campos que o dashboard.js lê.)

(() => {
    const CHAVE_EVENTO = "planbee_evento_selecionado";

    const CATEGORIAS = {
        decoracao: { nome: "Decoração", icone: "sparkles", cor: "#111c32" },
        alimentacao: { nome: "Alimentação", icone: "utensils", cor: "#9db8ff" },
        bebidas: { nome: "Bebidas", icone: "wine", cor: "#ffc329" },
        estrutura: { nome: "Estrutura", icone: "armchair", cor: "#ff9f6b" },
        outros: { nome: "Outros", icone: "gift", cor: "#8a93a6" },
    };
    const STATUS = {
        pago: { nome: "Pago", cor: "#6f9bff" },
        pendente: { nome: "Pendente", cor: "#ffc329" },
    };

    // Mesma regra das outras páginas: exige uma sessão válida.
    const usuarioLogado = obterUsuarioDaSessao();
    if (!usuarioLogado) {
        window.location.href = "../index.html";
        return;
    }

    // ---------- Utilidades ----------
    const $ = (s) => document.querySelector(s);
    const ler = (chave) => {
        try {
            const v = buscarDados(chave, []);
            return Array.isArray(v) ? v : [];
        } catch {
            return [];
        }
    };
    const esc = (t) =>
        String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const moeda = (v) =>
        Number(v || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
            minimumFractionDigits: Number.isInteger(Number(v || 0)) ? 0 : 2,
        });
    const inteiro = (v) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
    const paraData = (s) => new Date(`${s}T00:00:00`);
    const fmtData = (s) => {
        if (!dataValida(s)) return "Sem data";
        const d = paraData(s);
        return `${String(d.getDate()).padStart(2, "0")} ${d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")} ${d.getFullYear()}`;
    };
    const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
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
    const estado = { eventos: [], eventoId: null, busca: "", categoria: "todas", resumo: "categoria", grafico: "acumulado" };

    const evento = () => estado.eventos.find((e) => e.id === estado.eventoId);
    const orcamentoTotal = () => Math.max(Number(evento()?.orcamento) || 0, 0);
    const limites = () => evento()?.orcamentoCategorias || {};

    const despesas = () =>
        ler(STORAGE_KEYS.DESPESAS)
            .filter((d) => d?.eventoId === estado.eventoId)
            .map((d) => ({
                ...d,
                valor: Math.max(Number(d.valor) || 0, 0),
                categoria: CATEGORIAS[d.categoria] ? d.categoria : "outros",
                status: d.status === "pago" ? "pago" : "pendente",
            }));

    function gravar(chave, valor) {
        try {
            salvarDados(chave, valor);
            return true;
        } catch {
            aviso("Não foi possível salvar. O armazenamento do navegador pode estar cheio ou bloqueado.");
            return false;
        }
    }

    // Altera só as despesas do evento atual e preserva as dos outros eventos e contas
    function alterarDespesas(alterar) {
        const todas = ler(STORAGE_KEYS.DESPESAS);
        const doEvento = todas.filter((d) => d?.eventoId === estado.eventoId);
        const outras = todas.filter((d) => d?.eventoId !== estado.eventoId);
        if (gravar(STORAGE_KEYS.DESPESAS, [...outras, ...alterar(doEvento)])) renderTudo();
    }

    function alterarEvento(alterar) {
        const todos = ler(STORAGE_KEYS.EVENTOS);
        const atualizados = todos.map((e) => (e.id === estado.eventoId && e.usuarioId === usuarioLogado.id ? alterar(e) : e));
        if (gravar(STORAGE_KEYS.EVENTOS, atualizados)) {
            estado.eventos = atualizados.filter((e) => e.usuarioId === usuarioLogado.id);
            renderTudo();
        }
    }

    // ---------- Cálculos ----------
    function totais(lista) {
        const pago = lista.filter((d) => d.status === "pago").reduce((s, d) => s + d.valor, 0);
        const pendente = lista.filter((d) => d.status === "pendente").reduce((s, d) => s + d.valor, 0);
        const total = orcamentoTotal();
        const gasto = pago + pendente;
        return { pago, pendente, gasto, total, disponivel: Math.max(total - gasto, 0), pct: total > 0 ? (gasto / total) * 100 : 0 };
    }

    const somaPor = (lista, campo) =>
        lista.reduce((acc, d) => ({ ...acc, [d[campo]]: (acc[d[campo]] || 0) + d.valor }), {});

    // ---------- Render: indicadores e rosca ----------
    function renderResumo(lista) {
        const t = totais(lista);
        $("#v-total").textContent = moeda(t.total);
        $("#v-gasto").textContent = moeda(t.gasto);
        $("#v-disp").textContent = moeda(t.disponivel);
        const pGasto = $("#p-gasto");
        pGasto.textContent = `${Math.round(t.pct)}% do total`;
        pGasto.classList.toggle("estourou", t.pct > 100);
        $("#p-disp").textContent = `${t.total > 0 ? Math.max(100 - Math.round(t.pct), 0) : 0}% do total`;
        $("#aviso-orcamento").hidden = t.total > 0;

        // Rosca: distribuição do que já foi gasto
        const fonte = estado.resumo === "status" ? somaPor(lista, "status") : somaPor(lista, "categoria");
        const meta = estado.resumo === "status" ? STATUS : CATEGORIAS;
        const itens = Object.keys(meta).map((k) => ({ chave: k, nome: meta[k].nome, cor: meta[k].cor, valor: fonte[k] || 0 })).filter((i) => i.valor > 0);

        let acumulado = 0;
        const fatias = itens.map((i) => {
            const ini = acumulado;
            acumulado += (i.valor / t.gasto) * 100;
            return `${i.cor} ${ini}% ${acumulado}%`;
        });
        const donut = $("#donut");
        donut.style.setProperty("--fatias", fatias.length ? fatias.join(", ") : "#cfd5df 0 100%");
        donut.setAttribute("aria-label", itens.length ? `Distribuição dos gastos: ${itens.map((i) => `${i.nome} ${moeda(i.valor)}`).join(", ")}` : "Nenhum gasto registrado");
        $("#donut-pct").textContent = t.total > 0 ? `${Math.round(t.pct)}%` : "—";
        $("#donut-valor").textContent = moeda(t.gasto);

        $("#legenda").innerHTML = itens.length
            ? itens
                  .map((i) => `<li><i style="--c:${i.cor}"></i>${esc(i.nome)}<b>${moeda(i.valor)}</b><em>(${Math.round((i.valor / t.gasto) * 100)}%)</em></li>`)
                  .join("")
            : '<li class="sem-dados">Nenhuma despesa cadastrada.</li>';
    }

    // ---------- Render: gráfico de evolução ----------
    function nice(v) {
        if (v <= 0) return 500;
        const p = 10 ** Math.floor(Math.log10(v));
        const f = v / p;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    }

    function renderGrafico(lista) {
        const alvo = $("#grafico");
        const comData = lista.filter((d) => dataValida(d.data)).sort((a, b) => a.data.localeCompare(b.data));
        if (!comData.length) {
            alvo.innerHTML = '<p class="sem-dados">Cadastre despesas com data para ver a evolução.</p>';
            return;
        }

        const porDia = new Map();
        comData.forEach((d) => porDia.set(d.data, (porDia.get(d.data) || 0) + d.valor));
        let soma = 0;
        const pontos = [...porDia].map(([data, valor]) => ({ data, valor: estado.grafico === "acumulado" ? (soma += valor) : valor }));

        const total = orcamentoTotal();
        const mostrarLimite = estado.grafico === "acumulado" && total > 0;
        const teto = nice(Math.max(...pontos.map((p) => p.valor), mostrarLimite ? total : 0));
        const L = 600, A = 250, pe = 66, pd = 18, pt = 14, pb = 34;
        const w = L - pe - pd, h = A - pt - pb;
        const t0 = paraData(pontos[0].data).getTime();
        const t1 = paraData(pontos[pontos.length - 1].data).getTime();
        const x = (data) => (t1 === t0 ? pe + w / 2 : pe + ((paraData(data).getTime() - t0) / (t1 - t0)) * w);
        const y = (v) => pt + h - (v / teto) * h;

        const grade = Array.from({ length: 6 }, (_, i) => {
            const v = (teto / 5) * i;
            return `<line x1="${pe}" x2="${L - pd}" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff30"/><text x="${pe - 8}" y="${y(v) + 4}" text-anchor="end">${inteiro(v)}</text>`;
        }).join("");

        const xs = pontos.map((p) => `${x(p.data).toFixed(1)},${y(p.valor).toFixed(1)}`);
        const linha = xs.join(" ");
        const area = `${x(pontos[0].data)},${y(0)} ${linha} ${x(pontos[pontos.length - 1].data)},${y(0)}`;
        const passo = Math.max(1, Math.ceil(pontos.length / 6));
        const rotulos = pontos
            .map((p, i) => ({ p, i }))
            .filter(({ i }) => i % passo === 0 || i === pontos.length - 1)
            .map(({ p }) => `<text x="${x(p.data)}" y="${A - 10}" text-anchor="middle">${fmtData(p.data).slice(0, 6)}</text>`)
            .join("");
        const limite = mostrarLimite
            ? `<line x1="${pe}" x2="${L - pd}" y1="${y(total)}" y2="${y(total)}" stroke="#ff8a8a" stroke-dasharray="6 5"/><text x="${L - pd}" y="${y(total) - 5}" text-anchor="end" fill="#ff8a8a" style="fill:#ff8a8a">Orçamento ${inteiro(total)}</text>`
            : "";
        const circulos = pontos.map((p) => `<circle cx="${x(p.data)}" cy="${y(p.valor)}" r="4" fill="#fff" stroke="#111c32" stroke-width="2"><title>${fmtData(p.data)}: ${moeda(p.valor)}</title></circle>`).join("");

        alvo.innerHTML = `<svg viewBox="0 0 ${L} ${A}" role="img" aria-label="Gráfico de ${estado.grafico === "acumulado" ? "gastos acumulados" : "gastos por dia"}">
            ${grade}${limite}
            <polygon points="${area}" fill="#ffda77" fill-opacity="0.85"/>
            <polyline points="${linha}" fill="none" stroke="#ffc329" stroke-width="2.5" stroke-linejoin="round"/>
            ${circulos}${rotulos}</svg>`;
    }

    // ---------- Render: tabela ----------
    function renderTabela(lista) {
        const termo = normalizar(estado.busca);
        const filtradas = lista
            .filter((d) => (estado.categoria === "todas" || d.categoria === estado.categoria) && normalizar(d.item).includes(termo))
            .sort((a, b) => (b.data || "").localeCompare(a.data || ""));

        $("#tabela").innerHTML = filtradas
            .map((d) => {
                const c = CATEGORIAS[d.categoria];
                return `<tr data-id="${esc(d.id)}">
                    <td><span class="d-item"><span class="d-icone"><i data-lucide="${c.icone}"></i></span>${esc(d.item)}</span></td>
                    <td><span class="pill-cat">${c.nome}</span></td>
                    <td>${fmtData(d.data)}</td>
                    <td>${moeda(d.valor)}</td>
                    <td><button type="button" class="pill-status ${d.status}" data-acao="alternar" title="Clique para marcar como ${d.status === "pago" ? "pendente" : "pago"}" aria-label="${STATUS[d.status].nome}. Clique para alterar">● ${STATUS[d.status].nome}</button></td>
                    <td><span class="d-acoes">
                        <button type="button" class="icone-btn" data-acao="editar" aria-label="Editar ${esc(d.item)}"><i data-lucide="pencil"></i></button>
                        <button type="button" class="icone-btn" data-acao="excluir" aria-label="Excluir ${esc(d.item)}"><i data-lucide="trash-2"></i></button>
                    </span></td></tr>`;
            })
            .join("");

        const vazio = $("#tabela-vazio");
        vazio.hidden = filtradas.length > 0;
        $("#btn-exemplo").hidden = lista.length > 0;
        $("#tabela-vazio-texto").textContent = lista.length ? "Nenhuma despesa encontrada com esses filtros." : "Nenhuma despesa cadastrada neste evento.";
    }

    // ---------- Render: categorias e movimentações ----------
    function renderCategorias(lista) {
        const gastos = somaPor(lista, "categoria");
        const lim = limites();
        const total = orcamentoTotal();
        $("#categorias").innerHTML = Object.entries(CATEGORIAS)
            .map(([chave, c]) => {
                const gasto = gastos[chave] || 0;
                const limite = Number(lim[chave]) || 0;
                const base = limite > 0 ? limite : total;
                const pct = base > 0 ? (gasto / base) * 100 : 0;
                const classe = limite > 0 ? (pct > 100 ? "estourou" : "") : "sem-limite";
                const rotulo = limite > 0 ? `${Math.round(pct)}%` : base > 0 ? `${Math.round(pct)}% do total` : "—";
                const detalhe = limite > 0 ? `${moeda(gasto)} / ${moeda(limite)}` : `${moeda(gasto)} · sem limite`;
                return `<li class="cat-item"><span class="cat-icone"><i data-lucide="${c.icone}"></i></span>
                    <div class="cat-info"><div class="cat-linha"><strong>${c.nome}</strong><span>${rotulo}</span></div>
                    <div class="barra ${classe}" role="img" aria-label="${c.nome}: ${rotulo}"><span style="width:${Math.min(pct, 100)}%"></span></div>
                    <small>${detalhe}</small></div></li>`;
            })
            .join("");
    }

    function renderMovimentacoes(lista) {
        const ultimas = [...lista].filter((d) => dataValida(d.data)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 4);
        $("#movs").innerHTML = ultimas.length
            ? ultimas
                  .map((d) => `<li><div>${d.status === "pago" ? "Pagamento" : "Pendente"}: ${esc(d.item)}<span>${fmtData(d.data)}</span></div><b>− ${moeda(d.valor)}</b></li>`)
                  .join("")
            : '<li class="orc-vazio-lista">Nenhuma movimentação ainda.</li>';
    }

    function renderEvento() {
        $("#sel-evento").innerHTML = estado.eventos
            .map((e) => `<option value="${esc(e.id)}"${e.id === estado.eventoId ? " selected" : ""}>${esc(e.nome || "Evento sem nome")}</option>`)
            .join("");
    }

    function renderTudo() {
        const lista = despesas();
        renderEvento();
        renderResumo(lista);
        renderGrafico(lista);
        renderTabela(lista);
        renderCategorias(lista);
        renderMovimentacoes(lista);
        icones();
    }

    // ---------- Início ----------
    function iniciar() {
        estado.eventos = ler(STORAGE_KEYS.EVENTOS).filter((e) => e.usuarioId === usuarioLogado.id);
        const vazio = estado.eventos.length === 0;
        $("#vazio").hidden = !vazio;
        $("#orc-conteudo").hidden = vazio;
        $("#btn-nova-despesa").disabled = vazio;
        $("#sel-evento").disabled = vazio;
        if (vazio) return;
        let salvo = null;
        try { salvo = buscarDados(CHAVE_EVENTO, null); } catch {}
        estado.eventoId = estado.eventos.some((e) => e.id === salvo) ? salvo : estado.eventos[0].id;
        renderTudo();
    }

    // ---------- Interface ----------
    $("#filtro-cat").innerHTML += Object.entries(CATEGORIAS).map(([k, c]) => `<option value="${k}">${c.nome}</option>`).join("");
    $("#d-cat").innerHTML = Object.entries(CATEGORIAS).map(([k, c]) => `<option value="${k}">${c.nome}</option>`).join("");

    $("#sel-evento").addEventListener("change", (e) => {
        estado.eventoId = e.target.value;
        try { salvarDados(CHAVE_EVENTO, estado.eventoId); } catch {}
        renderTudo();
    });
    $("#sel-resumo").addEventListener("change", (e) => { estado.resumo = e.target.value; renderResumo(despesas()); });
    $("#sel-grafico").addEventListener("change", (e) => { estado.grafico = e.target.value; renderGrafico(despesas()); });
    $("#busca").addEventListener("input", (e) => { estado.busca = e.target.value; renderTabela(despesas()); icones(); });
    $("#filtro-cat").addEventListener("change", (e) => { estado.categoria = e.target.value; renderTabela(despesas()); icones(); });
    document.querySelectorAll("[data-fechar]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

    // Despesa: nova, editar, excluir, alternar status
    const dlg = $("#dlg-despesa");

    function abrirDespesa(id) {
        const d = id ? despesas().find((x) => x.id === id) : null;
        dlg.dataset.id = d ? d.id : "";
        $("#dlg-despesa-titulo").textContent = d ? "Editar despesa" : "Nova despesa";
        $("#d-item").value = d?.item || "";
        $("#d-cat").value = d?.categoria || "outros";
        $("#d-data").value = d && dataValida(d.data) ? d.data : iso(new Date());
        $("#d-valor").value = d ? d.valor : "";
        $("#d-status").value = d?.status || "pendente";
        $("#d-erro").hidden = true;
        dlg.showModal();
    }

    $("#btn-nova-despesa").addEventListener("click", () => abrirDespesa());

    $("#form-despesa").addEventListener("submit", (e) => {
        e.preventDefault();
        const dados = {
            item: $("#d-item").value.trim(),
            categoria: $("#d-cat").value,
            data: $("#d-data").value,
            valor: Math.round(Number($("#d-valor").value) * 100) / 100,
            status: $("#d-status").value,
        };
        const erro = !dados.item ? "Informe o nome do item." : !dataValida(dados.data) ? "Informe uma data válida." : !(dados.valor > 0) ? "Informe um valor maior que zero." : "";
        $("#d-erro").textContent = erro;
        $("#d-erro").hidden = !erro;
        if (erro) return;

        const id = dlg.dataset.id;
        alterarDespesas((lista) => (id ? lista.map((d) => (d.id === id ? { ...d, ...dados } : d)) : [...lista, { id: gerarId(), eventoId: estado.eventoId, ...dados }]));
        dlg.close();
        aviso("Despesa salva.");
    });

    $("#tabela").addEventListener("click", (e) => {
        const botao = e.target.closest("[data-acao]");
        const id = botao?.closest("tr")?.dataset.id;
        if (!botao || !id) return;
        if (botao.dataset.acao === "editar") abrirDespesa(id);
        if (botao.dataset.acao === "alternar") alterarDespesas((l) => l.map((d) => (d.id === id ? { ...d, status: d.status === "pago" ? "pendente" : "pago" } : d)));
        if (botao.dataset.acao === "excluir") {
            // Dois cliques: o primeiro pede confirmação
            if (botao.dataset.confirma) {
                alterarDespesas((l) => l.filter((d) => d.id !== id));
                aviso("Despesa excluída.");
            } else {
                botao.dataset.confirma = "1";
                botao.title = "Clique de novo para confirmar a exclusão";
                botao.style.color = "#d64545";
                setTimeout(() => { delete botao.dataset.confirma; botao.style.color = ""; }, 3000);
            }
        }
    });

    // Limites por categoria (guardados no próprio evento: evento.orcamentoCategorias)
    const dlgLimites = $("#dlg-limites");

    $("#btn-limites").addEventListener("click", () => {
        const lim = limites();
        $("#limites-campos").innerHTML = Object.entries(CATEGORIAS)
            .map(([k, c]) => `<label class="campo">${c.nome}<input type="number" min="0" max="1000000000" step="0.01" inputmode="decimal" data-cat="${k}" value="${lim[k] > 0 ? lim[k] : ""}" placeholder="Sem limite"></label>`)
            .join("");
        dlgLimites.showModal();
    });

    $("#form-limites").addEventListener("submit", (e) => {
        e.preventDefault();
        const novos = {};
        dlgLimites.querySelectorAll("[data-cat]").forEach((i) => {
            const v = Math.round(Number(i.value) * 100) / 100;
            if (i.value !== "" && v > 0) novos[i.dataset.cat] = v;
        });
        alterarEvento((ev) => ({ ...ev, orcamentoCategorias: novos }));
        dlgLimites.close();
        aviso("Limites salvos.");
    });

    // Exemplo (as mesmas despesas do protótipo), para ver a página funcionando
    $("#btn-exemplo").addEventListener("click", () => {
        const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
        const mk = (item, categoria, n, valor, status) => ({ id: gerarId(), eventoId: estado.eventoId, item, categoria, data: dia(n), valor, status });
        alterarDespesas((l) => [
            ...l,
            mk("Decoração do salão", "decoracao", -9, 600, "pago"),
            mk("Bolo personalizado", "alimentacao", -7, 600, "pago"),
            mk("Bebidas (refrigerantes)", "bebidas", -5, 240, "pago"),
            mk("Aluguel de mesas e cadeiras", "estrutura", -2, 300, "pendente"),
            mk("Lembrancinhas", "outros", 1, 180, "pendente"),
        ]);
    });

    // Sair da conta
    $("#btn-logout")?.addEventListener("click", () => {
        removerDados(STORAGE_KEYS.SESSAO);
        window.location.href = "../index.html";
    });

    iniciar();
})();