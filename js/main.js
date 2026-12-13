// JavaScript do PlanBee

// Componente da Sidebar

const sidebarHTML = `
	<div class="logo">
				<img src="../assets/images/Logo PlanBee 1.svg" alt="logo-PlanBee">
				<p>Planejamento de Eventos</p>
			</div>

			<nav aria-label="Menu principal">
				<ul>
					<li>
						<a class="nav-link" href="dashboard.html" aria-current="page">
							<i data-lucide="house"></i>
							Início
						</a>
					</li>

					<li>
						<a class="nav-link" href="eventos.html">
							<i data-lucide="calendar-days"></i>
							Eventos
						</a>
					</li>

					<li>
						<a class="nav-link" href="planejamento.html">
							<i data-lucide="layers"></i>
							Planejamento
						</a>
					</li>

					<li>
						<a class="nav-link" href="orcamento.html">
							<i data-lucide="circle-dollar-sign"></i>
							Orçamento
						</a>
					</li>
				</ul>
			</nav>

			<nav class="sidebar-bottom" aria-label="Menu secundário">
				<ul>
					<li>
						<a class="nav-link" href="sobre.html">
							<i data-lucide="users"></i>
							Sobre
						</a>
					</li>

					<li>
						<a class="nav-link" href="configuracoes.html">
							<i data-lucide="settings"></i>
							Configurações
						</a>
					</li>
				</ul>
			</nav>
			<div class="sidebar-mascote">
				<img src="../assets/images/Abelha Mascote de Eventos Académicos 1.png" alt="Mascote do PlanBee">
			</div>

`;

// Componente do Cabeçalho

const headerHTML = `
	<div class="breadcrumb">
					<i data-lucide="house"></i>
					<strong id="pagina-atual">Início</strong>
					<span>/</span>
					<span>Painel geral</span>
				</div>

				<div class="search-box">
					<i data-lucide="search"></i>

					<input type="search" aria-label="Buscar evento ou tarefa" placeholder="Buscar evento, tarefa...">

					<span class="keyboard-shortcut">Ctrl + K</span>
				</div>

				<div class="profile-area">

					<button class="notification-button" type="button" aria-label="Notificações">
						<i data-lucide="bell"></i>
					</button>

					<button class="profile-button" type="button">
						<div class="avatar">
							<i data-lucide="user-round"></i>
						</div>
						<span id="nome-usuario">Usuário</span>
						<i data-lucide="chevron-down"></i>
					</button>

					<button
						class="notification-button"
						id="btn-logout"
						type="button"
						aria-label="Sair"
						title="Sair"
				>
						<i data-lucide="log-out"></i>
				</button>
				</div>
`;

// Componente do Rodapé

const footerHTML = `
	<p>PlanBee • Planejamento de Eventos</p>

    <nav aria-label="Navegação do rodapé">
        <ul class="footer-links">
            <li><button type="button">Ajuda</button></li>
            <li><button type="button">Feedback</button></li>
            <li><button type="button">Termos</button></li>
            <li><button type="button">Privacidade</button></li>
        </ul>
    </nav>

`;

// Carregamento dos componentes

const sidebar = document.querySelector("#sidebar");
const header = document.querySelector("#header");
const footer = document.querySelector("#footer");

if (sidebar) {
	sidebar.innerHTML = sidebarHTML;
}

if (header) {
	header.innerHTML = headerHTML;
}

if (footer) {
	footer.innerHTML = footerHTML;
}

// Identificação da página ativa

const links = document.querySelectorAll(".sidebar .nav-link");

links.forEach((link) => {
	if (link.pathname === window.location.pathname) {
		link.setAttribute("aria-current", "page");
	} else {
		link.removeAttribute("aria-current");
	}
});

// Atualização do cabeçalho

const paginaAtual = document.querySelector("#pagina-atual");

const linkAtivo = document.querySelector(
	'.sidebar .nav-link[aria-current="page"]',
);

if (paginaAtual && linkAtivo) {
	paginaAtual.textContent = linkAtivo.textContent.trim();
}

// Inicialização dos ícones

if (typeof lucide !== "undefined") {
	lucide.createIcons();
}

// Aplicação das configurações do usuário (tema, cor, nome e foto)
// Requer storage.js carregado na página.

function aplicarPreferencias() {
	if (
		!document.body.classList.contains("app-layout") ||
		typeof obterConfiguracoes !== "function" ||
		typeof obterNomeExibicao !== "function"
	) {
		return;
	}

	const { tema, cor, foto } = obterConfiguracoes();
	const nome = obterNomeExibicao();
	const raiz = document.documentElement;

	raiz.dataset.tema = tema;

	if (cor && cor !== "amarelo") {
		raiz.dataset.cor = cor;
	} else {
		delete raiz.dataset.cor;
	}

	document
		.querySelectorAll("#nome-usuario, .profile-button span")
		.forEach((el) => (el.textContent = nome));

	const saudacao = document.querySelector("#saudacao-usuario");
	if (saudacao) saudacao.textContent = `Olá, ${nome}!`;

	const avatar = document.querySelector(".avatar");

	if (avatar) {
		const inicial = Array.from(nome.trim())[0]?.toUpperCase() || "U";
		avatar.replaceChildren();
		if (foto) {
			const img = document.createElement("img");
			img.src = foto;
			img.alt = "";
			img.style.cssText = "width:100%;height:100%;border-radius:50%;object-fit:cover";
			img.addEventListener("error", () => {
				if (img.parentNode === avatar) avatar.textContent = inicial;
			});
			avatar.appendChild(img);
		} else {
			avatar.textContent = inicial;
		}
	}
}

// Roda depois de todos os scripts da página (os scripts defer já executaram),
// então o nome de exibição das Configurações prevalece sobre o do cadastro.
if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", aplicarPreferencias);
} else {
	aplicarPreferencias();
}

// Uma página aberta com a conta anterior não deve operar sobre a nova sessão.
const usuarioDaInterface = typeof obterUsuarioDaSessao === "function"
	? obterUsuarioDaSessao()
	: null;

function conferirSessaoDaInterface() {
	if (!document.body.classList.contains("app-layout") || !usuarioDaInterface) {
		return true;
	}
	if (obterUsuarioDaSessao()?.id !== usuarioDaInterface.id) {
		window.location.replace("../index.html");
		return false;
	}
	return true;
}

// Atualiza ao vivo a personalização, incluindo a remoção de foto.
window.addEventListener("storage", (e) => {
	if (typeof STORAGE_KEYS === "undefined") return;
	if (e.key === null || [
		STORAGE_KEYS.CONFIGURACOES,
		STORAGE_KEYS.SESSAO,
		STORAGE_KEYS.USUARIOS
	].includes(e.key)) {
		if (!conferirSessaoDaInterface()) return;
		aplicarPreferencias();
	}
});

// Confere também páginas restauradas pelo botão Voltar do navegador.
window.addEventListener("pageshow", (e) => {
	if (e.persisted && conferirSessaoDaInterface()) aplicarPreferencias();
});
