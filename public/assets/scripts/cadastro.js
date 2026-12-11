const defaultImage = "assets/img/cam.jpeg";
const emptyText = "Não informado";

const form = document.getElementById("title-form");
const message = document.getElementById("form-message");
const formTitle = document.getElementById("form-title");
const idField = document.getElementById("title-id");
const titleField = document.getElementById("field-title");
const competitionField = document.getElementById("field-competition");
const yearField = document.getElementById("field-year");
const categoryField = document.getElementById("field-category");
const imageField = document.getElementById("field-image");
const imageOptions = document.getElementById("image-options");
const shortField = document.getElementById("field-short");
const fullField = document.getElementById("field-full");
const decisionField = document.getElementById("field-decision");
const highlightField = document.getElementById("field-highlight");
const tagsField = document.getElementById("field-tags");
const featuredField = document.getElementById("field-featured");
const submitButton = document.getElementById("submit-button");
const cancelButton = document.getElementById("cancel-button");
const tableBody = document.getElementById("title-table");
const titleCount = document.getElementById("title-count");

let items = [];
let categories = [];

async function request(path, options) {
  const response = await fetch(`${apiUrl}/${path}`, options);

  if (!response.ok) {
    throw new Error(`Falha na requisição: ${response.status}`);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function sendJson(path, method, body) {
  return request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = `alert alert-${type}`;
}

function hideMessage() {
  message.textContent = "";
  message.className = "alert d-none";
}

function getCategoryName(categoryId) {
  const category = categories.find((item) => item.id === categoryId);
  return category ? category.nome : "";
}

function renderCategoryOptions() {
  categoryField.innerHTML = categories
    .map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.nome)}</option>`)
    .join("");
}

function renderImageOptions() {
  const paths = [...new Set([defaultImage, ...items.map((item) => item.imagem)])];
  imageOptions.innerHTML = paths.map((path) => `<option value="${escapeHtml(path)}"></option>`).join("");
}

function renderTable() {
  titleCount.textContent = `${items.length} ${items.length === 1 ? "conquista" : "conquistas"}`;

  if (items.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4">Nenhuma conquista cadastrada.</td></tr>`;
    return;
  }

  tableBody.innerHTML = items
    .map(
      (item) => `<tr>
        <td class="year-cell">${escapeHtml(item.ano)}</td>
        <td>${escapeHtml(item.titulo)}</td>
        <td><span class="badge category-badge">${escapeHtml(getCategoryName(item.categoria))}</span></td>
        <td class="table-actions text-end">
          <a class="btn btn-sm btn-outline-gold" href="detalhes.html?id=${encodeURIComponent(item.id)}">Ver</a>
          <button type="button" class="btn btn-sm btn-gold" data-action="edit" data-id="${escapeHtml(item.id)}">Editar</button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${escapeHtml(item.id)}">Excluir</button>
        </td>
      </tr>`
    )
    .join("");
}

function buildPayload() {
  const title = titleField.value.trim();
  const competition = competitionField.value.trim();
  const year = yearField.value.trim();
  const categoryId = categoryField.value;
  const typedTags = tagsField.value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
  const tags = typedTags.length > 0 ? typedTags : [...new Set([getCategoryName(categoryId), competition, year])];

  return {
    titulo: title,
    descricaoCurta: shortField.value.trim(),
    descricaoCompleta: fullField.value.trim(),
    imagem: imageField.value.trim() || defaultImage,
    categoria: categoryId,
    ano: year,
    tags,
    destaque: featuredField.checked,
    competicao: competition,
    decisao: decisionField.value.trim() || emptyText,
    destaqueCampanha: highlightField.value.trim() || emptyText
  };
}

function fillForm(item) {
  idField.value = item.id;
  titleField.value = item.titulo;
  competitionField.value = item.competicao || "";
  yearField.value = item.ano;
  categoryField.value = item.categoria;
  imageField.value = item.imagem;
  shortField.value = item.descricaoCurta;
  fullField.value = item.descricaoCompleta;
  decisionField.value = item.decisao === emptyText ? "" : item.decisao || "";
  highlightField.value = item.destaqueCampanha === emptyText ? "" : item.destaqueCampanha || "";
  tagsField.value = (item.tags || []).join(", ");
  featuredField.checked = Boolean(item.destaque);
  form.classList.remove("was-validated");
  formTitle.textContent = "Editando conquista";
  submitButton.textContent = "Salvar alterações";
  cancelButton.classList.remove("d-none");
}

function resetForm() {
  form.reset();
  idField.value = "";
  form.classList.remove("was-validated");
  formTitle.textContent = "Nova conquista";
  submitButton.textContent = "Salvar conquista";
  cancelButton.classList.add("d-none");
}

async function loadItems() {
  items = await request("titulos");
  renderImageOptions();
  renderTable();
}

async function handleSubmit(event) {
  event.preventDefault();

  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

  const payload = buildPayload();
  const id = idField.value;

  try {
    if (id) {
      await sendJson(`titulos/${id}`, "PATCH", payload);
      showMessage(`"${payload.titulo}" foi atualizada.`, "success");
    } else {
      await sendJson("titulos", "POST", payload);
      showMessage(`"${payload.titulo}" foi cadastrada.`, "success");
    }

    resetForm();
    await loadItems();
  } catch (error) {
    showMessage("Não foi possível salvar. Confira se o JSON Server está rodando.", "danger");
  }
}

async function removeItem(item) {
  if (!window.confirm(`Excluir "${item.titulo}"? Não dá pra desfazer.`)) {
    return;
  }

  try {
    await request(`titulos/${item.id}`, { method: "DELETE" });

    if (idField.value === String(item.id)) {
      resetForm();
    }

    showMessage(`"${item.titulo}" foi excluída.`, "success");
    await loadItems();
  } catch (error) {
    showMessage("Não foi possível excluir. Confira se o JSON Server está rodando.", "danger");
  }
}

function handleTableClick(event) {
  const button = event.target.closest("button[data-action]");

  if (!button) {
    return;
  }

  const item = items.find((entry) => String(entry.id) === button.dataset.id);

  if (!item) {
    return;
  }

  if (button.dataset.action === "edit") {
    fillForm(item);
    hideMessage();
    form.scrollIntoView({ behavior: "smooth" });
    return;
  }

  removeItem(item);
}

function handleCancel() {
  resetForm();
  hideMessage();
}

async function init() {
  try {
    categories = await request("categorias");
    renderCategoryOptions();
    await loadItems();
  } catch (error) {
    showMessage("Não foi possível carregar os dados. Confira se o JSON Server está rodando.", "danger");
  }
}

if (pageAllowed) {
  form.addEventListener("submit", handleSubmit);
  cancelButton.addEventListener("click", handleCancel);
  tableBody.addEventListener("click", handleTableClick);
  init();
}
