// Purpose: Renders role-based public navigation, auth links, footer, and shared page chrome.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var storage = window.NB.storage;
  var icons = window.NB.icons;

  /** Apply a persisted theme without flicker. */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    storage.setItem(window.NB.config.storageKeys.theme, theme);
    document.querySelectorAll("[data-theme-toggle], #theme-toggle").forEach(function (button) {
      button.innerHTML = theme === "dark" ? icons.icon("sun", 19) : icons.icon("moon", 19);
      button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
  }

  /** Render role-aware public navigation from one role configuration. */
  function renderHeader() {
    var header = document.querySelector("[data-site-header]");
    if (!header) return;
    var page = window.location.pathname.split("/").pop() || "index.html";
    var student = window.NB.studentAuth.getSession();
    var admin = window.NB.adminAuth.getSession();
    var navConfig = {
      visitor: [
        ["index.html","Home"],["notices.html","Browse Notices"],["categories.html","Categories"],["about.html","About"],
        ["student-login.html","Student Login"],["student-register.html","Create Account","gold"],["admin-login.html","Admin Login","quiet"]
      ],
      student: [
        ["student-dashboard.html","Dashboard"],["notices.html","All Notices"],["categories.html","Categories"],["student-profile.html","Profile"]
      ],
      admin: [
        ["index.html","Home"],["notices.html","Browse Notices"],["categories.html","Categories"],["about.html","About"],
        ["admin-dashboard.html","Dashboard"]
      ]
    };
    var role = admin ? "admin" : student ? "student" : "visitor";
    var links = navConfig[role].map(function (link) {
      var className = "nav-link" + (page === link[0] ? " active" : "") + (link[2] ? " nav-" + link[2] : "");
      return '<a class="' + className + '" href="' + link[0] + '">' + (role === "student" && link[1] === "Profile" ? "" : "") + window.NB.utils.escapeHTML(link[1]) + "</a>";
    }).join("");
    var studentAvatar = "";
    if (student) {
      var account = storage.getCollection(window.NB.config.storageKeys.students).find(function (item) { return item.id === student.studentId; });
      var name = account ? account.fullName : student.name;
      var initials = name.split(" ").map(function (part) { return part.charAt(0); }).slice(0, 2).join("").toUpperCase();
      studentAvatar = '<span class="nav-avatar" title="' + window.NB.utils.escapeHTML(name) + '">' + initials + '</span><span class="nav-first-name">' + window.NB.utils.escapeHTML(name.split(" ")[0]) + "</span>";
    }
    header.innerHTML = '<div class="header-inner container"><a class="brand" href="index.html" aria-label="College Digital Notice Board home"><img src="assets/images/logo.svg" alt="" width="44" height="44"><span>College Digital<br><strong>Notice Board</strong></span></a><button class="icon-button nav-toggle" type="button" aria-label="Open menu" aria-expanded="false">' + icons.icon("menu",22) + '</button><nav class="main-nav" aria-label="Primary navigation">' + links +
      (student ? '<button type="button" class="nav-link nav-logout-student">Logout</button><span class="nav-student">' + studentAvatar + "</span>" : "") +
      '<button id="theme-toggle" data-theme-toggle class="icon-button theme-toggle" type="button" aria-label="Toggle theme"></button></nav></div>';
    var nav = header.querySelector(".main-nav");
    var toggle = header.querySelector(".nav-toggle");
    applyTheme(document.documentElement.dataset.theme || "dark");
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("nav-open", open);
    });
    function closeNav() {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded","false");
      document.body.classList.remove("nav-open");
    }
    nav.querySelectorAll("a").forEach(function (link) { link.addEventListener("click", closeNav); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeNav(); });
    document.getElementById("theme-toggle").addEventListener("click", function () {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });
    var logout = header.querySelector(".nav-logout-student");
    if (logout) logout.addEventListener("click", async function () {
      var confirmed = await window.NB.ui.confirmModal("Confirm logout","Sign out of your student account?","Logout");
      if (!confirmed) return;
      var result = await window.NB.studentAuth.logout();
      if (!result.ok) { window.NB.ui.toast(result.error, "error"); return; }
      window.location.href = "index.html";
    });
    if (admin && page !== "admin-dashboard.html") {
      var bar = document.createElement("div");
      bar.className = "admin-mode-bar";
      bar.innerHTML = '<span>Admin mode</span><a href="admin-dashboard.html">← Back to Dashboard</a>';
      document.body.prepend(bar);
    }
  }

  /** Render the shared public footer. */
  function renderFooter() {
    var footer = document.querySelector("[data-site-footer]");
    if (!footer) return;
    footer.innerHTML = '<div class="footer-grid container"><div><a class="brand footer-brand" href="index.html"><img src="assets/images/logo.svg" alt="" width="38" height="38"><span><strong>College Digital Notice Board</strong></span></a><p>One trusted source for timely official college announcements.</p></div><div><h3>Explore</h3><a href="index.html">Home</a><a href="notices.html">Browse Notices</a><a href="categories.html">Categories</a><a href="about.html">About</a></div><div><h3>Account</h3><a href="student-login.html">Student Login</a><a href="student-register.html">Create Account</a><a href="admin-login.html">Admin Login</a><p>info@centralcollege.edu<br>+91 20 2555 0140</p></div></div><div class="footer-bottom container"><p>&copy; ' + new Date().getFullYear() + ' Central Institute of Technology</p><a href="#top" class="back-to-top-link">Back to top</a></div>';
  }

  /** Install the fixed back-to-top control. */
  function initBackToTop() {
    var button = document.createElement("button");
    button.type = "button"; button.className = "back-to-top"; button.setAttribute("aria-label","Back to top");
    button.innerHTML = icons.icon("arrow-up",20); document.body.appendChild(button);
    window.addEventListener("scroll", function () { button.classList.toggle("visible", window.scrollY > 400); }, { passive:true });
    button.addEventListener("click", function () { window.scrollTo({ top:0, behavior:"smooth" }); });
  }

  /** Initialize all shared layout pieces. */
  async function initializeLayout() {
    await window.NB.studentAuth.ready;
    renderHeader();
    renderFooter();
    initBackToTop();
  }

  window.NB.layout = { initializeLayout: initializeLayout, applyTheme: applyTheme };
})();
