// Seleção demonstrativa de planos, sem pagamentos ou assinaturas reais.

// Modal de planos da Home deslogada

const modalPlanos = document.querySelector("#modal-planos");
const btnPlanos = document.querySelector("#btn-planos");
const fecharPlanos = document.querySelector("#fechar-planos");

if (modalPlanos && btnPlanos && fecharPlanos) {

    btnPlanos.addEventListener("click", () => {
        modalPlanos.showModal();
    });

    fecharPlanos.addEventListener("click", () => {
        modalPlanos.close();
    });

}

// Alternar entre preços mensais e anuais

const periodoAnual = document.querySelector("#periodo-anual");
const precoPro = document.querySelector("#preco-pro");
const precoEquipe = document.querySelector("#preco-equipe");
const precoPeriodos = document.querySelectorAll(".preco-periodo");

if (periodoAnual && precoPro && precoEquipe) {

    periodoAnual.addEventListener("change", () => {

        const anual = periodoAnual.checked;

        precoPro.textContent = anual
            ? "R$ 278,40"
            : "R$ 29";

        precoEquipe.textContent = anual
            ? "R$ 758,40"
            : "R$ 79";

        precoPeriodos.forEach((periodo) => {
            periodo.textContent = anual ? "/ano" : "/mês";
        });

    });

}

// Encaminhar para o cadastro

const botoesPlanos = document.querySelectorAll(".plano-btn");
const cadastroPeloPlano = document.querySelector("#modal-cadastro");

if (modalPlanos && cadastroPeloPlano) {

    botoesPlanos.forEach((botao) => {

        botao.addEventListener("click", () => {

            cadastroPeloPlano.dataset.plano = botao.dataset.plano;

            cadastroPeloPlano.dataset.periodo =
                periodoAnual?.checked ? "anual" : "mensal";

            modalPlanos.close();
            cadastroPeloPlano.showModal();

        });

    });

}