const apiUrl = "http://localhost:3000";
const sessionKey = "usuarioCorrente";
const isReadOnly = !["localhost", "127.0.0.1", ""].includes(window.location.hostname);

let staticData = null;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function loadStaticData() {
  const response = await fetch("../db/db.json");

  if (!response.ok) {
    throw new Error(`Falha na requisição: ${response.status}`);
  }

  return response.json();
}

async function fetchStatic(path) {
  if (!staticData) {
    staticData = loadStaticData();
  }

  const data = await staticData;
  const [collection, id] = path.split("/");

  if (id === undefined) {
    return data[collection];
  }

  return data[collection].find((item) => String(item.id) === decodeURIComponent(id)) || null;
}

function getCurrentUser() {
  const saved = sessionStorage.getItem(sessionKey);

  if (!saved) {
    return null;
  }

  try {
    const user = JSON.parse(saved);
    return user && user.id ? user : null;
  } catch (error) {
    return null;
  }
}

function isLoggedIn() {
  return getCurrentUser() !== null;
}

function isAdmin() {
  const user = getCurrentUser();
  return Boolean(user && user.admin);
}

function logoutUser() {
  sessionStorage.removeItem(sessionKey);
  window.location.href = "index.html";
}

function canSee(rule) {
  if (isReadOnly) {
    return false;
  }

  if (rule === "admin") {
    return isAdmin();
  }

  if (rule === "user") {
    return isLoggedIn();
  }

  if (rule === "guest") {
    return !isLoggedIn();
  }

  return true;
}

function renderMenu() {
  document.querySelectorAll("[data-show]").forEach((element) => {
    element.classList.toggle("d-none", !canSee(element.dataset.show));
  });

  const user = getCurrentUser();
  const userName = document.getElementById("user-name");

  if (userName && user) {
    userName.textContent = user.nome.split(" ")[0];
  }

  const logoutButton = document.getElementById("logout-button");

  if (logoutButton) {
    logoutButton.addEventListener("click", logoutUser);
  }
}

function protectPage() {
  const rule = document.body.dataset.access;

  if (isReadOnly && rule) {
    window.location.replace("index.html");
    return false;
  }

  if (rule === "admin" && !isAdmin()) {
    window.location.replace(isLoggedIn() ? "index.html" : "login.html");
    return false;
  }

  if (rule === "user" && !isLoggedIn()) {
    window.location.replace("login.html");
    return false;
  }

  if (rule === "guest" && isLoggedIn()) {
    window.location.replace("index.html");
    return false;
  }

  return true;
}

function getFavoriteIds() {
  const user = getCurrentUser();
  return user && Array.isArray(user.favoritos) ? user.favoritos.map(String) : [];
}

function isFavorite(itemId) {
  return getFavoriteIds().includes(String(itemId));
}

async function toggleFavorite(itemId) {
  const user = getCurrentUser();

  if (!user) {
    window.location.href = "login.html";
    return null;
  }

  const id = String(itemId);
  const current = getFavoriteIds();
  const updated = current.includes(id) ? current.filter((favoriteId) => favoriteId !== id) : [...current, id];

  const response = await fetch(`${apiUrl}/usuarios/${user.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ favoritos: updated })
  });

  if (!response.ok) {
    throw new Error(`Falha na requisição: ${response.status}`);
  }

  user.favoritos = updated;
  sessionStorage.setItem(sessionKey, JSON.stringify(user));
  return updated.includes(id);
}

const pageAllowed = protectPage();
renderMenu();
