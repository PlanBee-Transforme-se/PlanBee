// Funcionalidades da página Sobre: sessão, carrossel da equipe e ODS animados.

(() => {
    const $ = (seletor) => document.querySelector(seletor);

    // A página interna usa a mesma sessão demonstrativa das demais páginas.
    const usuarioInicial = obterUsuarioDaSessao();
    if (!usuarioInicial) {
        window.location.replace("../index.html");
        return;
    }

    const usuarioId = usuarioInicial.id;
    const validarSessao = () => {
        if (obterUsuarioDaSessao(usuarioId)) return true;
        window.location.replace("../index.html");
        return false;
    };

    $("#btn-logout")?.addEventListener("click", () => {
        if (!validarSessao()) return;
        removerDados(STORAGE_KEYS.SESSAO);
        window.location.replace("../index.html");
    });

    window.addEventListener("pageshow", (event) => {
        if (event.persisted) validarSessao();
    });

    window.addEventListener("storage", (event) => {
        if ([null, STORAGE_KEYS.SESSAO, STORAGE_KEYS.USUARIOS].includes(event.key)) {
            validarSessao();
        }
    });

    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ==============================
    // INTEGRANTES (ordem do carrossel)
    // ==============================

    const INTEGRANTES = [
        { nome: "Thallya Bianka", papel: "Product Owner, UI/UX e Dev", foto: "thallya.png" },
        { nome: "Victor Barros", papel: "Scrum Master, UI/UX e Dev", foto: "victor.png" },
        { nome: "Ryan Angelo", papel: "Tech Lead, UI/UX e Dev", foto: "ryan.png" },
        { nome: "Isabelle Souza", papel: "Dev", foto: "isabelle.png" },
        { nome: "Alana Rocha", papel: "Dev", foto: "alana.png" },
        // Para incluir mais alguém: salve a foto em assets/images/ e descomente/adicione a linha.
        // { nome: "Thabata Stephanie", papel: "UI/UX", foto: "thabata.png" },
    ];

    // ==============================
    // CARROSSEL DA EQUIPE
    // ==============================

    function iniciarCarrossel() {
        const faixa = $("#equipe-faixa");
        const areaPontos = $("#car-pontos");

        faixa.replaceChildren(
            ...INTEGRANTES.map(({ nome, papel, foto }) => {
                const item = document.createElement("li");
                item.className = "membro";

                const imagem = document.createElement("img");
                imagem.src = `../assets/images/${foto}`;
                imagem.alt = `Foto de ${nome}`;
                imagem.width = 163;
                imagem.height = 156;
                imagem.loading = "lazy";

                const titulo = document.createElement("strong");
                titulo.className = "nome";
                titulo.textContent = nome;

                const funcao = document.createElement("span");
                funcao.textContent = papel;

                item.append(imagem, titulo, funcao);
                return item;
            })
        );

        const passo = () => {
            const item = faixa.querySelector(".membro");
            const espaco = parseFloat(getComputedStyle(faixa).columnGap) || 0;
            return item ? item.offsetWidth + espaco : 1;
        };

        const totalPosicoes = () =>
            Math.max(1, Math.round((faixa.scrollWidth - faixa.clientWidth) / passo()) + 1);

        const posicaoAtual = () => Math.round(faixa.scrollLeft / passo());

        function ir(indice) {
            const total = totalPosicoes();
            const alvo = (indice + total) % total; // volta ao início/fim
            faixa.scrollTo({ left: alvo * passo(), behavior: reduzirMovimento ? "auto" : "smooth" });
        }

        function desenharPontos() {
            const total = totalPosicoes();
            areaPontos.replaceChildren(
                ...Array.from({ length: total }, (_, i) => {
                    const ponto = document.createElement("button");
                    ponto.type = "button";
                    ponto.className = "car-ponto";
                    ponto.setAttribute("aria-label", `Ir para a posição ${i + 1} de ${total}`);
                    ponto.innerHTML = "<span></span>";
                    ponto.addEventListener("click", () => ir(i));
                    return ponto;
                })
            );
            areaPontos.hidden = total < 2;
            $("#car-ant").disabled = total < 2;
            $("#car-prox").disabled = total < 2;
            marcarPonto();
        }

        function marcarPonto() {
            const atual = Math.min(posicaoAtual(), areaPontos.children.length - 1);
            [...areaPontos.children].forEach((p, i) => {
                if (i === atual) p.setAttribute("aria-current", "true");
                else p.removeAttribute("aria-current");
            });
        }

        let quadro = null;
        faixa.addEventListener("scroll", () => {
            cancelAnimationFrame(quadro);
            quadro = requestAnimationFrame(marcarPonto);
        });

        $("#car-ant").addEventListener("click", () => ir(posicaoAtual() - 1));
        $("#car-prox").addEventListener("click", () => ir(posicaoAtual() + 1));

        // O nº de integrantes visíveis muda com a largura do cartão
        if ("ResizeObserver" in window) {
            new ResizeObserver(desenharPontos).observe(faixa);
        } else {
            window.addEventListener("resize", desenharPontos);
        }
        desenharPontos();
    }

    // ==============================
    // ODS (aparecem quando ficam visíveis)
    // ==============================

    function iniciarOds() {
        const colmeia = $("#ods-colmeia");

        if (reduzirMovimento || !("IntersectionObserver" in window)) return;

        const observador = new IntersectionObserver(
            (entradas) => {
                if (entradas.some((e) => e.isIntersecting)) {
                    colmeia.classList.remove("aguardando");
                    colmeia.classList.add("visivel");
                    observador.disconnect();
                }
            },
            { threshold: 0.4 }
        );
        colmeia.classList.add("aguardando");
        observador.observe(colmeia);
    }

    iniciarCarrossel();
    iniciarOds();
})();
