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
      nomeUsuario.textContent = usuarioLogado.nome;
    }

    const saudacaoUsuario = document.querySelector("#saudacao-usuario");

    if (saudacaoUsuario) {
      saudacaoUsuario.textContent = `Olá, ${usuarioLogado.nome}!`;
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

    const tarefasArmazenadas = buscarDados(STORAGE_KEYS.TAREFAS, []);

    // Filtrar somente os eventos do usuário logado

    const eventosUsuario = eventosArmazenados.filter((evento) => {
      return evento.usuarioId === usuarioLogado.id;
    });

    // Recuperar os IDs dos eventos encontrados

    const idsEventosUsuario = eventosUsuario.map((evento) => {
      return evento.id;
    });

    // Filtrar as tarefas pertencentes aos eventos do usuário

    const tarefasUsuario = tarefasArmazenadas.filter((tarefa) => {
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

    const despesasUsuario = despesasArmazenadas.filter((despesa) => {
      return idsEventosUsuario.includes(despesa.eventoId);
    });

    // Separar despesas pagas e pendentes

    const despesasPagas = despesasUsuario.filter((despesa) => {
      return despesa.status === "pago";
    });

    const despesasPendentesFinanceiras = despesasUsuario.filter((despesa) => {
      return despesa.status === "pendente";
    });

    // ==============================
    // CALCULAR ORÇAMENTO
    // ==============================

    // Somar o orçamento previsto de todos os eventos

    const totalOrcamento = eventosUsuario.reduce((total, evento) => {
      return total + (Number(evento.orcamento) || 0);
    }, 0);

    // Somar despesas pagas

    const totalPago = despesasPagas.reduce((total, despesa) => {
      return total + (Number(despesa.valor) || 0);
    }, 0);

    // Somar despesas pendentes

    const totalPendente = despesasPendentesFinanceiras.reduce(
      (total, despesa) => {
        return total + (Number(despesa.valor) || 0);
      },
      0,
    );

    // Calcular o orçamento disponível

    const totalDisponivel = Math.max(
      totalOrcamento - totalPago - totalPendente,
      0,
    );

    // Calcular percentual disponível

    const percentualDisponivel =
      totalOrcamento > 0 ? (totalDisponivel / totalOrcamento) * 100 : 0;

    // ==============================
    // CALCULAR PROPORÇÕES DO GRÁFICO
    // ==============================

    // Somar os valores que serão representados no gráfico

    const totalDistribuido = totalPago + totalPendente + totalDisponivel;

    // Calcular proporção de cada categoria

    const percentualPago =
      totalDistribuido > 0 ? (totalPago / totalDistribuido) * 100 : 0;

    const percentualPendente =
      totalDistribuido > 0 ? (totalPendente / totalDistribuido) * 100 : 0;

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

    if (valorTotalOrcamento) {
      valorTotalOrcamento.textContent = formatarMoeda(totalOrcamento);
    }

    if (valorPago) {
      valorPago.textContent = formatarMoeda(totalPago);
    }

    if (valorPendente) {
      valorPendente.textContent = formatarMoeda(totalPendente);
    }

    if (valorDisponivel) {
      valorDisponivel.textContent = formatarMoeda(totalDisponivel);
    }

    // Atualizar o gráfico circular

    if (graficoOrcamento) {
      graficoOrcamento.style.setProperty(
        "--orcamento-pago",
        `${percentualPago}%`,
      );

      graficoOrcamento.style.setProperty(
        "--orcamento-pendente",
        `${percentualPendente}%`,
      );
    }
  }
}
