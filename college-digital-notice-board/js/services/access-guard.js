// Purpose: Applies body-role access guards and independent role redirects.
(function () {
  "use strict";
  window.NB = window.NB || {};

  /** Run the role guard declared on the page body. */
  function apply() {
    var role = document.body.getAttribute("data-access");
    if (!role) return true;
    if (role === "public") return true;
    if (role === "guest-student") {
      if (window.location.pathname.endsWith("/student-forgot-password.html")) return true;
      return window.NB.studentAuth.validateSession().then(function (result) {
        if (result.ok) {
          window.location.replace("student-dashboard.html");
          return false;
        }
        if (result.reason === "profile") {
          return window.NB.studentAuth.logout().then(function () {
            sessionStorage.setItem("cdnb_guard_notice", result.error);
            return true;
          });
        }
        return true;
      });
    }
    if (role === "student") {
      return window.NB.studentAuth.validateSession().then(function (result) {
        if (result.ok) return true;
        if (result.reason === "profile") {
          return window.NB.studentAuth.logout().then(function () {
            sessionStorage.setItem("cdnb_guard_notice", result.error);
            window.location.replace("student-login.html");
            document.body.hidden = true;
            return false;
          });
        }
        sessionStorage.setItem("cdnb_guard_notice", result.reason === "session" ? "Please log in to continue" : result.error);
        window.location.replace("student-login.html?redirect=" + encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search));
        document.body.hidden = true;
        return false;
      });
    }
    if (role === "guest-admin") {
      var admin = window.NB.adminAuth.getSession();
      if (admin) { window.location.replace("admin-dashboard.html"); return false; }
      return true;
    }
    if (role === "admin") {
      var admin = window.NB.adminAuth.getSession();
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
