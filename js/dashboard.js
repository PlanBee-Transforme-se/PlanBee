// Indicadores e resumo do painel.

 // ==============================
 // GERENCIAMENTO DA SESSÃO
 // ==============================

// Buscar a sessão atual

const sessao = buscarDados(STORAGE_KEYS.SESSAO, null);

// Verificar se existe uma sessão

if (!sessao || !sessao.usuarioId) {

    // Sem sessão: retornar para a Home deslogada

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

        // Remover sessão inválida

        removerDados(STORAGE_KEYS.SESSAO);

        window.location.href = "../index.html";

    } else {

        // Atualizar o nome no cabeçalho

        const nomeUsuario = document.querySelector("#nome-usuario");

        if (nomeUsuario) {
            nomeUsuario.textContent = obterNomeExibicao();
        }

        // Atualizar a saudação do Dashboard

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

                // Encerrar a sessão

                removerDados(STORAGE_KEYS.SESSAO);

                // Retornar para a Home deslogada

                window.location.href = "../index.html";

            });
        }
    }
}