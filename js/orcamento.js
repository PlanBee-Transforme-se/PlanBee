// Funcionalidades da página Orçamento.
// Dependências: storage.js e main.js. Despesas em STORAGE_KEYS.DESPESAS:
// { id, eventoId, descricao, categoria, data (AAAA-MM-DD), valor, status: "pago" | "pendente" }

(() => {
    const CHAVE_EVENTO = "planbee_evento_selecionado";
    const VALOR_MAXIMO = 1000000000;
    const ERRO_GRAVACAO = "Não foi possível salvar. Confira se o evento ainda existe e se o navegador permite salvar seus dados. Tente novamente.";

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
    // Uma coleção inválida interrompe o fluxo; nunca é sobrescrita como lista vazia.
    const ler = (chave) => lerListaDoArmazenamento(chave);
    const valorFinanceiro = (valor) => Number.isFinite(Number(valor)) && Number(valor) >= 0 ? Number(valor) : 0;
    const esc = (t) =>
        String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const moeda = (v) =>
        Number(v || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    const inteiro = (v) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
    const iso = (d) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const dataValida = (s) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "") || s.startsWith("0000")) return false;
        const data = new Date(`${s}T12:00:00`);
        return Number.isFinite(data.getTime()) && iso(data) === s;
    };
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
    const orcamentoTotal = () => valorFinanceiro(evento()?.orcamento);
    const limites = () => Object.fromEntries(Object.keys(CATEGORIAS).map((chave) => [chave, valorFinanceiro(evento()?.orcamentoCategorias?.[chave])]));
    const descricaoDespesa = (d) => typeof d.descricao === "string" && d.descricao.trim()
        ? d.descricao : typeof d.item === "string" ? d.item : "";

    const despesas = () =>
        ler(STORAGE_KEYS.DESPESAS)
            .filter((d) => d?.eventoId === estado.eventoId)
            .map((d) => ({
                ...d,
                descricao: descricaoDespesa(d),
                valor: valorFinanceiro(d.valor),
                categoria: Object.hasOwn(CATEGORIAS, d.categoria) ? d.categoria : "outros",
                status: d.status === "pago" ? "pago" : "pendente",
            }));

    function conferirSessao() {
        if (obterUsuarioDaSessao(usuarioLogado.id)) return true;
        fecharDialogos();
        $("#btn-nova-despesa").disabled = true;
        $("#sel-evento").disabled = true;
        window.location.replace("../index.html");
        return false;
    }

    function conferirEvento(eventoId = estado.eventoId) {
        if (!conferirSessao()) return false;
        if (eventoId && eventoId === estado.eventoId && obterEventoDaConta(eventoId, usuarioLogado.id)) return true;
        iniciar();
        aviso("O evento não está mais disponível. Selecione um evento para continuar.");
        return false;
    }

    // O armazenamento revalida a sessão e o evento imediatamente antes de gravar.
    function alterarDespesas(alterar, eventoId = estado.eventoId) {
        if (!conferirEvento(eventoId)) return false;
        const salvo = alterarRegistrosDoEvento(STORAGE_KEYS.DESPESAS, eventoId, usuarioLogado.id, alterar);
        if (salvo) iniciar();
        else aviso(ERRO_GRAVACAO);
        return salvo;
    }

    function alterarEvento(alterar, eventoId = estado.eventoId) {
        if (!conferirEvento(eventoId)) return false;
        const salvo = alterarEventoDaConta(eventoId, usuarioLogado.id, alterar);
        if (salvo) iniciar();
        else aviso(ERRO_GRAVACAO);
        return salvo;
    }

    function atualizarDespesa(registro, dados) {
        // A compatibilidade com "item" não altera registros de outras contas/eventos.
        const { item, ...atual } = registro;
        return { ...atual, descricao: descricaoDespesa(registro), ...dados };
    }

    // ---------- Cálculos ----------
    function totais(lista) {
        const somar = (status) => lista.filter((d) => d.status === status).reduce((s, d) => s + Math.round(d.valor * 100), 0) / 100;
        const pago = somar("pago");
        const pendente = somar("pendente");
        const total = orcamentoTotal();
        const gasto = Math.round((pago + pendente) * 100) / 100;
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
        pGasto.textContent = t.total > 0 ? `${Math.round(t.pct)}% do total` : "Sem orçamento definido";
        pGasto.classList.toggle("estourou", t.total > 0 && t.gasto > t.total);
        const pDisponivel = $("#p-disp");
        pDisponivel.textContent = t.total <= 0 ? "Defina o orçamento" : t.gasto > t.total
            ? `Excedido em ${moeda(t.gasto - t.total)}` : `${Math.max(100 - Math.round(t.pct), 0)}% do total`;
        pDisponivel.classList.toggle("estourou", t.total > 0 && t.gasto > t.total);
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
        const teto = nice(pontos.reduce((maior, ponto) => Math.max(maior, ponto.valor), mostrarLimite ? total : 0));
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
            <polygon points="${area}" fill="var(--acento-no-escuro)" fill-opacity="0.65"/>
            <polyline points="${linha}" fill="none" stroke="var(--acento-no-escuro)" stroke-width="2.5" stroke-linejoin="round"/>
            ${circulos}${rotulos}</svg>`;
    }

    // ---------- Render: tabela ----------
    function renderTabela(lista) {
        const termo = normalizar(estado.busca);
        const filtradas = lista
            .filter((d) => (estado.categoria === "todas" || d.categoria === estado.categoria) && normalizar(d.descricao).includes(termo))
            .sort((a, b) => String(b.data || "").localeCompare(String(a.data || "")));

        $("#tabela").innerHTML = filtradas
            .map((d) => {
                const c = CATEGORIAS[d.categoria];
                return `<tr data-id="${esc(d.id)}">
                    <td><span class="d-item"><span class="d-icone"><i data-lucide="${c.icone}"></i></span>${esc(d.descricao || "Despesa sem descrição")}</span></td>
                    <td><span class="pill-cat">${c.nome}</span></td>
                    <td>${fmtData(d.data)}</td>
                    <td>${moeda(d.valor)}</td>
                    <td><button type="button" class="pill-status ${d.status}" data-acao="alternar" title="Clique para marcar como ${d.status === "pago" ? "pendente" : "pago"}" aria-label="${esc(d.descricao)}: ${STATUS[d.status].nome}. Clique para alterar">● ${STATUS[d.status].nome}</button></td>
                    <td><span class="d-acoes">
                        <button type="button" class="icone-btn" data-acao="editar" aria-label="Editar ${esc(d.descricao)}"><i data-lucide="pencil"></i></button>
                        <button type="button" class="icone-btn" data-acao="excluir" aria-label="Excluir ${esc(d.descricao)}"><i data-lucide="trash-2"></i></button>
                    </span></td></tr>`;
            })
            .join("");

        const vazio = $("#tabela-vazio");
        vazio.hidden = filtradas.length > 0;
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
                  .map((d) => `<li><div>${d.status === "pago" ? "Pago" : "Pendente"}: ${esc(d.descricao || "Despesa sem descrição")}<span>${fmtData(d.data)}</span></div><b>${moeda(d.valor)}</b></li>`)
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

    // ---------- Leitura e atualização da página ----------
    function fecharDialogos() {
        document.querySelectorAll(".dlg[open]").forEach((dialogo) => dialogo.close());
    }

    function falhaDeLeitura() {
        fecharDialogos();
        $("#erro-pagina").hidden = false;
        $("#vazio").hidden = true;
        $("#orc-conteudo").hidden = true;
        $("#btn-nova-despesa").disabled = true;
        $("#sel-evento").disabled = true;
    }

    function iniciar(primeiraLeitura = false) {
        if (!conferirSessao()) return false;
        try {
            const anterior = estado.eventoId;
            estado.eventos = ler(STORAGE_KEYS.EVENTOS).filter((e) => e?.usuarioId === usuarioLogado.id);
            // Verifica a coleção mesmo no estado vazio para não ocultar dados inválidos.
            ler(STORAGE_KEYS.DESPESAS);
            let selecionado = estado.eventoId;
            if (primeiraLeitura) {
                try { selecionado = buscarDados(CHAVE_EVENTO, null); } catch { selecionado = null; }
            }
            estado.eventoId = estado.eventos.some((e) => e.id === selecionado)
                ? selecionado : estado.eventos[0]?.id || null;
            if (estado.eventoId && !obterEventoDaConta(estado.eventoId, usuarioLogado.id)) {
                throw new Error("O evento salvo não pôde ser identificado com segurança.");
            }
            if (anterior !== estado.eventoId) fecharDialogos();
            const vazio = !estado.eventoId;
            $("#erro-pagina").hidden = true;
            $("#vazio").hidden = !vazio;
            $("#orc-conteudo").hidden = vazio;
            $("#btn-nova-despesa").disabled = vazio;
            $("#sel-evento").disabled = vazio;
            if (vazio) {
                $("#sel-evento").replaceChildren();
                return true;
            }
            renderTudo();
            return true;
        } catch {
            falhaDeLeitura();
            return false;
        }
    }

    // ---------- Diálogos ----------
    const dlg = $("#dlg-despesa");
    const dlgLimites = $("#dlg-limites");
    const dlgExcluir = $("#dlg-excluir");
    const focos = new WeakMap();

    function mostrarErro(seletor, texto) {
        const erro = $(seletor);
        erro.textContent = texto;
        erro.hidden = !texto;
    }

    function abrirDialogo(dialogo, foco) {
        focos.set(dialogo, document.activeElement);
        dialogo.dataset.eventoId = estado.eventoId;
        if (!dialogo.open) dialogo.showModal();
        document.body.classList.add("orc-modal-aberto");
        foco?.focus();
    }

    document.querySelectorAll(".dlg").forEach((dialogo) => {
        dialogo.addEventListener("close", () => {
            if (!document.querySelector(".dlg[open]")) document.body.classList.remove("orc-modal-aberto");
            const origem = focos.get(dialogo);
            if (origem?.isConnected && !origem.disabled) origem.focus();
            else if (!$("#btn-nova-despesa").disabled) $("#btn-nova-despesa").focus();
        });
    });
    document.querySelectorAll("[data-fechar]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

    // ---------- Filtros e seleção de evento ----------
    $("#filtro-cat").innerHTML += Object.entries(CATEGORIAS).map(([k, c]) => `<option value="${k}">${c.nome}</option>`).join("");
    $("#d-cat").innerHTML = Object.entries(CATEGORIAS).map(([k, c]) => `<option value="${k}">${c.nome}</option>`).join("");
    $("#btn-tentar-novamente").addEventListener("click", () => iniciar());

    $("#sel-evento").addEventListener("change", (e) => {
        fecharDialogos();
        estado.eventoId = e.target.value;
        if (!conferirEvento()) return;
        try { salvarDados(CHAVE_EVENTO, estado.eventoId); } catch {
            aviso("A seleção poderá precisar ser refeita no próximo acesso.");
        }
        iniciar();
    });
    $("#sel-resumo").addEventListener("change", (e) => { estado.resumo = e.target.value; iniciar(); });
    $("#sel-grafico").addEventListener("change", (e) => { estado.grafico = e.target.value; iniciar(); });
    $("#busca").addEventListener("input", (e) => { estado.busca = e.target.value; iniciar(); });
    $("#filtro-cat").addEventListener("change", (e) => { estado.categoria = e.target.value; iniciar(); });

    // ---------- Despesas ----------
    function abrirDespesa(id = null) {
        if (!conferirEvento()) return;
        try {
            const d = id ? despesas().find((x) => x.id === id) : null;
            if (id && !d) {
                iniciar();
                aviso("Essa despesa não está mais disponível.");
                return;
            }
            dlg.dataset.id = d ? d.id : "";
            $("#dlg-despesa-titulo").textContent = d ? "Editar despesa" : "Nova despesa";
            $("#d-item").value = d?.descricao || "";
            $("#d-cat").value = d?.categoria || "outros";
            $("#d-data").value = d && dataValida(d.data) ? d.data : iso(new Date());
            $("#d-valor").value = d ? d.valor : "";
            $("#d-status").value = d?.status || "pendente";
            mostrarErro("#d-erro", "");
            abrirDialogo(dlg, $("#d-item"));
        } catch {
            falhaDeLeitura();
        }
    }

    $("#btn-nova-despesa").addEventListener("click", () => abrirDespesa());

    $("#form-despesa").addEventListener("submit", (e) => {
        e.preventDefault();
        const valor = Number($("#d-valor").value);
        const dados = {
            descricao: $("#d-item").value.trim(),
            categoria: $("#d-cat").value,
            data: $("#d-data").value,
            valor: Math.round(valor * 100) / 100,
            status: $("#d-status").value,
        };
        const erro = !dados.descricao ? "Informe a descrição da despesa."
            : dados.descricao.length > 80 ? "Use até 80 caracteres na descrição."
            : !Object.hasOwn(CATEGORIAS, dados.categoria) ? "Selecione uma categoria válida."
            : !["pendente", "pago"].includes(dados.status) ? "Selecione uma situação válida."
            : !dataValida(dados.data) ? "Informe uma data válida."
            : !Number.isFinite(valor) || valor < 0.01 || valor > VALOR_MAXIMO ? "Informe um valor entre R$ 0,01 e R$ 1.000.000.000,00." : "";
        mostrarErro("#d-erro", erro);
        if (erro) return;

        const id = dlg.dataset.id;
        const eventoId = dlg.dataset.eventoId;
        const salvo = alterarDespesas((lista) => {
            if (id) {
                if (!lista.some((d) => d.id === id)) throw new Error("A despesa foi removida.");
                return lista.map((d) => d.id === id ? atualizarDespesa(d, dados) : d);
            }
            return [...lista, { id: gerarId(), eventoId, ...dados }];
        }, eventoId);
        if (!salvo) {
            mostrarErro("#d-erro", ERRO_GRAVACAO);
            return;
        }
        dlg.close();
        aviso("Despesa salva.");
    });

    $("#tabela").addEventListener("click", (e) => {
        const botao = e.target.closest("[data-acao]");
        const id = botao?.closest("tr")?.dataset.id;
        if (!botao || !id || !conferirEvento()) return;
        if (botao.dataset.acao === "editar") abrirDespesa(id);
        if (botao.dataset.acao === "alternar") {
            const salvo = alterarDespesas((lista) => {
                if (!lista.some((d) => d.id === id)) throw new Error("A despesa foi removida.");
                return lista.map((d) => d.id === id
                    ? atualizarDespesa(d, { status: d.status === "pago" ? "pendente" : "pago" }) : d);
            });
            if (salvo) aviso("Situação da despesa atualizada.");
        }
        if (botao.dataset.acao === "excluir") {
            try {
                const despesa = despesas().find((d) => d.id === id);
                if (!despesa) {
                    iniciar();
                    aviso("Essa despesa não está mais disponível.");
                    return;
                }
                dlgExcluir.dataset.id = id;
                $("#excluir-descricao").textContent = `Deseja excluir “${despesa.descricao || "Despesa sem descrição"}”?`;
                mostrarErro("#e-erro", "");
                abrirDialogo(dlgExcluir, dlgExcluir.querySelector("[data-fechar]"));
            } catch {
                falhaDeLeitura();
            }
        }
    });

    $("#form-excluir").addEventListener("submit", (e) => {
        e.preventDefault();
        const id = dlgExcluir.dataset.id;
        const salvo = alterarDespesas((lista) => {
            if (!lista.some((d) => d.id === id)) throw new Error("A despesa foi removida.");
            return lista.filter((d) => d.id !== id);
        }, dlgExcluir.dataset.eventoId);
        if (!salvo) {
            mostrarErro("#e-erro", ERRO_GRAVACAO);
            return;
        }
        dlgExcluir.close();
        aviso("Despesa excluída.");
    });

    // ---------- Limites por categoria ----------
    $("#btn-limites").addEventListener("click", () => {
        if (!conferirEvento() || !iniciar()) return;
        const lim = limites();
        $("#limites-campos").innerHTML = Object.entries(CATEGORIAS)
            .map(([k, c]) => `<label class="campo">${c.nome}<input type="number" min="0" max="${VALOR_MAXIMO}" step="0.01" inputmode="decimal" data-cat="${k}" value="${esc(lim[k] > 0 ? lim[k] : "")}" placeholder="Sem limite"></label>`)
            .join("");
        mostrarErro("#l-erro", "");
        abrirDialogo(dlgLimites, dlgLimites.querySelector("input"));
    });

    $("#form-limites").addEventListener("submit", (e) => {
        e.preventDefault();
        const novos = {};
        const campos = [...dlgLimites.querySelectorAll("[data-cat]")];
        const invalido = campos.find((campo) => campo.value !== "" &&
            (!Number.isFinite(Number(campo.value)) || Number(campo.value) < 0 || Number(campo.value) > VALOR_MAXIMO));
        if (invalido) {
            mostrarErro("#l-erro", "Informe limites entre R$ 0,00 e R$ 1.000.000.000,00 ou deixe o campo em branco.");
            invalido.focus();
            return;
        }
        campos.forEach((campo) => {
            const valor = Math.round(Number(campo.value) * 100) / 100;
            if (campo.value !== "" && valor > 0) novos[campo.dataset.cat] = valor;
        });
        const salvo = alterarEvento((ev) => ({ ...ev, orcamentoCategorias: novos }), dlgLimites.dataset.eventoId);
        if (!salvo) {
            mostrarErro("#l-erro", ERRO_GRAVACAO);
            return;
        }
        dlgLimites.close();
        aviso("Limites salvos.");
    });

    // Relê dados após alterações em outra aba e ao voltar para uma página em cache.
    window.addEventListener("storage", (e) => {
        if (e.key === null || [STORAGE_KEYS.EVENTOS, STORAGE_KEYS.DESPESAS, STORAGE_KEYS.SESSAO, STORAGE_KEYS.USUARIOS].includes(e.key)) iniciar();
    });
    window.addEventListener("pageshow", (e) => {
        if (e.persisted) {
            fecharDialogos();
            iniciar();
        }
    });

    $("#btn-logout")?.addEventListener("click", () => {
        try {
            removerDados(STORAGE_KEYS.SESSAO);
            window.location.href = "../index.html";
        } catch {
            aviso("Não foi possível sair da conta. Tente novamente.");
        }
    });

    iniciar(true);
})();
