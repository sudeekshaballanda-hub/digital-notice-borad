// Purpose: Initializes public notice search, filters, sorting, and URL synchronization.
(async function () {
  "use strict";
  window.NB.accessGuard.apply();
  await window.NB.layout.initializeLayout();
  var utils = window.NB.utils;
  var notices = window.NB.notices;
  var ui = window.NB.ui;
  var search = document.getElementById("notice-search");
  var category = document.getElementById("category-filter");
  var priority = document.getElementById("priority-filter");
  var sort = document.getElementById("sort-filter");
  var params = new URLSearchParams(window.location.search);

  /** Populate the category dropdown with all eight categories. */
  function initCategories() {
    category.innerHTML = '<option value="">All categories</option>' + window.NB.config.categories.map(function (item) {
      return '<option value="' + item.id + '">' + utils.escapeHTML(item.name) + "</option>";
    }).join("");
  }

  /** Synchronize controls with URL parameters. */
  function readControls() {
    search.value = params.get("q") || "";
    category.value = params.get("category") || "";
    priority.value = params.get("priority") || "";
    sort.value = params.get("sort") || "newest";
  }

  /** Update URL parameters and browser history without reloading. */
  function syncUrl() {
    var next = new URLSearchParams();
    if (search.value.trim()) next.set("q", search.value.trim());
    if (category.value) next.set("category", category.value);
    if (priority.value) next.set("priority", priority.value);
    if (sort.value !== "newest") next.set("sort", sort.value);
    history.replaceState(null, "", "notices.html" + (next.toString() ? "?" + next.toString() : ""));
  }

  /** Render public notices with the current filters. */
  function render() {
    syncUrl();
    var result = notices.getPublicNotices({ q: search.value, categoryId: category.value, priority: priority.value, sort: sort.value });
    var all = notices.getPublicNotices({}).data.length;
    var container = document.getElementById("notice-results");
    document.getElementById("result-count").textContent = "Showing " + result.data.length + " of " + all + " notices";
    if (!result.data.length) {
      var hasFilters = search.value || category.value || priority.value;
      container.innerHTML = hasFilters
        ? ui.emptyState("search", "No matching notices", "Try changing or clearing the current filters.", '<button type="button" id="clear-empty" class="button button-primary">Clear filters</button>')
        : ui.emptyState("bell", "No active notices", "There are no active notices to show.");
      var clear = document.getElementById("clear-empty");
      if (clear) clear.addEventListener("click", reset);
    } else {
      container.innerHTML = result.data.map(function (notice) { return ui.noticeCard(notice, { student: Boolean(window.NB.studentAuth.getSession()) }); }).join("");
    }
  }

  /** Clear all public notice filters. */
  function reset() {
    search.value = ""; category.value = ""; priority.value = ""; sort.value = "newest";
    render();
  }

  initCategories();
  if (!window.NB.studentAuth.getSession()) {
    var toolbar = document.querySelector(".toolbar");
    toolbar.insertAdjacentHTML("beforebegin", '<div class="account-banner">Create a free account to save notices and get a personalised dashboard. <a href="student-register.html"><strong>Create Account</strong></a></div>');
  }
  readControls();
  document.querySelector(".clear-search").addEventListener("click", function () { search.value = ""; render(); search.focus(); });
  document.getElementById("reset-filters").addEventListener("click", reset);
  var debounced = utils.debounce(render, 250);
  search.addEventListener("input", debounced);
  category.addEventListener("change", render);
  priority.addEventListener("change", render);
  sort.addEventListener("change", render);
  document.getElementById("notice-results").addEventListener("click", function (event) {
    var save = event.target.closest("[data-save]");
    if (!save) return;
    window.NB.studentPrefs.toggleSaved(save.dataset.save);
    render();
  });
  ui.refreshAfterStorageChange = render;
  render();
})();
