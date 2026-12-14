// Abertura, fechamento e navegação entre modais.

// O Sobre é público e independente dos formulários de autenticação.
(() => {
  const modalSobre = document.querySelector("#modal-sobre");
  const btnSobre = document.querySelector("#btn-sobre");
  const fecharSobre = document.querySelector("#fechar-sobre");

  if (!modalSobre || !btnSobre || !fecharSobre) return;

  const conteudo = modalSobre.querySelector(".sobre-container");
  let inicioNoFundo = false;

  btnSobre.addEventListener("click", () => {
    if (modalSobre.open) return;

    modalSobre.showModal();
    btnSobre.setAttribute("aria-expanded", "true");
    document.body.classList.add("sobre-aberto");
    inicioNoFundo = false;
    if (conteudo) conteudo.scrollTop = 0;
  });

  fecharSobre.addEventListener("click", () => modalSobre.close());

  // Fechar só quando o clique começa e termina fora da janela.
  // O padding e os espaços entre cartões continuam sendo conteúdo do modal.
  function clicouNoFundo(event) {
    if (event.target !== modalSobre) return false;

    const limites = modalSobre.getBoundingClientRect();
    return (
      event.clientX < limites.left ||
      event.clientX > limites.right ||
      event.clientY < limites.top ||
      event.clientY > limites.bottom
    );
  }

  modalSobre.addEventListener("pointerdown", (event) => {
    inicioNoFundo = event.button === 0 && clicouNoFundo(event);
  });

  modalSobre.addEventListener("pointercancel", () => {
    inicioNoFundo = false;
  });

  modalSobre.addEventListener("click", (event) => {
    if (inicioNoFundo && clicouNoFundo(event)) modalSobre.close();
    inicioNoFundo = false;
  });

  // O fechamento nativo com Esc também dispara este evento.
  modalSobre.addEventListener("close", () => {
    document.body.classList.remove("sobre-aberto");
    btnSobre.setAttribute("aria-expanded", "false");
    inicioNoFundo = false;
    btnSobre.focus({ preventScroll: true });
  });
})();
