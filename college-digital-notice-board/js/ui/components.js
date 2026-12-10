// Purpose: Provides reusable cards, badges, toasts, modals, loaders, and empty states.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var utils = window.NB.utils;
  var notices = window.NB.notices;

  /** Render a category pill. */
  function categoryBadge(categoryId) {
    var category = window.NB.config.categories.find(function (item) { return item.id === Number(categoryId); });
    if (!category) return "";
    return '<span class="badge category-badge category-' + category.color + '">' + utils.escapeHTML(category.name) + "</span>";
  }

  /** Render a priority badge. */
  function priorityBadge(priority) {
    var label = priority.charAt(0).toUpperCase() + priority.slice(1);
    return '<span class="badge priority-' + priority + '">' + (priority === "urgent" ? '<span class="badge-icon">' + window.NB.icons.icon("alert", 14) + "</span>" : "") + utils.escapeHTML(label) + "</span>";
  }

  /** Render a notice card for public and admin previews. */
  function noticeCard(notice, options) {
    var state = notices.getNoticeState(notice);
    var category = window.NB.config.categories.find(function (item) { return item.id === Number(notice.categoryId); });
    var preview = utils.escapeHTML(notice.description.length > 140 ? notice.description.slice(0, 140).trim() + "…" : notice.description);
    var expiryHint = "";
    if (state === "active" && notice.expiryDate) {
      var days = utils.differenceInDays(utils.todayString(), notice.expiryDate);
      if (days >= 0 && days <= 7) expiryHint = '<span class="expiry-hint">' + (days === 0 ? "Expires today" : "Expires in " + days + " day" + (days === 1 ? "" : "s")) + "</span>";
    }
    var stateBadge = "";
    if (options && options.admin) stateBadge = '<span class="badge state-' + state + '">' + state.charAt(0).toUpperCase() + state.slice(1) + "</span>";
    var cardClass = "notice-card priority-border-" + notice.priority + (state === "expired" ? " expired-card" : "");
    var saveButton = "";
    if (options && options.student) {
      var session = window.NB.studentAuth && window.NB.studentAuth.getSession();
      var prefs = session ? window.NB.studentPrefs.getPrefs(session.studentId) : { savedNoticeIds: [] };
      var saved = prefs.savedNoticeIds.indexOf(notice.id) >= 0;
      saveButton = '<button type="button" class="button button-small button-outline save-button' + (saved ? " saved" : "") + '" data-save="' + utils.escapeHTML(notice.id) + '" aria-label="' + (saved ? "Unsave notice" : "Save notice") + '">' + window.NB.icons.icon(saved ? "tag" : "tag",16) + (saved ? " Saved" : " Save") + "</button>";
    }
    return '<article class="' + cardClass + '">' +
      '<div class="notice-card-header">' + categoryBadge(notice.categoryId) + stateBadge +
      (notices.isNew(notice) ? '<span class="badge new-badge">NEW</span>' : "") + "</div>" +
      '<h3>' + utils.escapeHTML(notice.title) + "</h3>" +
      '<p class="notice-preview">' + preview.replace(/\n/g, "<br>") + "</p>" +
      '<div class="notice-meta"><span>' + window.NB.icons.icon("calendar", 16) + " " + utils.formatDate(notice.publishDate) + "</span>" +
      "<span>" + (notice.expiryDate ? window.NB.icons.icon("clock", 16) + " " + utils.formatDate(notice.expiryDate) : "No expiry") + "</span></div>" +
      '<div class="notice-card-footer">' + priorityBadge(notice.priority) +
      (notice.attachment ? '<span class="attachment-indicator" title="PDF attachment">' + window.NB.icons.icon("file", 17) + "</span>" : "") +
      '<div>' + expiryHint + saveButton + '<a class="button button-primary button-small" href="notice-details.html?id=' + encodeURIComponent(notice.id) + '">View Details</a></div></div>' +
      "</article>";
  }

  /** Show a dismissible toast in an aria-live region. */
  function toast(message, type) {
    var region = document.getElementById("toast-region");
    if (!region) {
      region = document.createElement("div");
      region.id = "toast-region";
      region.className = "toast-region";
      region.setAttribute("aria-live", "polite");
      document.body.appendChild(region);
    }
    var item = document.createElement("div");
    item.className = "toast toast-" + (type || "info");
    item.innerHTML = '<span>' + utils.escapeHTML(message) + '</span><button class="toast-close" type="button" aria-label="Close notification">' + window.NB.icons.icon("close", 16) + "</button>";
    region.appendChild(item);
    var close = function () { item.remove(); };
    item.querySelector("button").addEventListener("click", close);
    setTimeout(close, 5000);
  }

  /** Open a focus-trapped confirmation modal and resolve to the chosen result. */
  function confirmModal(title, message, confirmLabel) {
    return new Promise(function (resolve) {
      var overlay = document.createElement("div");
      overlay.className = "modal-backdrop";
      overlay.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><h2 id="modal-title">' + utils.escapeHTML(title) +
        '</h2><p>' + utils.escapeHTML(message) + '</p><div class="modal-actions"><button type="button" class="button button-secondary" data-action="cancel">Cancel</button><button type="button" class="button button-danger" data-action="confirm">' + utils.escapeHTML(confirmLabel || "Confirm") + "</button></div></div>";
      document.body.appendChild(overlay);
      var previous = document.activeElement;
      var cancel = overlay.querySelector('[data-action="cancel"]');
      var confirm = overlay.querySelector('[data-action="confirm"]');
      cancel.focus();
      function finish(value) {
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        previous && previous.focus();
        resolve(value);
      }
      function onKey(event) {
        if (event.key === "Escape") finish(false);
        if (event.key === "Tab") {
          var focusable = overlay.querySelectorAll("button");
          if (event.shiftKey && document.activeElement === focusable[0]) {
            event.preventDefault();
            focusable[focusable.length - 1].focus();
          } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
            event.preventDefault();
            focusable[0].focus();
          }
        }
      }
      cancel.addEventListener("click", function () { finish(false); });
      confirm.addEventListener("click", function () { finish(true); });
      overlay.addEventListener("mousedown", function (event) { if (event.target === overlay) finish(false); });
      document.addEventListener("keydown", onKey);
    });
  }

  /** Render a loading spinner. */
  function loader(label) {
    return '<div class="loader-wrap" role="status"><span class="spinner"></span><span>' + utils.escapeHTML(label || "Loading…") + "</span></div>";
  }

  /** Render a reusable empty state. */
  function emptyState(iconName, title, message, actionHtml) {
    return '<div class="empty-state"><div class="empty-icon">' + window.NB.icons.icon(iconName || "bell", 32) + "</div><h3>" + utils.escapeHTML(title) +
      "</h3><p>" + utils.escapeHTML(message) + "</p>" + (actionHtml || "") + "</div>";
  }

  /** Render skeleton cards for first loading. */
  function skeletonCards(count) {
    var html = "";
    for (var i = 0; i < (count || 6); i++) html += '<div class="notice-card skeleton-card"><span></span><span></span><span></span><span></span></div>';
    return html;
  }

  window.NB.ui = window.NB.ui || {};
  window.NB.ui.categoryBadge = categoryBadge;
  window.NB.ui.priorityBadge = priorityBadge;
  window.NB.ui.noticeCard = noticeCard;
  window.NB.ui.toast = toast;
  window.NB.ui.confirmModal = confirmModal;
  window.NB.ui.loader = loader;
  window.NB.ui.emptyState = emptyState;
  window.NB.ui.skeletonCards = skeletonCards;
})();
