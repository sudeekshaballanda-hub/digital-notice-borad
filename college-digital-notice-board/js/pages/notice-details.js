// Purpose: Loads and renders a single notice, PDF actions, and related notices.
(async function () {
  "use strict";
  window.NB.accessGuard.apply();
  await window.NB.layout.initializeLayout();
  var utils = window.NB.utils;
  var notices = window.NB.notices;
  var ui = window.NB.ui;
  var id = utils.getUrlParam("id");

  /** Convert a PDF data URL into a temporary download/view object URL. */
  function attachmentUrl(dataUrl) {
    var parts = dataUrl.split(",");
    var bytes = atob(parts[1]);
    var array = new Uint8Array(bytes.length);
    for (var i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
    return URL.createObjectURL(new Blob([array], { type: "application/pdf" }));
  }

  /** Render a missing or unavailable notice state. */
  function unavailable(message) {
    document.getElementById("notice-detail").innerHTML = ui.emptyState("bell", "Notice unavailable", message, '<a class="button button-primary" href="notices.html">Back to Notices</a>');
  }

  /** Render the selected notice details. */
  function render() {
    if (!id) { unavailable("This notice link is missing or invalid."); return; }
    var session = window.NB.adminAuth.getSession();
    var student = window.NB.studentAuth.getSession();
    var result = session ? notices.getNoticeById(id, { asAdmin: true }) : notices.getNoticeById(id, {});
    if (!result.ok) { unavailable(result.error === "Admin login required." ? "This notice is not available." : "This notice is missing or no longer available."); return; }
    var notice = result.data;
    var state = notices.getNoticeState(notice);
    var category = window.NB.config.categories.find(function (item) { return item.id === Number(notice.categoryId); });
    var adminPreview = session ? '<div class="admin-preview-banner"><strong>Admin preview — status: ' + utils.escapeHTML(state.charAt(0).toUpperCase() + state.slice(1)) + '</strong> <a class="button button-small button-secondary" href="admin-dashboard.html#add?edit=' + encodeURIComponent(notice.id) + '">Edit notice</a></div>' : "";
    var urgentBanner = notice.priority === "urgent" ? '<div class="urgent-banner"><strong>Urgent notice</strong> — Please review this announcement promptly.</div>' : "";
    var saveButton = "";
    if (student) {
      var prefs = window.NB.studentPrefs.getPrefs(student.studentId);
      var saved = prefs.savedNoticeIds.indexOf(notice.id) >= 0;
      saveButton = '<button type="button" id="detail-save" class="button button-outline save-button' + (saved ? " saved" : "") + '" data-save="' + encodeURIComponent(notice.id) + '">' + (saved ? "Unsave Notice" : "Save Notice") + "</button>";
    }
    var timeRemaining = state === "active" && notice.expiryDate
      ? (utils.differenceInDays(utils.todayString(), notice.expiryDate) === 0 ? "Expires today" : "Expires in " + utils.differenceInDays(utils.todayString(), notice.expiryDate) + " days")
      : (state === "expired" ? "Expired" : (state === "scheduled" ? "Scheduled" : "No expiry"));
    var attachment = "";
    if (notice.attachment) {
      var url = attachmentUrl(notice.attachment.dataUrl);
      attachment = '<div class="details-sidebar"><h3>Attachment</h3><p>' + window.NB.icons.icon("file", 18) + " " + utils.escapeHTML(notice.attachment.name) + "<br><small>" + utils.formatFileSize(notice.attachment.size) + '</small></p><div class="pdf-actions"><a id="pdf-view" class="button button-primary button-small" href="' + url + '" target="_blank" rel="noopener">View PDF</a><a id="pdf-download" class="button button-secondary button-small" href="' + url + '" download="' + utils.escapeHTML(notice.attachment.name) + '">Download PDF</a></div></div>';
    }
    document.title = notice.title + " | College Digital Notice Board";
    document.getElementById("notice-detail").innerHTML = adminPreview + urgentBanner + '<div class="details-layout"><article class="details-card">' +
      '<div class="notice-card-header">' + ui.categoryBadge(notice.categoryId) + ui.priorityBadge(notice.priority) + (notices.isNew(notice) ? '<span class="badge new-badge">NEW</span>' : "") + '</div>' +
      "<h1>" + utils.escapeHTML(notice.title) + '</h1><p class="notice-description">' + utils.escapeHTML(notice.description) + "</p>" +
      '<p><a class="button button-secondary" href="notices.html">← Back to Notices</a> ' + saveButton + '</p></article>' +
      '<aside>' + attachment + '<div class="details-sidebar details-meta"><dl><div><dt>Publication date</dt><dd>' + utils.formatDate(notice.publishDate) + '</dd></div><div><dt>Expiry date</dt><dd>' + (notice.expiryDate ? utils.formatDate(notice.expiryDate) : "No expiry") + '</dd></div><div><dt>Time remaining</dt><dd>' + utils.escapeHTML(timeRemaining) + "</dd></div></dl></aside></div>";
  }

  ui.refreshAfterStorageChange = render;
  render();
  document.getElementById("notice-detail").addEventListener("click", function (event) {
    var save = event.target.closest("[data-save]");
    if (!save) return;
    window.NB.studentPrefs.toggleSaved(decodeURIComponent(save.dataset.save));
    render();
  });
})();
