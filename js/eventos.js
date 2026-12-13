// Funcionalidades da página Meus Eventos.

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
    nomeUsuario.textContent = obterNomeExibicao();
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
  // ELEMENTOS DA LISTAGEM
  // ==============================

  const listaEventos = document.querySelector("#lista-de-eventos");

  const estadoSemEventos = document.querySelector("#estado-sem-eventos");

  const quantidadeEventos = document.querySelector("#quantidade-eventos");

  // ==============================
  // ELEMENTOS DOS FILTROS
  // ==============================

  const buscaEventos = document.querySelector("#busca-eventos");

  const filtroStatus = document.querySelector("#filtro-status");

  const filtroCategoria = document.querySelector("#filtro-categoria");

  const filtroPeriodo = document.querySelector("#filtro-periodo");

  const estadoSemResultados = document.querySelector("#estado-sem-resultados");

  const btnLimparFiltros = document.querySelector("#btn-limpar-filtros");

  // ==============================
  // ELEMENTOS DA PAGINAÇÃO
  // ==============================

  const paginacaoEventos = document.querySelector("#eventos-paginacao");

  const paginacaoInfo = document.querySelector("#paginacao-info");

  const paginacaoBotoes = document.querySelector("#paginacao-botoes");

  const EVENTOS_POR_PAGINA = 6;

  let paginaAtualEventos = 1;

  // ==============================
  // FORMATAR DATA
  // ==============================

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

  // ==============================
  // FORMATAR STATUS
  // ==============================

  function obterTextoStatus(status) {
    const statusEventos = {
      planejando: "Planejando",

      "em-andamento": "Em andamento",

      concluido: "Concluído",
    };

    return statusEventos[status] || "Status não definido";
  }

  // ==============================
  // FORMATAR CATEGORIA
  // ==============================

  function obterTextoCategoria(categoria) {
    const categorias = {
      academico: "Acadêmico",

      social: "Social",

      corporativo: "Corporativo",

      cultural: "Cultural",

      outro: "Outro",
    };

    return categorias[categoria] || categoria || "Não informada";
  }

  // ==============================
  // FORMATAR VALOR MONETÁRIO
  // ==============================

  function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
      style: "currency",

      currency: "BRL",
    });
  }

  // ==============================
  // ESTILIZAR STATUS
  // ==============================

  function aplicarStatus(elemento, status) {
    elemento.className = "evento-card__status";

    elemento.textContent = obterTextoStatus(status);

    if (status === "em-andamento") {
      elemento.classList.add("evento-card__status--em-andamento");
    } else if (status === "concluido") {
      elemento.classList.add("evento-card__status--concluido");
    }
  }

  // ==============================
  // BUSCAR EVENTO DO USUÁRIO
  // ==============================

  function buscarEventoDoUsuario(id) {
    const todosEventos = buscarDados(STORAGE_KEYS.EVENTOS, []);

    return todosEventos.find((evento) => {
      return evento.id === id && evento.usuarioId === usuarioLogado.id;
    });
  }

  // ==============================
  // CRIAÇÃO DOS CARDS DE EVENTOS
  // ==============================

  function criarCardEvento(evento) {
    const card = document.createElement("article");

    card.className = "evento-card";

    card.dataset.id = evento.id;

    card.innerHTML = `
            <div class="evento-card__cabecalho">

                <div class="evento-card__icone">
                    <i data-lucide="calendar-days"
                       aria-hidden="true"></i>
                </div>

                <h3 class="evento-card__titulo"></h3>
						<div class="evento-card__opcoes">

								<button
										class="evento-card__menu"
										type="button"
										aria-label="Mais opções do evento"
										aria-expanded="false"
										data-acao="menu"
								>
										<i data-lucide="ellipsis" aria-hidden="true"></i>
								</button>

								<div class="evento-card__dropdown" hidden>

										<button type="button" data-acao="excluir">
												<i data-lucide="trash-2" aria-hidden="true"></i>
												Excluir evento
										</button>

								</div>

						</div>


            </div>

            <div class="evento-card__informacoes">

                <div class="evento-card__linha">

                    <span class="evento-card__detalhe evento-data">
                        <i data-lucide="calendar"
                           aria-hidden="true"></i>
                    </span>

                    <span class="evento-card__status"></span>

                </div>

                <span class="evento-card__detalhe evento-local">
                    <i data-lucide="map-pin"
                       aria-hidden="true"></i>
                </span>

            </div>

            <div class="evento-card__acoes">

                <button type="button" data-acao="editar">
                    <i data-lucide="pencil"></i>
                    Editar
                </button>

                <button type="button" data-acao="visualizar">
                    <i data-lucide="eye"></i>
                    Ver
                </button>

                <button type="button" data-acao="duplicar">
                    <i data-lucide="copy"></i>
                    Duplicar
                </button>

            </div>
        `;

    // Nome do evento

    card.querySelector(".evento-card__titulo").textContent =
      evento.nome || "Evento sem nome";

    // Data do evento

    card
      .querySelector(".evento-data")
      .append(document.createTextNode(formatarData(evento.data)));

    // Local do evento

    card
      .querySelector(".evento-local")
      .append(document.createTextNode(evento.local || "Local não definido"));

    // Status do evento

    const status = card.querySelector(".evento-card__status");

    aplicarStatus(status, evento.status);

    return card;
  }

  // ==============================
  // INDICADORES DE EVENTOS
  // ==============================

  function atualizarIndicadores(eventos) {
    const total = eventos.length;

    const emAndamento = eventos.filter((evento) => {
      return evento.status === "em-andamento";
    }).length;

    const concluidos = eventos.filter((evento) => {
      return evento.status === "concluido";
    }).length;

    document.querySelector("#total-eventos").textContent = total;

    document.querySelector("#eventos-andamento").textContent = emAndamento;

    document.querySelector("#eventos-concluidos").textContent = concluidos;
  }

  // ==============================
  // CARD CRIAR NOVO EVENTO
  // ==============================

  function criarCardNovoEvento() {
    const card = document.createElement("button");

    card.type = "button";

    card.className = "evento-card evento-card--novo";

    card.innerHTML = `
        <span class="evento-card--novo__icone">
            <i data-lucide="plus" aria-hidden="true"></i>
        </span>

        <strong>Criar novo evento</strong>

        <span class="evento-card--novo__descricao">
            Planeje um novo evento do zero
        </span>
    `;

    card.addEventListener("click", abrirModalEvento);

    return card;
  }

  // ==============================
  // NORMALIZAR TEXTO DA BUSCA
  // ==============================

  function normalizarTexto(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  // ==============================
  // FILTRAR POR PERÍODO
  // ==============================

  function verificarPeriodo(evento, periodo) {
    if (periodo === "todos") {
      return true;
    }

    if (!evento.data) {
      return false;
    }

    const hoje = new Date();

    hoje.setHours(0, 0, 0, 0);

    const dataEvento = new Date(`${evento.data}T00:00:00`);

    if (Number.isNaN(dataEvento.getTime())) {
      return false;
    }

    if (periodo === "hoje") {
      return dataEvento.getTime() === hoje.getTime();
    }

    if (periodo === "passados") {
      return dataEvento < hoje;
    }

    const dataLimite = new Date(hoje);

    if (periodo === "proximos-7") {
      dataLimite.setDate(dataLimite.getDate() + 7);
    } else if (periodo === "proximos-30") {
      dataLimite.setDate(dataLimite.getDate() + 30);
    } else {
      return false;
    }

    return dataEvento >= hoje && dataEvento <= dataLimite;
  }

  // ==============================
  // FILTRAR EVENTOS
  // ==============================

  function filtrarEventos(eventos) {
    const termo = normalizarTexto(buscaEventos.value);

    const status = filtroStatus.value;

    const categoria = filtroCategoria.value;

    const periodo = filtroPeriodo.value;

    return eventos.filter((evento) => {
      const correspondeBusca = [evento.nome, evento.local, evento.contato].some(
        (campo) => {
          return normalizarTexto(campo).includes(termo);
        },
      );

      const correspondeStatus = status === "todos" || evento.status === status;

      const correspondeCategoria =
        categoria === "todas" || evento.categoria === categoria;

      const correspondePeriodo = verificarPeriodo(evento, periodo);

      return (
        correspondeBusca &&
        correspondeStatus &&
        correspondeCategoria &&
        correspondePeriodo
      );
    });
  }

  // ==============================
  // LIMPAR FILTROS
  // ==============================

  function limparFiltros() {
    buscaEventos.value = "";

    filtroStatus.value = "todos";

    filtroCategoria.value = "todas";

    filtroPeriodo.value = "todos";

    paginaAtualEventos = 1;

    renderizarEventos();
  }

  // ==============================
  // CRIAR BOTÕES DA PAGINAÇÃO
  // ==============================

  function criarBotaoPaginacao(
    texto,
    pagina,
    desabilitado = false,
    icone = null,
  ) {
    const botao = document.createElement("button");

    botao.type = "button";

    botao.disabled = desabilitado;

    if (icone) {
      const elementoIcone = document.createElement("i");

      elementoIcone.dataset.lucide = icone;

      elementoIcone.setAttribute("aria-hidden", "true");

      botao.appendChild(elementoIcone);

      botao.setAttribute("aria-label", texto);
    } else {
      botao.textContent = texto;

      botao.setAttribute("aria-label", `Página ${pagina}`);

      if (pagina === paginaAtualEventos) {
        botao.setAttribute("aria-current", "page");
      }
    }

    botao.addEventListener("click", () => {
      paginaAtualEventos = pagina;

      renderizarEventos();
    });

    return botao;
  }

  // ==============================
  // RENDERIZAR PAGINAÇÃO
  // ==============================

  function renderizarPaginacao(totalEventos) {
    const totalPaginas = Math.max(
      1,
      Math.ceil(totalEventos / EVENTOS_POR_PAGINA),
    );

    paginacaoBotoes.replaceChildren();

    paginacaoEventos.hidden = totalEventos === 0;

    if (totalEventos === 0) {
      paginacaoInfo.textContent = "";

      return;
    }

    const inicio = (paginaAtualEventos - 1) * EVENTOS_POR_PAGINA + 1;

    const fim = Math.min(paginaAtualEventos * EVENTOS_POR_PAGINA, totalEventos);

    paginacaoInfo.textContent = `Mostrando ${inicio}–${fim} de ${totalEventos} eventos`;

    if (totalPaginas === 1) return;

    // Botão anterior

    paginacaoBotoes.appendChild(
      criarBotaoPaginacao(
        "Página anterior",
        paginaAtualEventos - 1,
        paginaAtualEventos === 1,
        "chevron-left",
      ),
    );

    // Botões numerados

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
      paginacaoBotoes.appendChild(criarBotaoPaginacao(String(pagina), pagina));
    }

    // Botão próximo

    paginacaoBotoes.appendChild(
      criarBotaoPaginacao(
        "Próxima página",
        paginaAtualEventos + 1,
        paginaAtualEventos === totalPaginas,
        "chevron-right",
      ),
    );
  }

  // ==============================
  // RENDERIZAR EVENTOS
  // ==============================

  function renderizarEventos() {
    const todosEventos = buscarDados(STORAGE_KEYS.EVENTOS, []);

    const eventosDoUsuario = todosEventos.filter(
      (evento) => evento.usuarioId === usuarioLogado.id,
    );

    // Atualizar indicadores gerais

    atualizarIndicadores(eventosDoUsuario);

    // Aplicar busca e filtros

    const eventosFiltrados = filtrarEventos(eventosDoUsuario);

    // Calcular quantidade de páginas

    const totalPaginas = Math.max(
      1,
      Math.ceil(eventosFiltrados.length / EVENTOS_POR_PAGINA),
    );

    // Evitar páginas inexistentes após exclusões

    paginaAtualEventos = Math.max(
      1,
      Math.min(paginaAtualEventos, totalPaginas),
    );

    // Selecionar eventos da página atual

    const inicio = (paginaAtualEventos - 1) * EVENTOS_POR_PAGINA;

    const fim = inicio + EVENTOS_POR_PAGINA;

    const eventosDaPagina = eventosFiltrados.slice(inicio, fim);

    // Limpar listagem anterior

    listaEventos.replaceChildren();

    // Atualizar quantidade de eventos

    if (quantidadeEventos) {
      quantidadeEventos.textContent =
        `${eventosFiltrados.length} de ` + `${eventosDoUsuario.length} eventos`;
    }

    // Atualizar estados vazios

    estadoSemEventos.hidden = eventosDoUsuario.length !== 0;

    estadoSemResultados.hidden = !(
      eventosDoUsuario.length > 0 && eventosFiltrados.length === 0
    );

    // Renderizar eventos da página atual

    eventosDaPagina.forEach((evento) => {
      listaEventos.appendChild(criarCardEvento(evento));
    });

    // Adicionar card de criação

    listaEventos.appendChild(criarCardNovoEvento());

    // Atualizar paginação

    renderizarPaginacao(eventosFiltrados.length);

    // Atualizar ícones

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  // ==============================
  // ELEMENTOS DO MODAL DE CADASTRO
  // ==============================

  const modalEvento = document.querySelector("#modal-evento");

  const formEvento = document.querySelector("#form-evento");

  const btnNovoEvento = document.querySelector("#btn-novo-evento");

  const btnFecharModal = document.querySelector("#btn-fechar-modal");

  const btnCancelarEvento = document.querySelector("#btn-cancelar-evento");

  const tituloModalEvento = document.querySelector("#titulo-modal-evento");

  const btnSalvarEvento = formEvento.querySelector('button[type="submit"]');

  let eventoEmEdicao = null;

  // ==============================
  // ABRIR MODAL DE CADASTRO
  // ==============================

  function abrirModalEvento() {
    eventoEmEdicao = null;

    formEvento.reset();

    tituloModalEvento.textContent = "Novo Evento";

    btnSalvarEvento.textContent = "Criar evento";

    modalEvento.showModal();
  }

  // ==============================
  // EDITAR EVENTO
  // ==============================

  function editarEvento(id) {
    const evento = buscarEventoDoUsuario(id);

    if (!evento) {
      alert("Evento não encontrado.");

      return;
    }

    eventoEmEdicao = evento.id;

    formEvento.reset();

    tituloModalEvento.textContent = "Editar Evento";

    btnSalvarEvento.textContent = "Salvar alterações";

    // Preencher os campos com os dados existentes

    formEvento.elements["nome"].value = evento.nome || "";

    formEvento.elements["descricao"].value = evento.descricao || "";

    formEvento.elements["data"].value = evento.data || "";

    formEvento.elements["local"].value = evento.local || "";

    formEvento.elements["categoria"].value = evento.categoria || "outro";

    formEvento.elements["contato"].value = evento.contato || "";

    formEvento.elements["convidados"].value = evento.convidados ?? 0;

    formEvento.elements["status"].value = evento.status || "planejando";

    formEvento.elements["orcamento"].value = evento.orcamento ?? 0;

    modalEvento.showModal();
  }

  // ==============================
  // FECHAR MODAL DE CADASTRO
  // ==============================

  function fecharModalEvento() {
    modalEvento.close();

    eventoEmEdicao = null;
  }

  // ==============================
  // BOTÕES DO MODAL DE CADASTRO
  // ==============================

  btnNovoEvento.addEventListener("click", abrirModalEvento);

  btnFecharModal.addEventListener("click", fecharModalEvento);

  btnCancelarEvento.addEventListener("click", fecharModalEvento);

  // ==============================
  // ELEMENTOS DO MODAL DE DETALHES
  // ==============================

  const modalDetalhesEvento = document.querySelector("#modal-detalhes-evento");

  const btnFecharDetalhes = document.querySelector("#btn-fechar-detalhes");

  const btnCancelarDetalhes = document.querySelector("#btn-cancelar-detalhes");

  const btnEditarDetalhes = document.querySelector("#btn-editar-detalhes");

  let eventoEmVisualizacao = null;

  // ==============================
  // VISUALIZAR EVENTO
  // ==============================

  function visualizarEvento(id) {
    const evento = buscarEventoDoUsuario(id);

    if (!evento) {
      alert("Evento não encontrado.");

      return;
    }

    eventoEmVisualizacao = evento.id;

    // Nome do evento

    document.querySelector("#detalhes-nome").textContent =
      evento.nome || "Evento sem nome";

    // Descrição

    document.querySelector("#detalhes-descricao").textContent =
      evento.descricao || "Nenhuma descrição informada.";

    // Data

    document.querySelector("#detalhes-data").textContent = formatarData(
      evento.data,
    );

    // Categoria

    document.querySelector("#detalhes-categoria").textContent =
      obterTextoCategoria(evento.categoria);

    // Local

    document.querySelector("#detalhes-local").textContent =
      evento.local || "Não informado";

    // Contato

    document.querySelector("#detalhes-contato").textContent =
      evento.contato || "Não informado";

    // Convidados

    document.querySelector("#detalhes-convidados").textContent =
      evento.convidados ?? 0;

    // Orçamento

    document.querySelector("#detalhes-orcamento").textContent = formatarMoeda(
      evento.orcamento,
    );

    // Status

    const status = document.querySelector("#detalhes-status");

    aplicarStatus(status, evento.status);

    // Abrir modal

    modalDetalhesEvento.showModal();
  }

  // ==============================
  // FECHAR MODAL DE DETALHES
  // ==============================

  function fecharModalDetalhes() {
    modalDetalhesEvento.close();

    eventoEmVisualizacao = null;
  }

  // ==============================
  // BOTÕES DO MODAL DE DETALHES
  // ==============================

  btnFecharDetalhes.addEventListener("click", fecharModalDetalhes);

  btnCancelarDetalhes.addEventListener("click", fecharModalDetalhes);

  btnEditarDetalhes.addEventListener("click", () => {
    const id = eventoEmVisualizacao;

    if (!id) return;

    fecharModalDetalhes();

    editarEvento(id);
  });

  // Limpar a referência ao fechar com Escape

  modalDetalhesEvento.addEventListener("close", () => {
    if (!modalDetalhesEvento.open) {
      eventoEmVisualizacao = null;
    }
  });

  // ==============================
  // DUPLICAR EVENTO
  // ==============================

  function duplicarEvento(id) {
    const evento = buscarEventoDoUsuario(id);

    if (!evento) {
      alert("Evento não encontrado.");

      return;
    }

    const nomeOriginal = evento.nome || "Evento";

    const novoEvento = {
      ...evento,

      id: gerarId(),

      usuarioId: usuarioLogado.id,

      nome: `${nomeOriginal.slice(0, 92)} (cópia)`,

      status: "planejando",
    };

    const todosEventos = buscarDados(STORAGE_KEYS.EVENTOS, []);

    todosEventos.push(novoEvento);

    try {
      salvarDados(STORAGE_KEYS.EVENTOS, todosEventos);
    } catch (erro) {
      console.error("Erro ao duplicar evento:", erro);

      alert("Não foi possível duplicar o evento.");

      return;
    }

    renderizarEventos();
  }

  // ==============================
  // MENU DE OPÇÕES DOS CARDS
  // ==============================

  function fecharMenusEventos() {
    listaEventos.querySelectorAll(".evento-card__dropdown").forEach((menu) => {
      menu.hidden = true;
    });

    listaEventos.querySelectorAll('[data-acao="menu"]').forEach((botao) => {
      botao.setAttribute("aria-expanded", "false");
    });
  }

  function alternarMenuEvento(card) {
    const menu = card.querySelector(".evento-card__dropdown");

    const botao = card.querySelector('[data-acao="menu"]');

    const deveAbrir = menu.hidden;

    fecharMenusEventos();

    menu.hidden = !deveAbrir;

    botao.setAttribute("aria-expanded", String(deveAbrir));
  }

  // Fechar menus ao clicar fora

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".evento-card__opcoes")) {
      fecharMenusEventos();
    }
  });

  // Fechar menus com Escape

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      fecharMenusEventos();
    }
  });

  // ==============================
  // ELEMENTOS DO MODAL DE EXCLUSÃO
  // ==============================

  const modalExcluirEvento = document.querySelector("#modal-excluir-evento");

  const nomeEventoExclusao = document.querySelector("#nome-evento-exclusao");

  const btnCancelarExclusao = document.querySelector("#btn-cancelar-exclusao");

  const btnConfirmarExclusao = document.querySelector(
    "#btn-confirmar-exclusao",
  );

  let eventoEmExclusao = null;

  // ==============================
  // CONFIRMAR EXCLUSÃO
  // ==============================

  function abrirModalExclusao(id) {
    const evento = buscarEventoDoUsuario(id);

    if (!evento) {
      alert("Evento não encontrado.");

      return;
    }

    eventoEmExclusao = evento.id;

    nomeEventoExclusao.textContent = evento.nome;

    fecharMenusEventos();

    modalExcluirEvento.showModal();
  }

  function fecharModalExclusao() {
    modalExcluirEvento.close();

    eventoEmExclusao = null;
  }

  // ==============================
  // EXCLUIR EVENTO
  // ==============================

  function excluirEvento(id) {
    const evento = buscarEventoDoUsuario(id);

    if (!evento) {
      alert("Evento não encontrado.");

      return;
    }

    const todosEventos = buscarDados(STORAGE_KEYS.EVENTOS, []);

    const todasTarefas = buscarDados(STORAGE_KEYS.TAREFAS, []);

    const todasDespesas = buscarDados(STORAGE_KEYS.DESPESAS, []);

    // Preservar todos os outros eventos

    const eventosAtualizados = todosEventos.filter(
      (item) => item.id !== id || item.usuarioId !== usuarioLogado.id,
    );

    // Remover somente tarefas do evento excluído

    const tarefasAtualizadas = todasTarefas.filter(
      (tarefa) => tarefa.eventoId !== id,
    );

    // Remover somente despesas do evento excluído

    const despesasAtualizadas = todasDespesas.filter(
      (despesa) => despesa.eventoId !== id,
    );

    // Guardar estado anterior para tentativa de recuperação

    const backups = [
      [STORAGE_KEYS.EVENTOS, todosEventos],
      [STORAGE_KEYS.TAREFAS, todasTarefas],
      [STORAGE_KEYS.DESPESAS, todasDespesas],
    ];

    const chavesAlteradas = [];

    try {
      salvarDados(STORAGE_KEYS.TAREFAS, tarefasAtualizadas);

      chavesAlteradas.push(STORAGE_KEYS.TAREFAS);

      salvarDados(STORAGE_KEYS.DESPESAS, despesasAtualizadas);

      chavesAlteradas.push(STORAGE_KEYS.DESPESAS);

      salvarDados(STORAGE_KEYS.EVENTOS, eventosAtualizados);

      chavesAlteradas.push(STORAGE_KEYS.EVENTOS);
    } catch (erro) {
      console.error("Erro ao excluir evento:", erro);

      // Tentar restaurar os dados em caso de falha

      for (const [chave, dados] of backups) {
        if (!chavesAlteradas.includes(chave)) continue;

        try {
          salvarDados(chave, dados);
        } catch (erroRestauracao) {
          console.error("Erro ao restaurar dados:", erroRestauracao);
        }
      }

      alert(
        "Não foi possível concluir a exclusão. " +
          "Verifique os dados antes de tentar novamente.",
      );

      return;
    }

    fecharModalExclusao();

    renderizarEventos();
  }

  // ==============================
  // BOTÕES DO MODAL DE EXCLUSÃO
  // ==============================

  btnCancelarExclusao.addEventListener("click", fecharModalExclusao);

  btnConfirmarExclusao.addEventListener("click", () => {
    if (!eventoEmExclusao) return;

    excluirEvento(eventoEmExclusao);
  });

  modalExcluirEvento.addEventListener("close", () => {
    if (!modalExcluirEvento.open) {
      eventoEmExclusao = null;
    }
  });

  // ==============================
  // AÇÕES DOS CARDS
  // ==============================

  listaEventos.addEventListener("click", (event) => {
    const botao = event.target.closest("button[data-acao]");

    if (!botao || botao.disabled) return;

    const card = botao.closest(".evento-card");

    if (!card) return;

    const id = card.dataset.id;

    const acao = botao.dataset.acao;

    if (acao === "editar") {
      fecharMenusEventos();

      editarEvento(id);
    } else if (acao === "visualizar") {
      fecharMenusEventos();

      visualizarEvento(id);
    } else if (acao === "duplicar") {
      fecharMenusEventos();

      duplicarEvento(id);
    } else if (acao === "menu") {
      alternarMenuEvento(card);
    } else if (acao === "excluir") {
      abrirModalExclusao(id);
    }
  });

  // ==============================
  // CADASTRAR E ATUALIZAR EVENTOS
  // ==============================

  formEvento.addEventListener("submit", (event) => {
    event.preventDefault();

    const dados = new FormData(formEvento);

    const nome = dados.get("nome").trim();

    if (!nome) {
      alert("Informe o nome do evento.");

      return;
    }

    const dadosEvento = {
      nome: nome,

      descricao: dados.get("descricao").trim(),

      data: dados.get("data"),

      local: dados.get("local").trim(),

      categoria: dados.get("categoria"),

      contato: dados.get("contato").trim(),

      convidados: Number(dados.get("convidados")),

      status: dados.get("status"),

      orcamento: Number(dados.get("orcamento")),
    };

    const todosEventos = buscarDados(STORAGE_KEYS.EVENTOS, []);

    if (eventoEmEdicao !== null) {
      // Atualizar evento existente

      const indice = todosEventos.findIndex((evento) => {
        return (
          evento.id === eventoEmEdicao && evento.usuarioId === usuarioLogado.id
        );
      });

      if (indice === -1) {
        alert("Evento não encontrado.");

        return;
      }

      todosEventos[indice] = {
        ...todosEventos[indice],

        ...dadosEvento,
      };
    } else {
      // Cadastrar novo evento

      const novoEvento = {
        id: gerarId(),

        usuarioId: usuarioLogado.id,

        ...dadosEvento,
      };

      todosEventos.push(novoEvento);
    }

    try {
      salvarDados(STORAGE_KEYS.EVENTOS, todosEventos);
    } catch (erro) {
      console.error("Erro ao salvar evento:", erro);

      alert("Não foi possível salvar o evento.");

      return;
    }

    eventoEmEdicao = null;

    formEvento.reset();

    fecharModalEvento();

    renderizarEventos();
  });

  // ==============================
  // EVENTOS DA BUSCA E DOS FILTROS
  // ==============================

  function atualizarFiltros() {
    paginaAtualEventos = 1;

    renderizarEventos();
  }

  buscaEventos.addEventListener("input", atualizarFiltros);

  filtroStatus.addEventListener("change", atualizarFiltros);

  filtroCategoria.addEventListener("change", atualizarFiltros);

  filtroPeriodo.addEventListener("change", atualizarFiltros);

  btnLimparFiltros.addEventListener("click", limparFiltros);

  // ==============================
  // INICIALIZAÇÃO DA PÁGINA
  // ==============================

  renderizarEventos();
}
