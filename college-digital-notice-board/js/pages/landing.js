// Purpose: Builds the live premium landing preview and public landing statistics.
(function () {
  "use strict";
  window.NB.accessGuard.apply();
  window.NB.layout.initializeLayout();
  var notices = window.NB.notices;
  var ui = window.NB.ui;
  var utils = window.NB.utils;
  var storage = window.NB.storage;

  /** Render live public statistics and student registration count. */
  function renderStats() {
    var active = notices.getPublicNotices({}).data;
    var month = new Date();
    var monthCount = active.filter(function (notice) {
      var date = utils.parseLocalDate(notice.publishDate);
      return date && date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();
    }).length;
    var students = storage.getCollection(window.NB.config.storageKeys.students).length;
    document.getElementById("home-stats").innerHTML =
      '<div class="stat-mini"><strong>' + active.length + '</strong><span>Active Notices</span></div>' +
      '<div class="stat-mini"><strong>8</strong><span>Categories</span></div>' +
      '<div class="stat-mini"><strong>' + monthCount + '</strong><span>Notices This Month</span></div>' +
      '<div class="stat-mini"><strong>' + students + '</strong><span>Registered Students</span></div>';
  }

  /** Render a stylized, live mini dashboard preview. */
  function renderPreview() {
    var active = notices.getPublicNotices({ sort:"newest" }).data;
    var values = [58,72,44,88,66,76,52,82];
    var bars = values.map(function (value) { return '<div class="preview-bar preview-height-' + value + '"></div>'; }).join("");
    var snippets = active.slice(0,3).map(function (notice) {
      return '<div class="preview-notice"><strong>' + utils.escapeHTML(notice.title) + '</strong><span class="badge priority-' + notice.priority + '">' + notice.priority + '</span></div>';
    }).join("");
    document.getElementById("landing-preview").innerHTML =
      '<div class="preview-top"><strong>Notice Board</strong><span>Live overview</span></div>' +
      '<div class="preview-stats"><div class="preview-stat"><strong>' + active.length + '</strong><span>Active</span></div><div class="preview-stat"><strong>' + active.filter(function(n){return n.priority==="urgent";}).length + '</strong><span>Urgent</span></div><div class="preview-stat"><strong>' + active.filter(function(n){return notices.isNew(n);}).length + '</strong><span>New</span></div></div>' +
      '<div class="preview-chart" aria-label="Weekly activity chart">' + bars + '</div>' + snippets;
  }

  /** Render latest, important and category sections. */
  function renderSections() {
    var active = notices.getPublicNotices({ sort:"newest" }).data;
    var urgent = active.filter(function (notice) { return notice.priority === "urgent"; });
    var highlight = urgent[0] || active.filter(function (notice) { return notice.priority === "important"; })[0];
    document.getElementById("important-announcement").innerHTML = highlight
      ? '<div class="announcement-strip"><div><strong>Important announcement</strong><br>' + utils.escapeHTML(highlight.title) + '</div><a class="button button-small button-outline" href="notice-details.html?id=' + encodeURIComponent(highlight.id) + '">Read more</a></div>' : "";
    var latest = active.slice(0,6);
    document.getElementById("latest-notices").innerHTML = latest.length ? latest.map(function (notice) { return ui.noticeCard(notice); }).join("") : ui.emptyState("bell","No active notices","New announcements will appear here.");
    var important = active.filter(function (notice) { return notice.priority === "important" || notice.priority === "urgent"; }).slice(0,6);
    document.getElementById("important-notices").innerHTML = important.length ? important.map(function (notice) { return ui.noticeCard(notice); }).join("") : ui.emptyState("alert","No important notices","There are no important or urgent notices.");
    var categories = notices.getCategories().data;
    document.getElementById("home-categories").innerHTML = categories.map(function (category) {
      return '<article class="category-card"><div class="category-card-top"><span class="category-icon">' + window.NB.icons.icon(category.icon,24) + '</span><span class="badge category-badge category-' + category.color + '">' + category.count + ' active</span></div><h3>' + utils.escapeHTML(category.name) + '</h3><p>' + utils.escapeHTML(category.description) + '</p><a class="button button-outline button-small" href="notices.html?category=' + category.id + '">View notices</a></article>';
    }).join("");
  }

  /** Refresh live landing content after storage changes. */
  function refresh() { renderStats(); renderPreview(); renderSections(); }
  ui.refreshAfterStorageChange = refresh;
  refresh();
})();
