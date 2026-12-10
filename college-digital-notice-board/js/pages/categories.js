// Purpose: Initializes live category cards and active notice totals.
(function () {
  "use strict";
  window.NB.accessGuard.apply();
  window.NB.layout.initializeLayout();
  var notices = window.NB.notices;
  var ui = window.NB.ui;

  /** Render all category cards and the active total. */
  function render() {
    var result = notices.getCategories();
    var categories = result.data;
    var total = categories.reduce(function (sum, category) { return sum + category.count; }, 0);
    document.getElementById("category-total").textContent = total + " active notice" + (total === 1 ? "" : "s") + " across all categories";
    document.getElementById("category-grid").innerHTML = categories.map(function (category) {
      return '<article class="category-card"><div class="category-card-top"><span class="category-icon">' + window.NB.icons.icon(category.icon, 24) + '</span><span class="badge category-badge category-' + category.color + '">' + category.count + " active</span></div>" +
        "<h3>" + window.NB.utils.escapeHTML(category.name) + "</h3><p>" + window.NB.utils.escapeHTML(category.description) + '</p><a class="button button-outline button-small" href="notices.html?category=' + category.id + '">View notices</a></article>';
    }).join("");
  }
  ui.refreshAfterStorageChange = render;
  render();
})();
