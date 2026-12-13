// Seleção demonstrativa de planos, sem pagamentos ou assinaturas reais.

// Catálogo compartilhado pela Home e pela página de Configurações.
const PLANOS_PLANBEE = Object.freeze({
    gratis: {
        nome: "Grátis",
        precos: { mensal: 0, anual: 0 },
        recursos: ["Criar até 3 eventos", "Planejamento básico", "Controle de orçamento", "Tarefas e responsáveis"]
    },
    pro: {
        nome: "Pro",
        precos: { mensal: 29, anual: 278.40 },
        recursos: ["Eventos ilimitados", "Controle completo de orçamento", "Relatórios e exportação"]
    },
    equipe: {
        nome: "Equipe",
        precos: { mensal: 79, anual: 758.40 },
        recursos: ["Tudo do plano Pro", "Colaboração em equipe", "Permissões por função", "Suporte prioritário"]
    }
});

function formatarPrecoPlano(plano, periodo = "mensal") {
    const dados = PLANOS_PLANBEE[plano] || PLANOS_PLANBEE.gratis;
    const valor = dados.precos[periodo === "anual" ? "anual" : "mensal"];
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: Number.isInteger(valor) ? 0 : 2
    });
}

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

    function atualizarPrecosPlanos() {

        const anual = periodoAnual.checked;

        const periodo = anual ? "anual" : "mensal";
        precoPro.textContent = formatarPrecoPlano("pro", periodo);
        precoEquipe.textContent = formatarPrecoPlano("equipe", periodo);

        precoPeriodos.forEach((periodo) => {
            periodo.textContent = anual ? "/ano" : "/mês";
        });

    }

    periodoAnual.addEventListener("change", atualizarPrecosPlanos);
    atualizarPrecosPlanos();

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
