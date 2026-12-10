// Purpose: Provides the protected student dashboard and embedded notice browser.
(async function () {
  "use strict";
  if (!await window.NB.accessGuard.apply()) return;
  var session = window.NB.studentAuth.getSession();
  var profileResult = await window.NB.studentAuth.getProfile();
  if (!profileResult.ok) {
    window.NB.ui.toast(profileResult.error, "error");
    return;
  }
  var account = profileResult.data;
  var notices = window.NB.notices;
  var ui = window.NB.ui;
  var utils = window.NB.utils;

  /** Render the personalized greeting and profile chips. */
  function renderHeader() {
    var hour = new Date().getHours();
    var greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    document.getElementById("student-greeting").textContent = greeting + ", " + account.fullName.split(" ")[0];
    document.getElementById("student-date").textContent = new Date().toLocaleDateString("en-IN",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});
    document.getElementById("student-chips").innerHTML =
      '<span class="student-chip">' + utils.escapeHTML(account.department) + '</span><span class="student-chip">' + utils.escapeHTML(account.course) + '</span><span class="student-chip">' + utils.escapeHTML(account.semester) + '</span>';
  }

  /** Render dashboard counts and the saved-notice total. */
  function renderStats() {
    var active = notices.getPublicNotices({}).data;
    var prefs = window.NB.studentPrefs.getPrefs(session.studentId);
    var expiring = active.filter(function (notice) { return notice.expiryDate && utils.differenceInDays(utils.todayString(),notice.expiryDate) >= 0 && utils.differenceInDays(utils.todayString(),notice.expiryDate) <= 7; }).length;
    var prefsVisit = prefs.lastVisit ? utils.parseLocalDate(prefs.lastVisit.slice(0,10)) : null;
    var newSinceVisit = prefsVisit ? active.filter(function (notice) { var published = utils.parseLocalDate(notice.publishDate); return published >= prefsVisit; }).length : active.filter(function (notice) { return notices.isNew(notice); }).length;
    var values = [
      ["Active Notices",active.length],["Urgent Now",active.filter(function(n){return n.priority==="urgent";}).length],
      ["Expiring Within 7 Days",expiring],["New Since Your Last Visit",newSinceVisit],
      ["Saved Notices",(prefs.savedNoticeIds || []).length]
    ];
    document.getElementById("student-stats").innerHTML = values.map(function (value) { return '<article class="stat-card"><strong>' + value[1] + '</strong><span>' + value[0] + '</span></article>'; }).join("");
  }

  /** Populate the embedded notice browser. */
  function populateCategory() {
    document.getElementById("student-category").innerHTML = '<option value="">All categories</option>' + window.NB.config.categories.map(function (category) { return '<option value="' + category.id + '">' + utils.escapeHTML(category.name) + '</option>'; }).join("");
  }

  /** Render all student dashboard notice panels and browser results. */
  function renderNotices() {
    var active = notices.getPublicNotices({ sort:"newest" }).data;
    var urgent = active.filter(function (notice) { return notice.priority === "urgent"; });
    var important = active.filter(function (notice) { return notice.priority === "important"; });
    document.getElementById("student-urgent").innerHTML = urgent.length ? urgent.slice(0,4).map(function(n){return '<div class="recent-item"><span>' + utils.escapeHTML(n.title) + '</span><a class="button button-small button-outline" href="notice-details.html?id=' + encodeURIComponent(n.id) + '">Read</a></div>'; }).join("") : ui.emptyState("alert","No urgent notices","No urgent announcements are active.");
    document.getElementById("student-important").innerHTML = important.length ? important.slice(0,4).map(function(n){return '<div class="recent-item"><span>' + utils.escapeHTML(n.title) + '</span><a class="button button-small button-secondary" href="notice-details.html?id=' + encodeURIComponent(n.id) + '">Read</a></div>'; }).join("") : ui.emptyState("tag","No important notices","No important announcements are active.");
    document.getElementById("student-latest").innerHTML = active.slice(0,5).map(function(n){return '<div class="recent-item"><span>' + utils.escapeHTML(n.title) + (notices.isNew(n) ? ' <span class="badge new-badge">NEW</span>' : "") + '</span><a class="button button-small button-secondary" href="notice-details.html?id=' + encodeURIComponent(n.id) + '">Read</a></div>'; }).join("");
    var expiring = active.filter(function(n){return n.expiryDate && utils.differenceInDays(utils.todayString(),n.expiryDate)>=0 && utils.differenceInDays(utils.todayString(),n.expiryDate)<=7;}).sort(function(a,b){return a.expiryDate.localeCompare(b.expiryDate);});
    document.getElementById("student-expiring").innerHTML = expiring.length ? expiring.map(function(n){var days=utils.differenceInDays(utils.todayString(),n.expiryDate);return '<div class="expiring-item"><span>' + utils.escapeHTML(n.title) + '</span><span class="badge priority-important">' + (days===0?"Today":days+" day"+(days===1?"":"s")) + '</span></div>';}).join("") : ui.emptyState("clock","Nothing expiring","No active notices expire within seven days.");
    renderBrowser();
    renderSaved();
  }

  /** Render the reusable notice-card browser for the student. */
  function renderBrowser() {
    var result = notices.getPublicNotices({
      q:document.getElementById("student-search").value,
      categoryId:document.getElementById("student-category").value,
      priority:document.getElementById("student-priority").value,
      sort:document.getElementById("student-sort").value
    });
    document.getElementById("student-results").innerHTML = result.data.length ? result.data.map(function(n){return ui.noticeCard(n,{student:true});}).join("") : ui.emptyState("search","No matching notices","Try changing or clearing filters.");
  }

  /** Render saved notices and unavailable items for cleanup. */
  function renderSaved() {
    var prefs = window.NB.studentPrefs.getPrefs(session.studentId);
    var all = window.NB.storage.getCollection(window.NB.config.storageKeys.notices);
    var ids = prefs.savedNoticeIds || [];
    var live = ids.map(function(id){var notice=all.find(function(n){return n.id===id;});return notice ? notices.getNoticeById(id,{}) : null;}).filter(Boolean).map(function(result){return result.data;});
    document.getElementById("student-saved").innerHTML = live.length ? live.map(function(n){return ui.noticeCard(n,{student:true});}).join("") : ui.emptyState("tag","No saved notices","Save a notice to find it here.");
  }

  /** Toggle save state for a notice card. */
  function handleCardClick(event) {
    var button = event.target.closest("[data-save]");
    if (!button) return;
    window.NB.studentPrefs.toggleSaved(button.dataset.save);
    renderStats(); renderBrowser(); renderSaved();
  }
  populateCategory();
  renderHeader(); renderStats(); renderNotices();
  ["student-search","student-category","student-priority","student-sort"].forEach(function(id){document.getElementById(id).addEventListener(id==="student-search"?"input":"change",id==="student-search"?window.NB.utils.debounce(renderBrowser,250):renderBrowser);});
  document.getElementById("student-results").addEventListener("click",handleCardClick);
  document.getElementById("student-saved").addEventListener("click",handleCardClick);
  document.getElementById("student-menu").addEventListener("click",function(){document.getElementById("student-sidebar").classList.toggle("open");});
  document.getElementById("student-dashboard-logout").addEventListener("click",async function(){var confirmed=await ui.confirmModal("Confirm logout","Sign out of your student account?","Logout");if(!confirmed)return;var result=await window.NB.studentAuth.logout();if(!result.ok){ui.toast(result.error,"error");return;}window.location.href="index.html";});
  document.querySelectorAll("[data-theme-toggle]").forEach(function(button){button.addEventListener("click",function(){window.NB.layout.applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");});});
  var prefs = window.NB.studentPrefs.getPrefs(session.studentId); prefs.lastVisit = new Date().toISOString(); window.NB.studentPrefs.setPrefs(session.studentId,prefs);
  ui.refreshAfterStorageChange = function(){renderStats();renderNotices();};
})();
