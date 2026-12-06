// Login e cadastro demonstrativos.
// Não armazenar senhas nem dados de autenticação reais.

// ==============================
// MODAL DE LOGIN
// ==============================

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

// Impedir envio enquanto o login não está implementado

const formLogin = document.querySelector("#form-login");

if (formLogin) {
  formLogin.addEventListener("submit", (event) => {
    event.preventDefault();
  });
}

// ==============================
// MOSTRAR E OCULTAR SENHA
// ==============================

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
      senhaOculta ? "Ocultar senha" : "Mostrar senha",
    );

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  });
}

// ==============================
// MODAL DE CADASTRO
// ==============================

const modalCadastro = document.querySelector("#modal-cadastro");
const btnCadastro = document.querySelector("#btn-cadastro");
const fecharCadastro = document.querySelector("#fechar-cadastro");
const btnComecar = document.querySelector("#btn-comecar");

// Abrir cadastro com o plano padrão

function abrirCadastroPadrao() {
  modalCadastro.dataset.plano = "gratis";
  modalCadastro.dataset.periodo = "mensal";

  modalCadastro.showModal();
}

if (modalCadastro && btnCadastro && fecharCadastro && btnComecar) {
  btnCadastro.addEventListener("click", () => {
    abrirCadastroPadrao();
  });

  btnComecar.addEventListener("click", () => {
    abrirCadastroPadrao();
  });

  fecharCadastro.addEventListener("click", () => {
    modalCadastro.close();
  });
}

// ==============================
// NAVEGAÇÃO ENTRE OS MODAIS
// ==============================

const loginCriarConta = document.querySelector("#login-criar-conta");
const cadastroEntrar = document.querySelector("#cadastro-entrar");

if (modalLogin && modalCadastro && loginCriarConta && cadastroEntrar) {
  loginCriarConta.addEventListener("click", () => {
    modalLogin.close();
    abrirCadastroPadrao();
  });

  cadastroEntrar.addEventListener("click", () => {
    modalCadastro.close();
    modalLogin.showModal();
  });
}

// ==============================
// CADASTRO SIMULADO
// ==============================

const formCadastro = document.querySelector("#form-cadastro");

if (formCadastro) {
  formCadastro.addEventListener("submit", (event) => {
    event.preventDefault();

    // Capturar os dados do formulário

    const nome = document.querySelector("#cadastro-nome").value.trim();

    const email = document
      .querySelector("#cadastro-email")
      .value.trim()
      .toLowerCase();

    const senha = document.querySelector("#cadastro-senha").value;

    const confirmarSenha = document.querySelector(
      "#cadastro-confirmar-senha",
    ).value;

    // Validar o preenchimento dos campos

    if (!nome || !email || !senha || !confirmarSenha) {
      alert("Preencha todos os campos.");
      return;
    }

    // Validar o tamanho da senha

    if (senha.length < 6) {
      alert("A senha deve possuir pelo menos 6 caracteres.");
      return;
    }

    // Verificar se as senhas coincidem

    if (senha !== confirmarSenha) {
      alert("As senhas não coincidem.");
      return;
    }

    // Buscar usuários cadastrados

    const usuarios = buscarDados(STORAGE_KEYS.USUARIOS, []);

    // Verificar se o e-mail já está cadastrado

    const emailExiste = usuarios.some((usuario) => {
      return usuario.email === email;
    });

    if (emailExiste) {
      alert("Este e-mail já está cadastrado.");
      return;
    }

    // Criar o objeto do novo usuário

    const novoUsuario = {
      id: gerarId(),
      nome: nome,
      email: email,
      plano: modalCadastro.dataset.plano || "gratis",
      periodo: modalCadastro.dataset.periodo || "mensal",
    };

    // Adicionar o novo usuário ao array

    usuarios.push(novoUsuario);

    // Salvar os usuários no localStorage

    salvarDados(STORAGE_KEYS.USUARIOS, usuarios);

    // Confirmar o cadastro

    alert("Cadastro realizado com sucesso!");

    // Limpar o formulário

    formCadastro.reset();

    // Limpar o plano selecionado

    delete modalCadastro.dataset.plano;
    delete modalCadastro.dataset.periodo;

    // Fechar o cadastro

    modalCadastro.close();

    // Preencher automaticamente o e-mail no login

    document.querySelector("#login-email").value = email;

    // Abrir o modal de login

    modalLogin.showModal();
  });
}
