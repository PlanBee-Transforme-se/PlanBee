// Funcionalidades iniciais da página Meus Eventos.

// ==============================
// SESSÃO DO USUÁRIO
// ==============================

function obterUsuarioLogado() {
    const sessao = buscarDados(STORAGE_KEYS.SESSAO, null);

    if (!sessao || !sessao.usuarioId) {
        window.location.href = "../index.html";
        return null;
    }

    const usuarios = buscarDados(STORAGE_KEYS.USUARIOS, []);

    const usuario = usuarios.find((item) => {
        return item.id === sessao.usuarioId;
    });

    if (!usuario) {
        removerDados(STORAGE_KEYS.SESSAO);
        window.location.href = "../index.html";
        return null;
    }

    return usuario;
}

const usuarioLogado = obterUsuarioLogado();

// Interrompe a execução se não houver uma sessão válida.
if (usuarioLogado) {
    const nomeUsuario = document.querySelector("#nome-usuario");

    if (nomeUsuario) {
        nomeUsuario.textContent = usuarioLogado.nome;
    }

    // ==============================
    // ENCERRAR SESSÃO
    // ==============================

    const btnLogout = document.querySelector("#btn-logout");

    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            removerDados(STORAGE_KEYS.SESSAO);
            window.location.href = "../index.html";
        });
    }

    // ==============================
    // LISTAR EVENTOS DO USUÁRIO
    // ==============================

    const listaEventos = document.querySelector("#lista-de-eventos");
    const estadoSemEventos = document.querySelector("#estado-sem-eventos");
    const quantidadeEventos = document.querySelector("#quantidade-eventos");

    function formatarData(data) {
        if (!data) {
            return "Data não definida";
        }

        const dataEvento = new Date(`${data}T00:00:00`);

        if (Number.isNaN(dataEvento.getTime())) {
            return "Data não definida";
        }

        return dataEvento.toLocaleDateString("pt-BR");
    }

    function obterTextoStatus(status) {
        const statusEventos = {
            planejando: "Planejando",
            "em-andamento": "Em andamento",
            concluido: "Concluído"
        };

        return statusEventos[status] || "Status não definido";
    }

    function criarCardEvento(evento) {
        const card = document.createElement("article");
        card.className = "evento-card";

        const icone = document.createElement("div");
        icone.className = "evento-card__icone";
        icone.innerHTML = '<i data-lucide="calendar-days" aria-hidden="true"></i>';

        const conteudo = document.createElement("div");
        conteudo.className = "evento-card__conteudo";

        const titulo = document.createElement("h3");
        titulo.className = "evento-card__titulo";
        titulo.textContent = evento.nome || "Evento sem nome";

        const detalhes = document.createElement("div");
        detalhes.className = "evento-card__detalhes";

        const data = document.createElement("span");
        data.className = "evento-card__detalhe";
        data.innerHTML = '<i data-lucide="calendar" aria-hidden="true"></i>';
        data.append(document.createTextNode(formatarData(evento.data)));

        const local = document.createElement("span");
        local.className = "evento-card__detalhe";
        local.innerHTML = '<i data-lucide="map-pin" aria-hidden="true"></i>';
        local.append(
            document.createTextNode(evento.local || "Local não definido")
        );

        const status = document.createElement("span");
        status.className = "evento-card__status";

        if (evento.status === "em-andamento") {
            status.classList.add("evento-card__status--em-andamento");
        } else if (evento.status === "concluido") {
            status.classList.add("evento-card__status--concluido");
        }

        status.textContent = obterTextoStatus(evento.status);

        detalhes.append(data, local);
        conteudo.append(titulo, detalhes);
        card.append(icone, conteudo, status);

        return card;
    }

    function renderizarEventos() {
        const todosEventos = buscarDados(STORAGE_KEYS.EVENTOS, []);

        const eventosDoUsuario = todosEventos.filter((evento) => {
            return evento.usuarioId === usuarioLogado.id;
        });

        listaEventos.replaceChildren();

        if (quantidadeEventos) {
            const quantidade = eventosDoUsuario.length;
            quantidadeEventos.textContent =
                quantidade === 1
                    ? "1 evento cadastrado"
                    : `${quantidade} eventos cadastrados`;
        }

        if (eventosDoUsuario.length === 0) {
            estadoSemEventos.hidden = false;
            return;
        }

        estadoSemEventos.hidden = true;

        eventosDoUsuario.forEach((evento) => {
            listaEventos.appendChild(criarCardEvento(evento));
        });

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }
    }

    renderizarEventos();
}
