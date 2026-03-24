const API_BASE = "https://davids-restaurant.herokuapp.com";
const mainContent = document.getElementById("main-content");
const homeLink = document.getElementById("home-link");

let cachedCategories = [];

homeLink.addEventListener("click", function (e) {
  e.preventDefault();
  renderHome();
});

document.addEventListener("DOMContentLoaded", init);

async function init() {
  renderLoading();
  try {
    cachedCategories = await getCategories();
    renderHome();
  } catch (err) {
    renderError("Could not load restaurant data. Please refresh the page.");
    console.error(err);
  }
}

async function getCategories() {
  const response = await fetch(API_BASE + "/categories.json");
  if (!response.ok) {
    throw new Error("Failed to load categories");
  }
  return response.json();
}

async function getMenuItems(shortName) {
  const response = await fetch(API_BASE + "/menu_items.json?category=" + encodeURIComponent(shortName));
  if (!response.ok) {
    throw new Error("Failed to load menu items");
  }
  return response.json();
}

function renderLoading() {
  mainContent.innerHTML = '<div class="container"><div class="loading">Loading...</div></div>';
}

function renderError(message) {
  mainContent.innerHTML = '<div class="container"><div class="error">' + escapeHtml(message) + '</div></div>';
}

function renderHome() {
  mainContent.innerHTML = `
    <section class="container">
      <h1 class="hero-title">Welcome to David Chu's China Bistro</h1>
      <div class="tiles">
        <a href="#" class="tile" id="menu-tile">Menu</a>
        <a href="#" class="tile secondary" id="specials-tile">Specials</a>
        <a href="https://maps.google.com/?q=David+Chu%27s+China+Bistro+Baltimore" target="_blank" rel="noopener" class="tile tertiary">Map</a>
      </div>
      <div class="note">
        Click <strong>Specials</strong> several times. Each time it should usually open a different random category page.
      </div>
    </section>
  `;

  document.getElementById("specials-tile").addEventListener("click", async function (e) {
    e.preventDefault();
    await loadRandomCategoryPage();
  });

  document.getElementById("menu-tile").addEventListener("click", async function (e) {
    e.preventDefault();
    await loadRandomCategoryPage();
  });
}

function chooseRandomCategory(categories) {
  const randomIndex = Math.floor(Math.random() * categories.length);
  return categories[randomIndex];
}

async function loadRandomCategoryPage() {
  try {
    renderLoading();
    if (!cachedCategories.length) {
      cachedCategories = await getCategories();
    }
    const category = chooseRandomCategory(cachedCategories);
    const data = await getMenuItems(category.short_name);
    renderCategoryPage(data);
  } catch (err) {
    renderError("Could not load a random category. Please try again.");
    console.error(err);
  }
}

function renderCategoryPage(data) {
  const categoryName = data.category ? data.category.name : "Category";
  const categoryShort = data.category ? data.category.short_name : "";
  const items = Array.isArray(data.menu_items) ? data.menu_items : [];

  const itemsHtml = items.map(function (item) {
    const name = escapeHtml(item.name || "");
    const shortName = escapeHtml(item.short_name || "");
    const description = escapeHtml(item.description || "No description");
    const price = getPrice(item);
    return `
      <article class="card">
        <h3>${shortName} — ${name}</h3>
        <div class="price">${price}</div>
        <div class="description">${description}</div>
      </article>
    `;
  }).join("");

  mainContent.innerHTML = `
    <section class="container">
      <div class="back-row">
        <a href="#" class="back-btn" id="back-home">← Back to Home</a>
      </div>
      <h1 class="category-title">${escapeHtml(categoryName)} (${escapeHtml(categoryShort)})</h1>
      <div class="category-note">Random category loaded from the Specials tile</div>
      <div class="items">
        ${itemsHtml || '<div class="card">No items found.</div>'}
      </div>
    </section>
  `;

  document.getElementById("back-home").addEventListener("click", function (e) {
    e.preventDefault();
    renderHome();
  });
}

function getPrice(item) {
  const value = item.price_small ?? item.price_large ?? item.price_small_lunch ?? item.price_large_lunch;
  if (value === undefined || value === null || value === "") {
    return "Price not listed";
  }
  return "$" + value;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
