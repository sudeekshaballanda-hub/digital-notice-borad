// Purpose: Implements the protected admin dashboard, notice form, and management table.
(function () {
  "use strict";
  var auth = window.NB.auth;
  if (!auth.guard()) return;
  document.body.classList.remove("dashboard-body");
  var storage = window.NB.storage;
  var config = window.NB.config;
  var utils = window.NB.utils;
  var notices = window.NB.notices;
  var validation = window.NB.validation;
  var ui = window.NB.ui;
  var icons = window.NB.icons;

  var editId = null;
  var currentAttachment = null;
  var unsaved = false;

  /** Initialize dashboard category selectors. */
  function initCategorySelectors() {
    var options = '<option value="">All categories</option>' + config.categories.map(function (category) {
      return '<option value="' + category.id + '">' + utils.escapeHTML(category.name) + "</option>";
    }).join("");
    document.getElementById("manage-category").innerHTML = options;
    document.getElementById("notice-category").innerHTML = '<option value="">Choose category</option>' + config.categories.map(function (category) {
      return '<option value="' + category.id + '">' + utils.escapeHTML(category.name) + "</option>";
    }).join("");
  }

  /** Render one dashboard stat card. */
  function statCard(label, value) {
    return '<article class="stat-card"><strong>' + value + "</strong><span>" + utils.escapeHTML(label) + "</span></article>";
  }

  /** Refresh all overview statistics and lists. */
  function renderOverview() {
    var result = notices.getDashboardStats();
    if (!result.ok) return;
    var stats = result.data;
    document.getElementById("dashboard-stats").innerHTML =
      statCard("Total Notices", stats.total) + statCard("Published", stats.published) +
      statCard("Active", stats.active) + statCard("Drafts", stats.drafts) +
      statCard("Scheduled", stats.scheduled) + statCard("Expired", stats.expired) +
      statCard("Urgent (active)", stats.urgentActive) + statCard("Attachments", stats.attachments);
    var max = Math.max.apply(null, stats.categories.map(function (item) { return item.count; }).concat([1]));
    document.getElementById("category-chart").innerHTML = stats.categories.map(function (item) {
      return '<div class="bar-row"><span>' + utils.escapeHTML(item.name) + '</span><div class="bar-track"><div class="bar-fill" data-width="' + Math.round(item.count / max * 100) + '"></div></div><strong>' + item.count + "</strong></div>";
    }).join("");
    document.querySelectorAll("#category-chart .bar-fill").forEach(function (bar) {
      bar.style.width = bar.dataset.width + "%";
    });
    var priorityChart = document.getElementById("priority-chart");
    if (priorityChart) priorityChart.innerHTML = stats.priorities.map(function (item) {
      var label = item.priority.charAt(0).toUpperCase() + item.priority.slice(1);
      return '<div class="priority-list-row"><span>' + ui.priorityBadge(item.priority) + "</span><strong>" + item.count + "</strong></div>";
    }).join("");
    document.getElementById("expiring-list").innerHTML = stats.expiring.length ? stats.expiring.map(function (notice) {
      return '<div class="expiring-item"><span>' + utils.escapeHTML(notice.title) + "</span><a class=\"button button-small button-secondary\" href=\"admin-dashboard.html#add?edit=" + encodeURIComponent(notice.id) + "\">Edit</a></div>";
    }).join("") : ui.emptyState("clock", "Nothing expiring", "No active notices expire within seven days.");
    document.getElementById("recent-list").innerHTML = stats.recent.length ? stats.recent.map(function (notice) {
      return '<div class="recent-item"><span>' + utils.escapeHTML(notice.title) + "<br><small>" + utils.formatDate(notice.updatedAt, true) + '</small></span><a class="button button-small button-secondary" href="admin-dashboard.html#add?edit=' + encodeURIComponent(notice.id) + '">Edit</a></div>';
    }).join("") : ui.emptyState("bell", "No notices", "Add your first notice.");
  }

  /** Switch the visible dashboard section and update the hash. */
  function showSection(section, updateHash) {
    if (!["overview", "add", "manage", "analytics"].includes(section)) section = "overview";
    if (updateHash !== false) history.replaceState(null, "", "admin-dashboard.html#" + section);
    document.querySelectorAll(".dashboard-section").forEach(function (element) { element.classList.remove("active"); });
    document.getElementById("section-" + section).classList.add("active");
    document.querySelectorAll("[data-section]").forEach(function (button) {
      button.classList.toggle("active", button.dataset.section === section);
    });
    if (section === "overview") renderOverview();
    if (section === "manage") renderManage();
  }

  /** Read the hash and activate edit mode when an edit ID is present. */
  function applyRoute() {
    var hash = window.location.hash.slice(1);
    var section = hash.split("?")[0] || "overview";
    var editMatch = hash.match(/[?&]edit=([^&]+)/);
    showSection(section, false);
    if (section === "add" && editMatch) loadEdit(decodeURIComponent(editMatch[1]));
  }

  /** Reset form state and prepare a clean add view. */
  function resetForm() {
    editId = null;
    currentAttachment = null;
    unsaved = false;
    document.getElementById("notice-form").reset();
    document.getElementById("notice-publish").value = utils.todayString();
    document.querySelector('input[name="priority"][value="normal"]').checked = true;
    document.getElementById("notice-form-heading").textContent = "Add Notice";
    document.getElementById("publish-notice").textContent = "Publish Notice";
    document.getElementById("draft-notice").textContent = "Save as Draft";
    document.getElementById("cancel-edit").textContent = "Cancel";
    document.getElementById("title-counter").textContent = "0/150";
    document.getElementById("description-counter").textContent = "0/5000";
    document.getElementById("attachment-preview").innerHTML = "";
    clearFormErrors();
  }

  /** Populate the form for editing an existing notice. */
  function loadEdit(id) {
    var result = notices.getNoticeById(id, { asAdmin: true });
    if (!result.ok) { ui.toast(result.error, "error"); resetForm(); return; }
    editId = id;
    unsaved = false;
    var notice = result.data;
    currentAttachment = notice.attachment;
    document.getElementById("notice-form-heading").textContent = "Edit Notice";
    document.getElementById("notice-title").value = notice.title;
    document.getElementById("notice-description").value = notice.description;
    document.getElementById("notice-category").value = String(notice.categoryId);
    document.querySelector('input[name="priority"][value="' + notice.priority + '"]').checked = true;
    document.getElementById("notice-publish").value = notice.publishDate;
    document.getElementById("notice-expiry").value = notice.expiryDate || "";
    document.getElementById("title-counter").textContent = notice.title.length + "/150";
    document.getElementById("description-counter").textContent = notice.description.length + "/5000";
    document.getElementById("publish-notice").textContent = "Update Notice";
    document.getElementById("draft-notice").textContent = "Save as Draft";
    renderAttachmentPreview();
  }

  /** Clear inline form validation messages. */
  function clearFormErrors() {
    ["title", "description", "categoryId", "priority", "publishDate", "expiryDate", "attachment"].forEach(function (name) {
      var error = document.getElementById(name + "-error");
      if (error) error.textContent = "";
    });
    document.querySelectorAll("#notice-form input, #notice-form select, #notice-form textarea").forEach(function (field) { field.classList.remove("invalid"); });
  }

  /** Display service validation errors and focus the first invalid field. */
  function showFormErrors(fieldErrors) {
    clearFormErrors();
    Object.keys(fieldErrors).forEach(function (name) {
      var error = document.getElementById(name + "-error");
      if (error) error.textContent = fieldErrors[name];
      var field = document.querySelector('[name="' + name + '"], #notice-' + name);
      if (field) field.classList.add("invalid");
    });
    var first = document.querySelector("#notice-form .invalid");
    if (first) first.focus();
  }

  /** Collect form values and perform the chosen create/update action. */
  async function saveNotice(status) {
    clearFormErrors();
    var data = {
      title: document.getElementById("notice-title").value,
      description: document.getElementById("notice-description").value,
      categoryId: document.getElementById("notice-category").value,
      priority: document.querySelector('input[name="priority"]:checked').value,
      publishDate: document.getElementById("notice-publish").value,
      expiryDate: document.getElementById("notice-expiry").value,
      attachment: currentAttachment,
      status: status
    };
    var result = validation.validateNotice(data, status);
    if (!result.valid) { showFormErrors(result.errors); ui.toast("Please correct the highlighted fields.", "error"); return; }
    var wasEdit = Boolean(editId);
    var saved = editId ? notices.updateNotice(editId, data) : notices.createNotice(data);
    if (!saved.ok) {
      if (saved.fieldErrors) showFormErrors(saved.fieldErrors);
      ui.toast(saved.error, "error");
      return;
    }
    unsaved = false;
    resetForm();
    ui.toast(wasEdit ? "Notice updated successfully." : (status === "draft" ? "Notice saved as draft." : "Notice published successfully."), "success");
    showSection("manage");
  }

  /** Validate and read a PDF file through FileReader. */
  function handlePdf(file) {
    var error = "";
    if (!file) return;
    if (file.type !== "application/pdf" || !/\.pdf$/i.test(file.name)) error = "Only PDF files are allowed.";
    else if (file.size > config.maxPdfBytes) error = "PDF must be 1 MB or smaller.";
    if (error) { document.getElementById("attachment-error").textContent = error; ui.toast(error, "error"); return; }
    document.getElementById("attachment-error").textContent = "";
    document.getElementById("attachment-preview").innerHTML = '<div class="loader-wrap"><span class="spinner"></span><span>Reading PDF…</span></div>';
    var reader = new FileReader();
    reader.onload = function () {
      currentAttachment = { name: file.name, type: "application/pdf", size: file.size, dataUrl: reader.result };
      unsaved = true;
      renderAttachmentPreview();
    };
    reader.onerror = function () { ui.toast("Unable to read the PDF file.", "error"); };
    reader.readAsDataURL(file);
  }

  /** Render the selected or existing PDF attachment preview. */
  function renderAttachmentPreview() {
    var preview = document.getElementById("attachment-preview");
    if (!currentAttachment) { preview.innerHTML = ""; return; }
    preview.innerHTML = '<div class="attachment-preview"><span>' + icons.icon("file", 18) + " " + utils.escapeHTML(currentAttachment.name) + " · " + utils.formatFileSize(currentAttachment.size) + '</span><button type="button" id="remove-attachment" class="button button-danger button-small">Remove</button></div>';
    document.getElementById("remove-attachment").addEventListener("click", function () {
      currentAttachment = null;
      unsaved = true;
      renderAttachmentPreview();
    });
  }

  /** Render the admin manage table or stacked mobile cards. */
  function renderManage() {
    var filters = {
      q: document.getElementById("manage-search").value,
      categoryId: document.getElementById("manage-category").value,
      priority: document.getElementById("manage-priority").value,
      state: document.getElementById("manage-state").value,
      sort: document.getElementById("manage-sort").value
    };
    var result = notices.getAllNotices(filters);
    if (!result.ok) return;
    var allCount = storage.getCollection(config.storageKeys.notices).length;
    document.getElementById("manage-count").textContent = "Showing " + result.data.length + " of " + allCount + " notices";
    var container = document.getElementById("manage-results");
    if (!allCount) {
      container.innerHTML = ui.emptyState("bell", "No notices", "Add a notice or reset the demo data.");
      return;
    }
    if (!result.data.length) {
      container.innerHTML = ui.emptyState("search", "No matching notices", "Try changing or clearing the filters.");
      return;
    }
    var rows = result.data.map(function (notice) {
      var state = notices.getNoticeState(notice);
      var category = config.categories.find(function (item) { return item.id === notice.categoryId; });
      return '<tr><td data-label="Title"><strong>' + utils.escapeHTML(notice.title) + "</strong>" + (notices.isNew(notice) ? ' <span class="badge new-badge">NEW</span>' : "") + (notice.attachment ? " " + icons.icon("file", 15) : "") +
        '</td><td data-label="Category">' + utils.escapeHTML(category ? category.name : "Unknown") +
        '</td><td data-label="Priority">' + ui.priorityBadge(notice.priority) +
        '</td><td data-label="Publish">' + utils.formatDate(notice.publishDate) +
        '</td><td data-label="Expiry">' + (notice.expiryDate ? utils.formatDate(notice.expiryDate) : "No expiry") +
        '</td><td data-label="State"><span class="badge state-' + state + '">' + state.charAt(0).toUpperCase() + state.slice(1) + "</span>" +
        '</td><td data-label="Actions"><div class="table-actions"><a class="button button-secondary button-small" href="notice-details.html?id=' + encodeURIComponent(notice.id) + '">View</a><button type="button" class="button button-secondary button-small" data-edit="' + utils.escapeHTML(notice.id) + '">Edit</button><button type="button" class="button button-secondary button-small" data-status="' + utils.escapeHTML(notice.id) + '">' + (notice.status === "draft" ? "Publish" : "Unpublish") + '</button><button type="button" class="button button-danger button-small" data-delete="' + utils.escapeHTML(notice.id) + '">Delete</button></div></td></tr>';
    }).join("");
    container.innerHTML = '<div class="table-wrap"><table class="admin-table"><thead><tr><th>Title</th><th>Category</th><th>Priority</th><th>Publish Date</th><th>Expiry Date</th><th>State</th><th>Actions</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
  }

  /** Reset manage-list filters. */
  function resetManage() {
    document.getElementById("manage-search").value = "";
    document.getElementById("manage-category").value = "";
    document.getElementById("manage-priority").value = "";
    document.getElementById("manage-state").value = "";
    document.getElementById("manage-sort").value = "newest";
    renderManage();
  }

  initCategorySelectors();
  document.getElementById("dashboard-greeting").textContent = "Welcome, " + (auth.getSession().username || "admin");
  document.getElementById("dashboard-date").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  document.getElementById("dashboard-menu").innerHTML = icons.icon("menu", 20);
  document.getElementById("dashboard-menu").addEventListener("click", function () {
    document.getElementById("dashboard-sidebar").classList.toggle("open");
  });
  document.querySelectorAll("[data-section]").forEach(function (button) {
    button.addEventListener("click", async function () {
      if (unsaved) {
        var discard = await ui.confirmModal("Discard unsaved changes?", "Your current form changes will be lost.", "Discard");
        if (!discard) return;
      }
      unsaved = false;
      showSection(button.dataset.section);
      if (button.dataset.section === "add") resetForm();
    });
  });
  document.querySelectorAll("[data-go-section]").forEach(function (button) {
    button.addEventListener("click", function () { showSection(button.dataset.goSection); });
  });
  function applyThemeButton(button) {
    if (!button) return;
    button.innerHTML = document.documentElement.dataset.theme === "dark" ? icons.icon("sun", 19) : icons.icon("moon", 19);
  }
  ["dashboard-theme", "dashboard-top-theme"].forEach(function (id) {
    var button = document.getElementById(id);
    if (!button) return;
    applyThemeButton(button);
    button.addEventListener("click", function () {
      var theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      window.NB.layout.applyTheme(theme);
      applyThemeButton(document.getElementById("dashboard-theme"));
      applyThemeButton(document.getElementById("dashboard-top-theme"));
    });
  });
  document.getElementById("dashboard-logout").addEventListener("click", async function () {
    var confirmed = await ui.confirmModal("Confirm logout", "You will be signed out of the admin area.", "Logout");
    if (!confirmed) return;
    auth.logout();
    window.location.href = "admin-login.html";
  });
  document.getElementById("reset-demo").addEventListener("click", async function () {
    var confirmed = await ui.confirmModal("Reset demo data?", "This restores all categories and seed notices.", "Reset");
    if (!confirmed) return;
    notices.resetDemoData(false);
    ui.toast("Demo data restored.", "success");
    renderOverview();
  });

  var form = document.getElementById("notice-form");
  document.getElementById("notice-publish").value = utils.todayString();
  document.getElementById("notice-title").addEventListener("input", function (event) {
    unsaved = true;
    document.getElementById("title-counter").textContent = event.target.value.length + "/150";
  });
  document.getElementById("notice-description").addEventListener("input", function (event) {
    unsaved = true;
    document.getElementById("description-counter").textContent = event.target.value.length + "/5000";
  });
  form.addEventListener("input", function () { unsaved = true; });
  form.addEventListener("submit", function (event) { event.preventDefault(); saveNotice("published"); });
  document.getElementById("draft-notice").addEventListener("click", function () { saveNotice("draft"); });
  document.getElementById("cancel-edit").addEventListener("click", async function () {
    if (unsaved) {
      var discard = await ui.confirmModal("Discard unsaved changes?", "Your current form changes will be lost.", "Discard");
      if (!discard) return;
    }
    resetForm();
    showSection("manage");
  });

  var dropZone = document.getElementById("pdf-drop-zone");
  var fileInput = document.getElementById("pdf-file");
  dropZone.addEventListener("click", function () { fileInput.click(); });
  dropZone.addEventListener("keydown", function (event) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); fileInput.click(); } });
  fileInput.addEventListener("change", function () { handlePdf(fileInput.files[0]); });
  ["dragenter", "dragover"].forEach(function (name) { dropZone.addEventListener(name, function (event) { event.preventDefault(); dropZone.classList.add("dragging"); }); });
  ["dragleave", "drop"].forEach(function (name) { dropZone.addEventListener(name, function (event) { event.preventDefault(); dropZone.classList.remove("dragging"); }); });
  dropZone.addEventListener("drop", function (event) { handlePdf(event.dataTransfer.files[0]); });

  ["manage-search", "manage-category", "manage-priority", "manage-state", "manage-sort"].forEach(function (id) {
    document.getElementById(id).addEventListener(id === "manage-search" ? "input" : "change", id === "manage-search" ? utils.debounce(renderManage, 250) : renderManage);
  });
  document.getElementById("manage-reset").addEventListener("click", resetManage);
  document.getElementById("manage-results").addEventListener("click", async function (event) {
    var editButton = event.target.closest("[data-edit]");
    var statusButton = event.target.closest("[data-status]");
    var deleteButton = event.target.closest("[data-delete]");
    if (editButton) {
      if (unsaved) {
        var discard = await ui.confirmModal("Discard unsaved changes?", "Your current form changes will be lost.", "Discard");
        if (!discard) return;
      }
      showSection("add");
      history.replaceState(null, "", "admin-dashboard.html#add?edit=" + encodeURIComponent(editButton.dataset.edit));
      loadEdit(editButton.dataset.edit);
    } else if (statusButton) {
      var notice = storage.getCollection(config.storageKeys.notices).find(function (item) { return item.id === statusButton.dataset.status; });
      var nextStatus = notice.status === "draft" ? "published" : "draft";
      var changed = notices.setNoticeStatus(notice.id, nextStatus);
      if (changed.ok) { ui.toast(nextStatus === "published" ? "Notice published." : "Notice moved to draft.", "success"); refreshDashboard(); }
      else ui.toast(changed.error, "error");
    } else if (deleteButton) {
      var removeNotice = storage.getCollection(config.storageKeys.notices).find(function (item) { return item.id === deleteButton.dataset.delete; });
      var confirmed = await ui.confirmModal("Delete notice?", '"' + removeNotice.title + '" will be permanently deleted. This action cannot be undone.', "Delete");
      if (!confirmed) return;
      var deleted = notices.deleteNotice(removeNotice.id);
      if (deleted.ok) { ui.toast("Notice deleted.", "success"); refreshDashboard(); }
      else ui.toast(deleted.error, "error");
    }
  });

  /** Refresh every dashboard view after a storage or action change. */
  function refreshDashboard() {
    renderOverview();
    renderManage();
  }
  window.NB.adminDashboardRefresh = refreshDashboard;
  ui.refreshAfterStorageChange = refreshDashboard;
  window.addEventListener("hashchange", applyRoute);
  window.addEventListener("beforeunload", function (event) {
    if (unsaved) { event.preventDefault(); event.returnValue = ""; }
  });
  applyRoute();
  if (!window.location.hash) showSection("overview");
})();
