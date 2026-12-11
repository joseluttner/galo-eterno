const usersUrl = `${apiUrl}/usuarios`;

let users = [];
let usersReady = null;

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const loginMessage = document.getElementById("login-message");

function displayMessage(text, type) {
  loginMessage.textContent = text;
  loginMessage.className = `alert alert-${type}`;
}

function initLoginApp() {
  usersReady = fetch(usersUrl)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Falha na requisição: ${response.status}`);
      }

      return response.json();
    })
    .then((data) => {
      users = data;
    })
    .catch(() => {
      displayMessage("Não foi possível ler os usuários. Confira se o JSON Server está rodando.", "danger");
    });
}

function loginUser(login, senha) {
  const usuario = users.find((item) => item.login === login && item.senha === senha);

  if (!usuario) {
    return false;
  }

  const usuarioCorrente = {
    id: usuario.id,
    login: usuario.login,
    email: usuario.email,
    nome: usuario.nome,
    admin: Boolean(usuario.admin),
    favoritos: (usuario.favoritos || []).map(String)
  };

  sessionStorage.setItem(sessionKey, JSON.stringify(usuarioCorrente));
  return true;
}

async function addUser(nome, login, senha, email) {
  const usuario = { id: crypto.randomUUID(), login, senha, nome, email, admin: false };

  const response = await fetch(usersUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(usuario)
  });

  if (!response.ok) {
    throw new Error(`Falha na requisição: ${response.status}`);
  }

  users.push(usuario);
  return usuario;
}

async function handleLogin(event) {
  event.preventDefault();

  if (!loginForm.checkValidity()) {
    loginForm.classList.add("was-validated");
    displayMessage("Preencha usuário e senha.", "warning");
    return;
  }

  await usersReady;

  const login = document.getElementById("login-username").value.trim();
  const senha = document.getElementById("login-password").value;

  if (loginUser(login, senha)) {
    window.location.href = "index.html";
    return;
  }

  displayMessage("Login ou senha incorretos.", "danger");
}

async function handleRegister(event) {
  event.preventDefault();

  const passwordField = document.getElementById("register-password");
  const confirmField = document.getElementById("register-confirm");

  if (!registerForm.checkValidity()) {
    registerForm.classList.add("was-validated");
    displayMessage("Preencha todos os campos com um e-mail válido.", "warning");
    return;
  }

  if (confirmField.value !== passwordField.value) {
    displayMessage("As senhas não batem.", "warning");
    return;
  }

  await usersReady;

  const nome = document.getElementById("register-name").value.trim();
  const login = document.getElementById("register-username").value.trim();
  const email = document.getElementById("register-email").value.trim();
  const senha = passwordField.value;

  if (users.some((item) => item.login.toLowerCase() === login.toLowerCase())) {
    displayMessage(`O login "${login}" já está em uso. Escolha outro.`, "warning");
    return;
  }

  try {
    await addUser(nome, login, senha, email);
    loginUser(login, senha);
    window.location.href = "index.html";
  } catch (error) {
    displayMessage("Não foi possível criar a conta. Confira se o JSON Server está rodando.", "danger");
  }
}

if (pageAllowed) {
  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }

  if (registerForm) {
    registerForm.addEventListener("submit", handleRegister);
  }

  initLoginApp();
}
