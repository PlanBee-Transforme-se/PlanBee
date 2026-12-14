// Funcionalidades da página Sobre: textos que se alternam, carrossel da equipe e ODS animados.

(() => {
    const $ = (seletor) => document.querySelector(seletor);
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ==============================
    // INTEGRANTES (ordem do carrossel)
    // ==============================

    const INTEGRANTES = [
        { nome: "Thallya Bianka", papel: "Product Owner e UX/UI", foto: "thallya.png" },
        { nome: "Victor Barros", papel: "Scrum Master e Dev", foto: "victor.png" },
        { nome: "Ryan Angelo", papel: "Tech Lead e Dev", foto: "ryan.png" },
        { nome: "Isabelle Souza", papel: "Dev", foto: "isabelle.png" },
        { nome: "Alana Rocha", papel: "Dev", foto: "alana.png" },
        // Para incluir mais alguém: salve a foto em assets/images/ e descomente/adicione a linha.
        // { nome: "Thabata Stephanie", papel: "UI/UX", foto: "thabata.png" },
    ];

    // ==============================
    // TEXTOS QUE SE ALTERNAM
    // ==============================

    function iniciarMensagens() {
        const hero = $("#sobre-hero");
        const mensagens = [...hero.querySelectorAll("[data-msg]")];
        const areaPontos = $("#sobre-pontos");
        const botaoPausa = $("#sobre-pausa");

        // Sem alternância (movimento reduzido ou um único texto): mostra tudo parado
        if (reduzirMovimento || mensagens.length < 2) {
            hero.classList.add("sem-rotacao");
            mensagens.forEach((m) => m.removeAttribute("aria-hidden"));
            return;
        }

        let atual = 0;
        let timer = null;
        let restante = 0;
        let inicioTrecho = 0;
        let pausaDoUsuario = false;
        let mouseSobre = false;
        let focoDentro = false;

        // Tempo de leitura: ~0,33 s por palavra + 3 s, no mínimo 7 s
        const duracaoDe = (i) => {
            const palavras = mensagens[i].textContent.trim().split(/\s+/).length;
            return Math.max(7000, palavras * 330 + 3000);
        };

        const emPausa = () => pausaDoUsuario || mouseSobre || focoDentro || document.hidden;

        const pontos = mensagens.map((_, i) => {
            const ponto = document.createElement("button");
            ponto.type = "button";
            ponto.className = "sobre-ponto";
            ponto.setAttribute("aria-label", `Mostrar texto ${i + 1} de ${mensagens.length}`);
            ponto.innerHTML = "<span></span>";
            ponto.addEventListener("click", () => mostrar(i));
            areaPontos.appendChild(ponto);
            return ponto;
        });

        function agendar(ms) {
            clearTimeout(timer);
            restante = ms;
            inicioTrecho = performance.now();
            timer = setTimeout(() => mostrar((atual + 1) % mensagens.length), ms);
        }

        function mostrar(indice) {
            atual = indice;
            mensagens.forEach((m, i) => {
                m.classList.toggle("ativa", i === indice);
                m.setAttribute("aria-hidden", String(i !== indice));
            });
            pontos.forEach((p, i) => {
                if (i === indice) p.setAttribute("aria-current", "true");
                else p.removeAttribute("aria-current");
            });

            const duracao = duracaoDe(indice);
            hero.style.setProperty("--duracao", `${duracao}ms`);

            clearTimeout(timer);
            timer = null;
            restante = duracao;
            if (!emPausa()) agendar(duracao);
        }

        // Pausa e retoma sem perder o tempo já decorrido
        function atualizarPausa() {
            const pausado = emPausa();
            hero.classList.toggle("em-pausa", pausado);

            if (pausado && timer) {
                clearTimeout(timer);
                timer = null;
                restante -= performance.now() - inicioTrecho;
            } else if (!pausado && !timer) {
                agendar(Math.max(restante, 500));
            }
        }

        botaoPausa.addEventListener("click", () => {
            pausaDoUsuario = !pausaDoUsuario;
            botaoPausa.setAttribute("aria-pressed", String(pausaDoUsuario));
            botaoPausa.setAttribute(
                "aria-label",
                pausaDoUsuario ? "Retomar a troca de texto" : "Pausar a troca de texto"
            );
            atualizarPausa();
        });

        hero.addEventListener("mouseenter", () => { mouseSobre = true; atualizarPausa(); });
        hero.addEventListener("mouseleave", () => { mouseSobre = false; atualizarPausa(); });
        hero.addEventListener("focusin", () => { focoDentro = true; atualizarPausa(); });
        hero.addEventListener("focusout", () => { focoDentro = false; atualizarPausa(); });
        document.addEventListener("visibilitychange", atualizarPausa);

        mostrar(0);
    }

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
        new ResizeObserver(desenharPontos).observe(faixa);
        desenharPontos();
    }

    // ==============================
    // ODS (aparecem quando ficam visíveis)
    // ==============================

    function iniciarOds() {
        const colmeia = $("#ods-colmeia");

        if (reduzirMovimento || !("IntersectionObserver" in window)) {
            colmeia.classList.add("visivel");
            return;
        }

        const observador = new IntersectionObserver(
            (entradas) => {
                if (entradas.some((e) => e.isIntersecting)) {
                    colmeia.classList.add("visivel");
                    observador.disconnect();
                }
            },
            { threshold: 0.4 }
        );
        observador.observe(colmeia);
    }

    iniciarMensagens();
    iniciarCarrossel();
    iniciarOds();
})();