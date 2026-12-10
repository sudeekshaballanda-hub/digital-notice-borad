// Purpose: Applies body-role access guards and independent role redirects.
(function () {
  "use strict";
  window.NB = window.NB || {};

  /** Run the role guard declared on the page body. */
  function apply() {
    var role = document.body.getAttribute("data-access");
    if (!role) return true;
    var student = window.NB.studentAuth.getSession();
    var admin = window.NB.adminAuth.getSession();
    if (role === "public") return true;
    if (role === "guest-student") {
      if (student) { window.location.replace("student-dashboard.html"); return false; }
      return true;
    }
    if (role === "student") {
      if (student) return true;
      sessionStorage.setItem("cdnb_guard_notice", "Please log in to continue");
      window.location.replace("student-login.html?redirect=" + encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search));
      document.body.hidden = true;
      return false;
    }
    if (role === "guest-admin") {
      if (admin) { window.location.replace("admin-dashboard.html"); return false; }
      return true;
    }
    if (role === "admin") {
      if (admin) return true;
      sessionStorage.setItem("cdnb_guard_notice", "Administrator access required");
      window.location.replace("admin-login.html");
      document.body.hidden = true;
      return false;
    }
    return true;
  }

  window.NB.accessGuard = { apply: apply };
})();
