let allItems = [];
let categories = [];
let activeCategory = "todas";
let searchTerm = "";

async function fetchJson(path) {
  if (isReadOnly) {
    return fetchStatic(path);
  }

  const response = await fetch(`${apiUrl}/${path}`);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Falha na requisição: ${response.status}`);
  }

  return response.json();
}

async function fetchItems() {
  const items = await fetchJson("titulos");
  return items || [];
}

async function fetchItem(id) {
  return fetchJson(`titulos/${encodeURIComponent(id)}`);
}

async function fetchCategories() {
  const list = await fetchJson("categorias");
  return list || [];
}

function getCategoryName(categoryId) {
  const category = categories.find((item) => item.id === categoryId);
  return category ? category.nome : "";
}

function getDetailUrl(id) {
  return `detalhes.html?id=${encodeURIComponent(id)}`;
}

function renderFavoriteButton(itemId, extraClass) {
  if (isReadOnly) {
    return "";
  }

  const active = isFavorite(itemId);

  return `<button type="button" class="favorite-button ${extraClass}${active ? " active" : ""}" data-favorite-id="${escapeHtml(itemId)}" aria-pressed="${active}" aria-label="${active ? "Remover dos favoritos" : "Adicionar aos favoritos"}">
    <i class="bi ${active ? "bi-heart-fill" : "bi-heart"}" aria-hidden="true"></i>
  </button>`;
}

function updateFavoriteButton(button, active) {
  const icon = button.querySelector('i')
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
  button.setAttribute("aria-label", active ? "Remover dos favoritos" : "Adicionar aos favoritos");
  icon.className = `bi ${active ? "bi-heart-fill" : "bi-heart"}`;
}

function connectFavoriteButton(card) {
  if (isReadOnly) {
    return;
  }

  card.querySelector('button').addEventListener("click", async (event) => {
    const button = event.currentTarget
    if (button.tagName != 'BUTTON') 
      return;

    try {
      const active = await toggleFavorite(button.dataset.favoriteId);

      if (active === null) {
        return;
      }

      updateFavoriteButton(button, active);

      if (document.getElementById("favorite-list")) {
        renderFavorites();
      }
    } catch (error) {
      console.error("Erro ao salvar favorito:", error);
    } 
  });
}

function renderFavorites() {
  const list = document.getElementById("favorite-list");
  const message = document.getElementById("favorite-message");
  const ids = getFavoriteIds();
  const items = allItems.filter((item) => ids.includes(String(item.id)));

  list.innerHTML = "";
  items.forEach((item) => {
    let card = createCard(item)
    list.appendChild(card)
    connectFavoriteButton(card)
  });
  message.textContent = items.length === 0 ? "Você ainda não tem favoritos. Clica no coração de uma conquista pra salvar aqui." : "";
}

async function initFavorites() {
  const message = document.getElementById("favorite-message");

  try {
    allItems = await fetchItems();
    categories = await fetchCategories();
    renderFavorites();
  } catch (error) {
    message.textContent = "Não foi possível carregar os favoritos. Confira se o JSON Server está rodando.";
  }
}

function createCard(item) {
  const column = document.createElement("div");
  column.className = "col-12 col-md-6 col-lg-4";

  column.innerHTML = `<article class="card title-card h-100 border-0 shadow-sm">
    ${renderFavoriteButton(item.id, "favorite-card")}
    <a href="${getDetailUrl(item.id)}">
      <img class="card-img-top" src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.titulo)}">
    </a>
    <div class="card-body d-flex flex-column">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="badge category-badge">${escapeHtml(getCategoryName(item.categoria))}</span>
        <span class="year-tag">${escapeHtml(item.ano)}</span>
      </div>
      <h3 class="card-title"><a href="${getDetailUrl(item.id)}">${escapeHtml(item.titulo)}</a></h3>
      <p class="card-text">${escapeHtml(item.descricaoCurta)}</p>
      <a class="card-link-more mt-auto" href="${getDetailUrl(item.id)}">Ver detalhes</a>
    </div>
  </article>`;

  return column;
}

function renderCards(items) {
  const list = document.getElementById("title-list");
  const message = document.getElementById("title-message");

  if (!list) {
    return;
  }

  list.innerHTML = "";
  items.forEach((item) => {
    let card = createCard(item)
    list.appendChild(card)
    connectFavoriteButton(card)
  });


  if (message) {
    message.textContent = items.length === 0 ? getEmptyMessage() : "";
  }
}

function getEmptyMessage() {
  const search = document.getElementById("title-search");
  const typed = search ? search.value.trim() : "";

  if (typed !== "") {
    return `Nenhuma conquista encontrada para "${typed}".`;
  }

  return "Nenhuma conquista nessa categoria.";
}

function normalizeText(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function matchesSearch(item) {
  if (searchTerm === "") {
    return true;
  }

  return normalizeText(item.titulo).includes(searchTerm) || normalizeText(item.descricaoCurta).includes(searchTerm);
}

function getFilteredItems() {
  return allItems.filter(
    (item) => (activeCategory === "todas" || item.categoria === activeCategory) && matchesSearch(item)
  );
}

function setupSearch() {
  const search = document.getElementById("title-search");

  if (!search) {
    return;
  }

  search.addEventListener("input", () => {
    searchTerm = normalizeText(search.value);
    renderCards(getFilteredItems());
  });
}

function renderFilters() {
  const container = document.getElementById("category-filters");

  if (!container) {
    return;
  }

  const options = [{ id: "todas", nome: "Todas" }, ...categories];

  options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn filter-button" + (option.id === activeCategory ? " active" : "");
    button.textContent = option.nome;

    button.addEventListener("click", () => {
      activeCategory = option.id;
      container.querySelectorAll(".filter-button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      renderCards(getFilteredItems());
    });

    container.appendChild(button);
  });
}

function renderCarousel(stadium, items) {
  const inner = document.getElementById("carousel-inner");
  const indicators = document.getElementById("carousel-indicators");

  if (!inner || !indicators) {
    return;
  }

  const slides = [];

  if (stadium) {
    slides.push({ imagem: stadium.imagem, alt: stadium.alt });
  }

  items
    .filter((item) => item.destaque)
    .forEach((item) => {
      slides.push({
        imagem: item.imagem,
        alt: item.titulo,
        rotulo: getCategoryName(item.categoria),
        titulo: item.titulo,
        texto: item.descricaoCurta,
        link: getDetailUrl(item.id),
        textoLink: "Ver detalhes"
      });
    });

  slides.forEach((slide, index) => {
    const isFirst = index === 0;

    const slideContent = slide.titulo
      ? `<a href="${escapeHtml(slide.link)}" aria-label="${escapeHtml(slide.textoLink)}: ${escapeHtml(slide.titulo)}">
          <img class="featured-image d-block w-100" src="${escapeHtml(slide.imagem)}" alt="${escapeHtml(slide.alt)}">
        </a>
        <div class="featured-caption">
          <span class="badge category-badge">${escapeHtml(slide.rotulo)}</span>
          <h2 class="featured-title">${escapeHtml(slide.titulo)}</h2>
          <p class="featured-text">${escapeHtml(slide.texto)}</p>
          <a class="btn btn-gold" href="${escapeHtml(slide.link)}">${escapeHtml(slide.textoLink)}</a>
        </div>`
      : `<img class="featured-image d-block w-100" src="${escapeHtml(slide.imagem)}" alt="${escapeHtml(slide.alt)}">`;

    inner.insertAdjacentHTML(
      "beforeend",
      `<div class="carousel-item${isFirst ? " active" : ""}">${slideContent}</div>`
    );

    indicators.insertAdjacentHTML(
      "beforeend",
      `<button type="button" data-bs-target="#featured-carousel" data-bs-slide-to="${index}"${isFirst ? ' class="active" aria-current="true"' : ""} aria-label="Slide ${index + 1}"></button>`
    );
  });
}

function renderAbout(student) {
  const container = document.getElementById("about-content");

  if (!container || !student) {
    return;
  }

  const course = [student.curso, student.instituicao, student.turma].filter(Boolean).join(" · ");

  const socialLinks = (student.redes || [])
    .map((rede) => `<li><a class="btn btn-outline-gold btn-sm" href="${escapeHtml(rede.url)}" target="_blank" rel="noopener">${escapeHtml(rede.nome)}</a></li>`)
    .join("");

  container.innerHTML = `<div class="row g-4 align-items-center">
    <div class="col-12 col-md-4 text-center">
      <img class="author-avatar" src="${escapeHtml(student.avatar)}" alt="${escapeHtml(student.avatarAlt)}">
    </div>
    <div class="col-12 col-md-8">
      <h3 class="author-name">${escapeHtml(student.nome)}</h3>
      <p class="author-course mb-3">${escapeHtml(course)}</p>
      ${student.minibio ? `<p class="about-text">${escapeHtml(student.minibio)}</p>` : ""}
      <ul class="author-social list-unstyled d-flex flex-wrap gap-2 mb-4">${socialLinks}</ul>
      <h3 class="about-subtitle">Sobre o projeto</h3>
      <p class="about-text mb-0">${escapeHtml(student.sobreProjeto)}</p>
    </div>
  </div>`;
}

function renderMessage(root, title, text) {
  root.innerHTML = `<div class="container py-5 text-center">
    <h1 class="detail-title">${escapeHtml(title)}</h1>
    <p class="mb-4">${escapeHtml(text)}</p>
    <a class="btn btn-gold" href="index.html">Voltar para o início</a>
  </div>`;
}

function renderTags(item) {
  if (!item.tags || item.tags.length === 0) {
    return "";
  }

  const chips = item.tags.map((tag) => `<li class="tag-chip">${escapeHtml(tag)}</li>`).join("");
  return `<ul class="tag-list" aria-label="Tags">${chips}</ul>`;
}

function renderMatches(item) {
  if (!item.partidas) {
    return "";
  }

  const cards = item.partidas
    .map((partida) => {
      const goals = partida.gols.map((gol) => `<li>${escapeHtml(gol)}</li>`).join("");
      const note = partida.nota ? `<p class="match-note">${escapeHtml(partida.nota)}</p>` : "";

      return `<div class="col-12 col-lg-6">
        <article class="match-card h-100">
          <p class="match-phase">${escapeHtml(partida.fase)} · ${escapeHtml(partida.local)}</p>
          <h3 class="match-score">${escapeHtml(partida.placar)}</h3>
          <ul class="goal-list">${goals}</ul>
          ${note}
        </article>
      </div>`;
    })
    .join("");

  return `<div class="detail-block mt-5">
    <h2 class="detail-subtitle">Gols da decisão</h2>
    <div class="row g-4">${cards}</div>
  </div>`;
}

function renderPrincipals(item) {
  if (!item.principais) {
    return "";
  }

  const cards = item.principais
    .map(
      (principal) => `<div class="col-12 col-md-6 col-lg-4">
        <article class="principal-card h-100">
          <h3 class="principal-name">${escapeHtml(principal.nome)}</h3>
          <p class="mb-0">${escapeHtml(principal.detalhe)}</p>
        </article>
      </div>`
    )
    .join("");

  return `<div class="detail-block mt-5">
    <h2 class="detail-subtitle">Principais da campanha</h2>
    <div class="row g-4">${cards}</div>
  </div>`;
}

function renderNavigation(item) {
  const index = allItems.findIndex((entry) => entry.id === item.id);

  if (index === -1 || allItems.length < 2) {
    return "";
  }

  const previous = allItems[(index - 1 + allItems.length) % allItems.length];
  const next = allItems[(index + 1) % allItems.length];

  return `<div class="detail-nav d-flex flex-column flex-sm-row justify-content-between gap-3 mt-5">
    <a class="btn btn-outline-gold" href="${getDetailUrl(previous.id)}">Anterior: ${escapeHtml(previous.titulo)}</a>
    <a class="btn btn-outline-gold" href="${getDetailUrl(next.id)}">Próxima: ${escapeHtml(next.titulo)}</a>
  </div>`;
}

function renderDetail(root, item) {
  document.title = `${item.titulo} | Galo Eterno`;

  root.innerHTML = `<section id="info" class="detail-info py-5">
    <div class="container">
      <nav aria-label="breadcrumb">
        <ol class="breadcrumb">
          <li class="breadcrumb-item"><a href="index.html">Início</a></li>
          <li class="breadcrumb-item"><a href="index.html#titles">Conquistas</a></li>
          <li class="breadcrumb-item active" aria-current="page">${escapeHtml(item.titulo)}</li>
        </ol>
      </nav>
      <div class="row g-4 align-items-start">
        <div class="col-12 col-lg-6">
          <img class="detail-image img-fluid rounded shadow-sm" src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.titulo)}">
        </div>
        <div class="col-12 col-lg-6">
          <div class="d-flex align-items-center gap-3 mb-2">
            <span class="badge category-badge">${escapeHtml(getCategoryName(item.categoria))}</span>
            <span class="year-tag">${escapeHtml(item.ano)}</span>
          </div>
          <div class="d-flex justify-content-between align-items-start gap-3">
            <h1 class="detail-title">${escapeHtml(item.titulo)}</h1>
            ${renderFavoriteButton(item.id, "favorite-detail")}
          </div>
          <p class="detail-lead">${escapeHtml(item.descricaoCurta)}</p>
          ${renderTags(item)}
          <dl class="detail-facts">
            <div class="fact"><dt>Competição</dt><dd>${escapeHtml(item.competicao)}</dd></div>
            <div class="fact"><dt>Ano</dt><dd>${escapeHtml(item.ano)}</dd></div>
            <div class="fact"><dt>Categoria</dt><dd>${escapeHtml(getCategoryName(item.categoria))}</dd></div>
            <div class="fact"><dt>Decisão</dt><dd>${escapeHtml(item.decisao)}</dd></div>
            <div class="fact"><dt>Destaque da campanha</dt><dd>${escapeHtml(item.destaqueCampanha)}</dd></div>
          </dl>
          <h2 class="detail-subtitle">${escapeHtml(item.tituloConteudo || "Como foi")}</h2>
          <p class="detail-text">${escapeHtml(item.descricaoCompleta)}</p>
        </div>
      </div>
      ${renderMatches(item)}
      ${renderPrincipals(item)}
      ${renderNavigation(item)}
    </div>
  </section>`;

  connectFavoriteButton(root);
}

async function initDetail() {
  const root = document.getElementById("detail-root");
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    renderMessage(root, "Nenhuma conquista selecionada", "Escolha uma conquista na página inicial para ver os detalhes.");
    return;
  }

  try {
    const item = await fetchItem(id);

    if (!item) {
      renderMessage(root, "Conquista não encontrada", `Não achamos nenhuma conquista com o código ${id}.`);
      return;
    }

    const [loadedCategories, loadedItems] = await Promise.all([fetchCategories(), fetchItems()]);

    categories = loadedCategories;
    allItems = loadedItems;
    renderDetail(root, item);
  } catch (error) {
    renderMessage(root, "Não foi possível carregar", "Confira se o JSON Server está rodando e tente de novo.");
  }
}

async function initHome() {
  const message = document.getElementById("title-message");

  try {
    allItems = await fetchItems();
    categories = await fetchCategories();

    const [stadium, student] = await Promise.all([fetchJson("estadio"), fetchJson("aluno")]);

    renderCarousel(stadium, allItems);
    renderFilters();
    setupSearch();
    renderCards(getFilteredItems());
    renderAbout(student);
  } catch (error) {
    if (message) {
      message.textContent = "Não foi possível carregar as conquistas. Confira se o JSON Server está rodando.";
    }
  }
}

function init() {
  if (document.getElementById("title-list")) {
    initHome();
  }

  if (document.getElementById("detail-root")) {
    initDetail();
  }

  if (document.getElementById("favorite-list")) {
    initFavorites();
  }
}

init();
