// Login e cadastro demonstrativos, somente front-end. Não armazenar senhas nem dados de autenticação reais..

// Modal de login

const modalLogin = document.querySelector("#modal-login");
const btnLogin = document.querySelector("#btn-login");
const fecharLogin = document.querySelector("#fechar-login");

if (modalLogin && btnLogin && fecharLogin) {

	btnLogin.addEventListener("click", () => {
		modalLogin.showModal();
	});

	fecharLogin.addEventListener("click", () => {
		modalLogin.close();
	});

}

// Impedir envio do formulário enquanto o login não está pronto

const formLogin = document.querySelector("#form-login");

if (formLogin) {
	formLogin.addEventListener("submit", (event) => {
		event.preventDefault();
	});
}

// Mostrar e ocultar senha

const inputSenha = document.querySelector("#login-senha");
const btnMostrarSenha = document.querySelector("#mostrar-senha");

if (inputSenha && btnMostrarSenha) {

	btnMostrarSenha.addEventListener("click", () => {

		const senhaOculta = inputSenha.type === "password";

		inputSenha.type = senhaOculta ? "text" : "password";

		btnMostrarSenha.innerHTML = senhaOculta
			? '<i data-lucide="eye-off"></i>'
			: '<i data-lucide="eye"></i>';

		btnMostrarSenha.setAttribute(
			"aria-label",
			senhaOculta ? "Ocultar senha" : "Mostrar senha"
		);

		if (typeof lucide !== "undefined") {
			lucide.createIcons();
		}

	});

}

// Modal de cadastro

const modalCadastro = document.querySelector("#modal-cadastro");
const btnCadastro = document.querySelector("#btn-cadastro");
const fecharCadastro = document.querySelector("#fechar-cadastro");
const btnComecar = document.querySelector("#btn-comecar");

if (modalCadastro && btnCadastro && fecharCadastro && btnComecar) {

	btnCadastro.addEventListener("click", () => {
		modalCadastro.showModal();
	});

	btnComecar.addEventListener("click", () => {
		modalCadastro.showModal();
	});

	fecharCadastro.addEventListener("click", () => {
		modalCadastro.close();
	});

}

// Navegação entre login e cadastro

const loginCriarConta = document.querySelector("#login-criar-conta");
const cadastroEntrar = document.querySelector("#cadastro-entrar");

if (modalLogin && modalCadastro && loginCriarConta && cadastroEntrar) {

	loginCriarConta.addEventListener("click", () => {
		modalLogin.close();
		modalCadastro.showModal();
	});

	cadastroEntrar.addEventListener("click", () => {
		modalCadastro.close();
		modalLogin.showModal();
	});

}

// Impedir envio até implementarmos a simulação

const formCadastro = document.querySelector("#form-cadastro");

if (formCadastro) {
	formCadastro.addEventListener("submit", (event) => {
		event.preventDefault();
	});
}