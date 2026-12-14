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

// ==============================
// LOGIN SIMULADO
// ==============================

const formLogin = document.querySelector("#form-login");

if (formLogin) {
  formLogin.addEventListener("submit", (event) => {
    event.preventDefault();

    // Capturar os dados do formulário

    const emailLogin = document
      .querySelector("#login-email")
      .value.trim()
      .toLowerCase();

    const senhaLogin = document.querySelector("#login-senha").value;

    // Validar os campos

    if (!emailLogin || !senhaLogin) {
      alert("Preencha todos os campos.");
      return;
    }

    if (senhaLogin.length < 6) {
      alert("A senha deve possuir pelo menos 6 caracteres.");
      return;
    }

    // Buscar usuários cadastrados

    const usuarios = buscarDados(STORAGE_KEYS.USUARIOS, []);

    // Procurar usuário pelo e-mail

    const usuarioEncontrado = usuarios.find((usuario) => {
      return usuario.email === emailLogin;
    });

    if (!usuarioEncontrado) {
      alert("Usuário não encontrado. Verifique o e-mail ou crie uma conta.");
      return;
    }

    // Criar a sessão simulada

    const sessao = {
      usuarioId: usuarioEncontrado.id,
    };

    // Salvar a sessão

    salvarDados(STORAGE_KEYS.SESSAO, sessao);

    // Finalizar o login

    alert("Login realizado com sucesso!");

    formLogin.reset();

    modalLogin.close();

    // Redirecionar para o Dashboard

    window.location.href = "pages/dashboard.html";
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

// ==============================
// MODAL SOBRE
// ==============================

const modalSobre = document.querySelector("#modal-sobre");
const btnSobre = document.querySelector("#btn-sobre");
const fecharSobre = document.querySelector("#fechar-sobre");

if (modalSobre && btnSobre && fecharSobre) {
  // Link "Início" (sublinhado quando nenhuma janela está aberta)
  const linkInicio = document.querySelector('.home-nav a[aria-current="page"]');

  btnSobre.addEventListener("click", () => {
    modalSobre.showModal();

    // Como no protótipo: "Sobre" fica sublinhado e "Início" não
    btnSobre.setAttribute("aria-current", "true");
    linkInicio?.removeAttribute("aria-current");
  });

  fecharSobre.addEventListener("click", () => {
    modalSobre.close();
  });

  // Fecha o modal se o usuário clicar fora dos dois cartões (no backdrop)
  modalSobre.addEventListener("click", (event) => {
    if (event.target === modalSobre) {
      modalSobre.close();
    }
  });

  // O evento "close" também dispara ao fechar com a tecla Esc
  modalSobre.addEventListener("close", () => {
    btnSobre.removeAttribute("aria-current");
    linkInicio?.setAttribute("aria-current", "page");
  });
}