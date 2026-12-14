// Indicadores e resumo do painel.

// ==============================
// GERENCIAMENTO DA SESSÃO
// ==============================

// Buscar a sessão atual

const sessao = buscarDados(STORAGE_KEYS.SESSAO, null);

// Verificar se existe uma sessão

if (!sessao || !sessao.usuarioId) {
  window.location.href = "../index.html";
} else {
  // Buscar os usuários cadastrados

  const usuarios = buscarDados(STORAGE_KEYS.USUARIOS, []);

  // Encontrar o usuário da sessão atual

  const usuarioLogado = usuarios.find((usuario) => {
    return usuario.id === sessao.usuarioId;
  });

  // Verificar se o usuário ainda existe

  if (!usuarioLogado) {
    removerDados(STORAGE_KEYS.SESSAO);

    window.location.href = "../index.html";
  } else {
    // ==============================
    // IDENTIFICAÇÃO DO USUÁRIO
    // ==============================

    const nomeUsuario = document.querySelector("#nome-usuario");

    if (nomeUsuario) {
      nomeUsuario.textContent = obterNomeExibicao();
    }

    const saudacaoUsuario = document.querySelector("#saudacao-usuario");

    if (saudacaoUsuario) {
      saudacaoUsuario.textContent = `Olá, ${obterNomeExibicao()}!`;
    }

    // ==============================
    // LOGOUT
    // ==============================

    const btnLogout = document.querySelector("#btn-logout");

    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        removerDados(STORAGE_KEYS.SESSAO);

        window.location.href = "../index.html";
      });
    }

    // ==============================
    // BUSCAR DADOS DO USUÁRIO
    // ==============================

    // Recuperar os dados armazenados

    const eventosArmazenados = buscarDados(STORAGE_KEYS.EVENTOS, []);

    const tarefasArmazenadas = lerListaDoArmazenamento(STORAGE_KEYS.TAREFAS)
      .filter((tarefa) => tarefa && typeof tarefa === "object")
      .map((tarefa) => ({ ...tarefa, status: normalizarStatusTarefa(tarefa.status) }));

    // Filtrar somente os eventos do usuário logado

    let eventosUsuario = eventosArmazenados.filter((evento) => {
      return evento.usuarioId === usuarioLogado.id;
    });

    // ==============================
    // FILTRO DE ORÇAMENTO
    // ==============================

    // Selecionar o filtro de eventos

    const filtroOrcamento = document.querySelector("#filtro-orcamento");

    // Preencher o filtro com os eventos do usuário

    if (filtroOrcamento) {
      eventosUsuario.forEach((evento) => {
        const opcao = document.createElement("option");

        opcao.value = evento.id;

        opcao.textContent = evento.nome;

        filtroOrcamento.appendChild(opcao);
      });
    }

    // Recuperar os IDs dos eventos encontrados

    let idsEventosUsuario = eventosUsuario.map((evento) => {
      return evento.id;
    });

    // Filtrar as tarefas pertencentes aos eventos do usuário

    let tarefasUsuario = tarefasArmazenadas.filter((tarefa) => {
      return idsEventosUsuario.includes(tarefa.eventoId);
    });

    // Contar somente as tarefas pendentes

    const tarefasPendentes = tarefasUsuario.filter((tarefa) => {
      return tarefa.status === "pendente";
    });

    // ==============================
    // BUSCAR E FILTRAR DESPESAS
    // ==============================

    // Recuperar todas as despesas armazenadas

    const despesasArmazenadas = buscarDados(STORAGE_KEYS.DESPESAS, []);

    // Filtrar despesas dos eventos do usuário logado

    let despesasUsuario = despesasArmazenadas.filter((despesa) => {
      return idsEventosUsuario.includes(despesa.eventoId);
    });

    // Separar despesas pagas e pendentes

    // ==============================
    // FUNÇÃO PARA CALCULAR ORÇAMENTO
    // ==============================

    function calcularOrcamento(eventos, despesas) {
      // Separar despesas por status

      const despesasPagas = despesas.filter((despesa) => {
        return despesa.status === "pago";
      });

      const despesasPendentes = despesas.filter((despesa) => {
        return despesa.status === "pendente";
      });

      // Calcular orçamento previsto

      const totalOrcamento = eventos.reduce((total, evento) => {
        return total + (Number(evento.orcamento) || 0);
      }, 0);

      // Calcular despesas pagas

      const totalPago = despesasPagas.reduce((total, despesa) => {
        return total + (Number(despesa.valor) || 0);
      }, 0);

      // Calcular despesas pendentes

      const totalPendente = despesasPendentes.reduce((total, despesa) => {
        return total + (Number(despesa.valor) || 0);
      }, 0);

      // Calcular orçamento disponível

      const totalDisponivel = Math.max(
        totalOrcamento - totalPago - totalPendente,
        0,
      );

      // Calcular percentual disponível

      const percentualDisponivel =
        totalOrcamento > 0 ? (totalDisponivel / totalOrcamento) * 100 : 0;

      // Calcular proporções do gráfico

      const totalDistribuido = totalPago + totalPendente + totalDisponivel;

      const percentualPago =
        totalDistribuido > 0 ? (totalPago / totalDistribuido) * 100 : 0;

      const percentualPendente =
        totalDistribuido > 0 ? (totalPendente / totalDistribuido) * 100 : 0;

      // Retornar os resultados

      return {
        totalOrcamento,
        totalPago,
        totalPendente,
        totalDisponivel,
        percentualDisponivel,
        percentualPago,
        percentualPendente,
      };
    }

    // ==============================
    // CALCULAR ORÇAMENTO GERAL
    // ==============================

    let orcamentoGeral = calcularOrcamento(eventosUsuario, despesasUsuario);

    const { totalOrcamento, percentualDisponivel } = orcamentoGeral;
    // ==============================
    // ATUALIZAR INDICADORES
    // ==============================

    const totalEventos = document.querySelector("#total-eventos");

    const totalTarefasPendentes = document.querySelector("#tarefas-pendentes");

    const orcamentoPrevisto = document.querySelector("#orcamento-previsto");

    const orcamentoDisponivel = document.querySelector("#orcamento-disponivel");

    const valorTotalOrcamento = document.querySelector(
      "#valor-total-orcamento",
    );

    const valorPago = document.querySelector("#valor-pago");

    const valorPendente = document.querySelector("#valor-pendente");

    const valorDisponivel = document.querySelector("#valor-disponivel");

    const graficoOrcamento = document.querySelector("#grafico-orcamento");

    if (totalEventos) {
      totalEventos.textContent = String(eventosUsuario.length).padStart(2, "0");
    }

    if (totalTarefasPendentes) {
      totalTarefasPendentes.textContent = String(
        tarefasPendentes.length,
      ).padStart(2, "0");
    }

    // Formatar valores como moeda brasileira

    const formatarMoeda = (valor) => {
      return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
    };

    // Atualizar valores financeiros

    if (orcamentoPrevisto) {
      orcamentoPrevisto.textContent = formatarMoeda(totalOrcamento);
    }

    if (orcamentoDisponivel) {
      orcamentoDisponivel.textContent = `${Math.round(percentualDisponivel)}%`;
    }

    // ==============================
    // ATUALIZAR RESUMO DO ORÇAMENTO
    // ==============================

    function atualizarResumoOrcamento(orcamento) {
      if (valorTotalOrcamento) {
        valorTotalOrcamento.textContent = formatarMoeda(
          orcamento.totalOrcamento,
        );
      }

      if (valorPago) {
        valorPago.textContent = formatarMoeda(orcamento.totalPago);
      }

      if (valorPendente) {
        valorPendente.textContent = formatarMoeda(orcamento.totalPendente);
      }

      if (valorDisponivel) {
        valorDisponivel.textContent = formatarMoeda(orcamento.totalDisponivel);
      }

      // Atualizar o gráfico circular

      if (graficoOrcamento) {
        graficoOrcamento.style.setProperty(
          "--orcamento-pago",
          `${orcamento.percentualPago}%`,
        );

        graficoOrcamento.style.setProperty(
          "--orcamento-pendente",
          `${orcamento.percentualPendente}%`,
        );
      }
    }

    // Exibir o orçamento geral ao carregar a página

    atualizarResumoOrcamento(orcamentoGeral);

    // ==============================
    // ALTERAÇÃO DO FILTRO DE ORÇAMENTO
    // ==============================

    if (filtroOrcamento) {
      filtroOrcamento.addEventListener("change", () => {
        const eventoSelecionado = filtroOrcamento.value;

        // Exibir todos os eventos

        if (eventoSelecionado === "todos") {
          atualizarResumoOrcamento(orcamentoGeral);

          return;
        }

        // Filtrar o evento selecionado

        const eventosFiltrados = eventosUsuario.filter((evento) => {
          return evento.id === eventoSelecionado;
        });

        // Filtrar as despesas do evento

        const despesasFiltradas = despesasUsuario.filter((despesa) => {
          return despesa.eventoId === eventoSelecionado;
        });

        // Calcular o orçamento do evento selecionado

        const orcamentoFiltrado = calcularOrcamento(
          eventosFiltrados,
          despesasFiltradas,
        );

        // Atualizar o painel

        atualizarResumoOrcamento(orcamentoFiltrado);
      });
    }
    // ==============================
    // PRÓXIMAS TAREFAS
    // ==============================

    // Filtrar tarefas não concluídas e com prazo

    function obterProximasTarefas(tarefas) {
      return tarefas
        .filter((tarefa) => {
          return tarefa.status !== "concluido" && tarefa.prazo;
        })
        .sort((a, b) => {
          return a.prazo.localeCompare(b.prazo);
        })
        .slice(0, 4);
    }

    // Selecionar os elementos do HTML

    const listaProximasTarefas = document.querySelector(
      "#lista-proximas-tarefas",
    );

    const estadoSemTarefas = document.querySelector("#estado-sem-tarefas");

    // ==============================
    // FORMATAR PRAZO DA TAREFA
    // ==============================

    function formatarPrazo(prazo) {
      const dataPrazo = new Date(prazo + "T00:00:00");

      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const amanha = new Date(hoje);
      amanha.setDate(amanha.getDate() + 1);

      if (dataPrazo.getTime() === hoje.getTime()) {
        return "Hoje";
      }

      if (dataPrazo.getTime() === amanha.getTime()) {
        return "Amanhã";
      }

      return dataPrazo.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
      });
    }

    // ==============================
    // RENDERIZAR PRÓXIMAS TAREFAS
    // ==============================

    function renderizarProximasTarefas(tarefas) {
      if (!listaProximasTarefas) {
        return;
      }

      // Limpar a lista antes de renderizar

      listaProximasTarefas.replaceChildren();

      // Percorrer as tarefas

      tarefas.forEach((tarefa) => {
        // Criar o item da lista

        const item = document.createElement("li");

        // Criar o checkbox

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.dataset.id = tarefa.id;

        checkbox.addEventListener("change", () => {
          if (checkbox.checked) {
            if (!concluirTarefa(tarefa.id)) checkbox.checked = false;
          }
        });

        checkbox.setAttribute(
          "aria-label",
          `Concluir tarefa: ${tarefa.titulo}`,
        );

        // Criar o título da tarefa

        const titulo = document.createElement("span");

        titulo.classList.add("task-title");
        titulo.textContent = tarefa.titulo;

        // Criar a etiqueta do prazo

        const prazo = document.createElement("span");

        prazo.classList.add("task-date");
        prazo.textContent = formatarPrazo(tarefa.prazo);

        // Montar o item

        item.appendChild(checkbox);
        item.appendChild(titulo);
        item.appendChild(prazo);

        // Adicionar à lista

        listaProximasTarefas.appendChild(item);
      });

      // Atualizar o estado vazio

      if (estadoSemTarefas) {
        estadoSemTarefas.classList.toggle("is-visible", tarefas.length === 0);
      }
    }

    // ==============================
    // CONCLUIR TAREFA
    // ==============================

    function concluirTarefa(tarefaId) {
      try {
        // Confere os dados atuais, inclusive se outra aba removeu o evento.
        const tarefaSelecionada = lerListaDoArmazenamento(STORAGE_KEYS.TAREFAS)
          .find((tarefa) => tarefa?.id === tarefaId &&
            obterEventoDaConta(tarefa.eventoId, usuarioLogado.id));
        if (!tarefaSelecionada) throw new Error("Tarefa indisponível.");

        const salvo = alterarRegistrosDoEvento(
          STORAGE_KEYS.TAREFAS,
          tarefaSelecionada.eventoId,
          usuarioLogado.id,
          (tarefas) => {
            if (!tarefas.some((tarefa) => tarefa.id === tarefaId)) {
              throw new Error("Tarefa não encontrada.");
            }
            return tarefas.map((tarefa) => tarefa.id === tarefaId
              ? { ...tarefa, status: "concluido" } : tarefa);
          },
        );
        if (!salvo) throw new Error("A alteração não foi salva.");
        atualizarPainel();
        return true;
      } catch {
        alert("Não foi possível concluir a tarefa. Verifique se o evento ainda existe e tente novamente.");
        return false;
      }
    }

    // Renderizar as tarefas ao carregar a página

    renderizarProximasTarefas(obterProximasTarefas(tarefasUsuario));

    // ==============================
    // MEUS EVENTOS
    // ==============================

    // Selecionar os elementos do HTML

    const listaMeusEventos = document.querySelector("#lista-meus-eventos");

    const estadoSemEventos = document.querySelector("#estado-sem-eventos");

    // Formatar a data do evento

    function formatarDataEvento(data) {
      if (!data) {
        return "Data não definida";
      }

      const dataEvento = new Date(data + "T00:00:00");

      return dataEvento.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }

    // Identificar o status do evento

    function formatarStatusEvento(status) {
      const statusEventos = {
        planejando: "Em planejamento",
        "em-andamento": "Em andamento",
        concluido: "Concluído",
      };

      return statusEventos[status] || "Status não definido";
    }

    // ==============================
    // RENDERIZAR MEUS EVENTOS
    // ==============================

    function renderizarMeusEventos(eventos) {
      if (!listaMeusEventos) {
        return;
      }

      // Limpar a lista

      listaMeusEventos.replaceChildren();

      // Limitar a exibição a três eventos

      const eventosExibidos = eventos.slice(0, 3);

      eventosExibidos.forEach((evento) => {
        // Criar o card

        const card = document.createElement("article");

        card.classList.add("event-card");

        // Criar o container do ícone

        const icone = document.createElement("div");

        icone.classList.add("event-card__icon");

        const calendario = document.createElement("i");

        calendario.setAttribute("data-lucide", "calendar-days");

        icone.appendChild(calendario);

        // Criar o container das informações

        const informacoes = document.createElement("div");

        informacoes.classList.add("event-card__info");

        // Nome do evento

        const nome = document.createElement("strong");

        nome.classList.add("event-card__name");
        nome.textContent = evento.nome;

        // Data do evento

        const data = document.createElement("span");

        data.classList.add("event-card__date");
        data.textContent = formatarDataEvento(evento.data);

        // Status do evento

        const status = document.createElement("span");

        status.classList.add("event-card__status");

        status.textContent = formatarStatusEvento(evento.status);

        // Aplicar a cor correspondente ao status

        if (evento.status === "em-andamento") {
          status.classList.add("event-card__status--em-andamento");
        }

        if (evento.status === "concluido") {
          status.classList.add("event-card__status--concluido");
        }

        // Montar as informações

        informacoes.appendChild(nome);
        informacoes.appendChild(data);
        informacoes.appendChild(status);

        // Montar o card

        card.appendChild(icone);
        card.appendChild(informacoes);

        // Adicionar o card à lista

        listaMeusEventos.appendChild(card);
      });

      // Atualizar o estado vazio

      if (estadoSemEventos) {
        estadoSemEventos.classList.toggle(
          "is-visible",
          eventosExibidos.length === 0,
        );
      }

      // Atualizar os ícones Lucide

      if (typeof lucide !== "undefined") {
        lucide.createIcons();
      }
    }

    // Renderizar os eventos do usuário logado

    renderizarMeusEventos(eventosUsuario);

    // Mantém o painel alinhado a Planejamento, Orçamento e Eventos abertos
    // em outras abas, preservando a seleção do resumo financeiro.
    function atualizarPainel() {
      if (!obterUsuarioDaSessao(usuarioLogado.id)) {
        window.location.replace("../index.html");
        return;
      }
      try {
        const eventos = lerListaDoArmazenamento(STORAGE_KEYS.EVENTOS);
        const tarefas = lerListaDoArmazenamento(STORAGE_KEYS.TAREFAS);
        const despesas = lerListaDoArmazenamento(STORAGE_KEYS.DESPESAS);
        eventosUsuario = eventos.filter((evento) => evento?.usuarioId === usuarioLogado.id);
        idsEventosUsuario = eventosUsuario.map((evento) => evento.id);
        tarefasUsuario = tarefas.filter((tarefa) => idsEventosUsuario.includes(tarefa?.eventoId))
          .map((tarefa) => ({ ...tarefa, status: normalizarStatusTarefa(tarefa.status) }));
        despesasUsuario = despesas.filter((despesa) => idsEventosUsuario.includes(despesa?.eventoId));
        orcamentoGeral = calcularOrcamento(eventosUsuario, despesasUsuario);

        if (totalEventos) totalEventos.textContent = String(eventosUsuario.length).padStart(2, "0");
        if (totalTarefasPendentes) {
          totalTarefasPendentes.textContent = String(tarefasUsuario.filter(
            (tarefa) => tarefa.status === "pendente",
          ).length).padStart(2, "0");
        }
        if (orcamentoPrevisto) orcamentoPrevisto.textContent = formatarMoeda(orcamentoGeral.totalOrcamento);
        if (orcamentoDisponivel) orcamentoDisponivel.textContent = `${Math.round(orcamentoGeral.percentualDisponivel)}%`;

        let selecionado = filtroOrcamento?.value || "todos";
        if (!idsEventosUsuario.includes(selecionado)) selecionado = "todos";
        if (filtroOrcamento) {
          const todos = document.createElement("option");
          todos.value = "todos";
          todos.textContent = "Todos os eventos";
          filtroOrcamento.replaceChildren(todos);
          eventosUsuario.forEach((evento) => {
            const opcao = document.createElement("option");
            opcao.value = evento.id;
            opcao.textContent = evento.nome;
            filtroOrcamento.appendChild(opcao);
          });
          filtroOrcamento.value = selecionado;
        }
        atualizarResumoOrcamento(selecionado === "todos" ? orcamentoGeral : calcularOrcamento(
          eventosUsuario.filter((evento) => evento.id === selecionado),
          despesasUsuario.filter((despesa) => despesa.eventoId === selecionado),
        ));
        renderizarProximasTarefas(obterProximasTarefas(tarefasUsuario));
        renderizarMeusEventos(eventosUsuario);
      } catch {
        alert("Não foi possível atualizar o painel. Verifique os dados salvos e tente novamente.");
      }
    }

    window.addEventListener("storage", (event) => {
      if (event.key === null || [STORAGE_KEYS.EVENTOS, STORAGE_KEYS.TAREFAS, STORAGE_KEYS.DESPESAS].includes(event.key)) {
        atualizarPainel();
      }
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) atualizarPainel();
    });
  }
}
