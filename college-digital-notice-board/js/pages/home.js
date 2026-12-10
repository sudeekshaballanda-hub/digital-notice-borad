// Purpose: Initializes the home page with live stats, notices, and categories.
(function () {
  "use strict";
  window.NB.layout.initializeLayout();
  var utils = window.NB.utils;
  var notices = window.NB.notices;
  var ui = window.NB.ui;

  /** Render the live home statistics strip. */
  function renderStats() {
    var publicNotices = notices.getPublicNotices({});
    var all = window.NB.storage.getCollection(window.NB.config.storageKeys.notices);
    var today = utils.todayString();
    var published = all.filter(function (notice) { return notice.status === "published"; }).length;
    var newCount = publicNotices.data.filter(function (notice) { return notices.isNew(notice); }).length;
    var values = [
      [publicNotices.data.length, "Active Notices"],
      [published, "Total Published"],
      [8, "Categories"],
      [newCount, "New This Week"]
    ];
    document.getElementById("home-stats").innerHTML = values.map(function (item) {
      return '<div class="stat-mini"><strong>' + item[0] + "</strong><span>" + item[1] + "</span></div>";
    }).join("");
  }

  /** Render latest and important active notice grids. */
  function renderNotices() {
    var publicList = notices.getPublicNotices({ sort: "newest" }).data;
    var latest = publicList.slice(0, 6);
    document.getElementById("latest-notices").innerHTML = latest.length ? latest.map(function (notice) { return ui.noticeCard(notice); }).join("") : ui.emptyState("bell", "No active notices", "New announcements will appear here.");
    var important = publicList.filter(function (notice) { return notice.priority === "important" || notice.priority === "urgent"; }).sort(function (a, b) {
      if (a.priority !== b.priority) return a.priority === "urgent" ? -1 : 1;
      return b.publishDate.localeCompare(a.publishDate);
    }).slice(0, 6);
    document.getElementById("important-notices").innerHTML = important.length ? important.map(function (notice) { return ui.noticeCard(notice); }).join("") : ui.emptyState("alert", "No important notices", "There are no important or urgent active notices.");
  }

  /** Render the eight live-count category cards. */
  function renderCategories() {
    var result = notices.getCategories();
    document.getElementById("home-categories").innerHTML = result.data.slice(0, 8).map(function (category) {
      return '<article class="category-card"><div class="category-card-top"><span class="category-icon">' + window.NB.icons.icon(category.icon, 24) + '</span><span class="badge category-badge category-' + category.color + '">' + category.count + " active</span></div>" +
        "<h3>" + utils.escapeHTML(category.name) + "</h3><p>" + utils.escapeHTML(category.description) + '</p><a class="button button-outline button-small" href="notices.html?category=' + category.id + '">View notices</a></article>';
    }).join("");
  }

  /** Refresh home content after cross-tab storage changes. */
  function refresh() { renderStats(); renderNotices(); renderCategories(); }
  ui.refreshAfterStorageChange = refresh;
  refresh();
})();
