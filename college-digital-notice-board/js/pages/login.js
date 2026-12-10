// Purpose: Initializes demo login form behavior and route redirection.
(function () {
  "use strict";
  window.NB.layout.initializeLayout();
  var auth = window.NB.auth;
  var ui = window.NB.ui;
  var icons = window.NB.icons;
  if (auth.getSession()) { window.location.replace("dashboard.html"); return; }
  var form = document.getElementById("login-form");
  var identifier = document.getElementById("login-identifier");
  var password = document.getElementById("login-password");
  var submit = document.getElementById("login-submit");
  var toggle = document.getElementById("password-toggle");
  toggle.innerHTML = icons.icon("eye", 19);
  toggle.addEventListener("click", function () {
    var showing = password.type === "text";
    password.type = showing ? "password" : "text";
    toggle.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });

  /** Render inline login validation errors. */
  function showErrors(errors) {
    document.getElementById("identifier-error").textContent = errors.identifier || "";
    document.getElementById("password-error").textContent = errors.password || "";
  }
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    document.getElementById("login-error").textContent = "";
    var result = window.NB.validation.validateLogin(identifier.value, password.value);
    showErrors(result.errors);
    if (!result.valid) { (identifier.value ? password : identifier).focus(); return; }
    submit.disabled = true;
    submit.textContent = "Signing in…";
    var login = await auth.login(identifier.value, password.value);
    submit.disabled = false;
    submit.textContent = "Login";
    if (!login.ok) { document.getElementById("login-error").textContent = login.error; return; }
    ui.toast("Login successful.", "success");
    window.location.href = "dashboard.html";
  });
  var savedNotice = sessionStorage.getItem("cdnb_login_notice");
  if (savedNotice) { ui.toast(savedNotice, "warning"); sessionStorage.removeItem("cdnb_login_notice"); }
})();
