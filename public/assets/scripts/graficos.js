const colorsByCategory = {
  continentais: "#c9a343",
  nacionais: "#111111",
  estaduais: "#7a7a74",
  outras: "#e8d9a8"
};
const fallbackColors = ["#a8862e", "#444444", "#b5b5ae", "#f0e6c4"];

const errorBox = document.getElementById("chart-error");
const note = document.getElementById("chart-note");
const refreshButton = document.getElementById("refresh-button");

let categoryChart = null;
let decadeChart = null;

async function fetchChartJson(path) {
  if (isReadOnly) {
    return fetchStatic(path);
  }

  const response = await fetch(`${apiUrl}/${path}`);

  if (!response.ok) {
    throw new Error(`Falha na requisição: ${response.status}`);
  }

  return response.json();
}

function getColor(categoryId, index) {
  return colorsByCategory[categoryId] || fallbackColors[index % fallbackColors.length];
}

function getYear(value) {
  const year = String(value).trim();
  return /^\d{4}$/.test(year) ? Number(year) : null;
}

function getTitleYears(item) {
  if (Array.isArray(item.anosConquistados)) {
    return item.anosConquistados.map(getYear).filter((year) => year !== null);
  }

  const year = getYear(item.ano);
  return year === null ? [] : [year];
}

function getTitleCount(item) {
  return Array.isArray(item.anosConquistados) ? item.anosConquistados.length : 1;
}

function buildEntries(items) {
  return items.flatMap((item) => getTitleYears(item).map((year) => ({ categoria: item.categoria, year })));
}

function getDecade(year) {
  return Math.floor(year / 10) * 10;
}

function buildCategoryData(items, categories) {
  return {
    labels: categories.map((category) => category.nome),
    values: categories.map((category) =>
      items.filter((item) => item.categoria === category.id).reduce((sum, item) => sum + getTitleCount(item), 0)
    ),
    colors: categories.map((category, index) => getColor(category.id, index))
  };
}

function buildDecadeData(items, categories) {
  const entries = buildEntries(items);
  const years = entries.map((entry) => entry.year);

  if (years.length === 0) {
    return { labels: [], datasets: [] };
  }

  const first = getDecade(Math.min(...years));
  const last = getDecade(Math.max(...years));
  const decades = [];

  for (let decade = first; decade <= last; decade += 10) {
    decades.push(decade);
  }

  const datasets = categories.map((category, index) => ({
    label: category.nome,
    data: decades.map(
      (decade) => entries.filter((entry) => entry.categoria === category.id && getDecade(entry.year) === decade).length
    ),
    backgroundColor: getColor(category.id, index),
    borderColor: "#111111",
    borderWidth: 1
  }));

  return { labels: decades.map((decade) => `${decade}s`), datasets };
}

function renderKpis(items) {
  const years = buildEntries(items).map((entry) => entry.year);

  document.getElementById("kpi-total").textContent = items.reduce((sum, item) => sum + getTitleCount(item), 0);
  document.getElementById("kpi-featured").textContent = items.filter((item) => item.destaque).length;
  document.getElementById("kpi-period").textContent =
    years.length > 0 ? `${Math.min(...years)} a ${Math.max(...years)}` : "-";
}

function renderNote(items) {
  if (items.length === 0) {
    note.textContent = "Nenhuma conquista cadastrada ainda. Cadastre algumas na página de cadastro.";
    return;
  }

  const parts = items
    .filter((item) => Array.isArray(item.anosConquistados) && item.anosConquistados.length > 1)
    .map((item) => `${item.titulo} entra com ${item.anosConquistados.length} títulos, cada um na década em que foi conquistado.`);

  const skipped = items.filter((item) => getTitleYears(item).length === 0).map((item) => item.titulo);

  if (skipped.length > 0) {
    parts.push(`Fora do gráfico por década, por não terem um ano específico: ${skipped.join(", ")}.`);
  }

  note.textContent = parts.join(" ");
}

function renderCharts(items, categories) {
  Chart.defaults.font.family = '"Source Sans 3", sans-serif';
  Chart.defaults.font.size = 14;
  Chart.defaults.color = "#111111";

  if (categoryChart) {
    categoryChart.destroy();
  }

  if (decadeChart) {
    decadeChart.destroy();
  }

  const categoryData = buildCategoryData(items, categories);
  const decadeData = buildDecadeData(items, categories);

  categoryChart = new Chart(document.getElementById("category-chart"), {
    type: "pie",
    data: {
      labels: categoryData.labels,
      datasets: [
        {
          data: categoryData.values,
          backgroundColor: categoryData.colors,
          borderColor: "#f5f5f3",
          borderWidth: 3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: (context) => {
              const total = context.dataset.data.reduce((sum, value) => sum + value, 0);
              const percent = total > 0 ? Math.round((context.parsed / total) * 100) : 0;
              return `${context.label}: ${context.parsed} (${percent}%)`;
            }
          }
        }
      }
    }
  });

  decadeChart = new Chart(document.getElementById("decade-chart"), {
    type: "bar",
    data: decadeData,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: {
          stacked: true,
          beginAtZero: true,
          ticks: { precision: 0 },
          title: { display: true, text: "Conquistas" }
        }
      },
      plugins: {
        legend: { position: "bottom" },
        tooltip: { mode: "index", intersect: false }
      }
    }
  });
}

async function loadAndRender() {
  try {
    const [items, categories] = await Promise.all([fetchChartJson("titulos"), fetchChartJson("categorias")]);

    errorBox.className = "alert alert-danger d-none";
    renderKpis(items);
    renderNote(items);
    renderCharts(items, categories);
  } catch (error) {
    errorBox.textContent = "Não foi possível carregar os dados. Confira se o JSON Server está rodando.";
    errorBox.className = "alert alert-danger";
  }
}

refreshButton.addEventListener("click", loadAndRender);

loadAndRender();
