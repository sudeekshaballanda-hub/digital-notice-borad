// Purpose: Implements demo student login, remember-me, and guarded redirects.
(async function () {
  "use strict";
  if (!await window.NB.accessGuard.apply()) return;
  var ui = window.NB.ui;
  var icons = window.NB.icons;
  var params = new URLSearchParams(window.location.search);
  if (params.get("registered") === "1") {
    var message = params.get("confirmation") === "1"
      ? "Account created. Confirm your email using the link we sent before logging in."
      : "Account created successfully. Please log in.";
    document.getElementById("registered-banner").innerHTML = '<div class="demo-box">' + window.NB.utils.escapeHTML(message) + "</div>";
  }
  if (params.get("passwordReset") === "1") {
    document.getElementById("registered-banner").innerHTML = '<div class="demo-box">Password reset successfully. Please log in.</div>';
  }
  if (params.get("email")) document.getElementById("student-identifier").value = params.get("email");
  var password = document.getElementById("student-password");
  var toggle = document.getElementById("student-password-toggle");
  toggle.innerHTML = icons.icon("eye",19);
  toggle.addEventListener("click", function () {
    var showing = password.type === "text";
    password.type = showing ? "password" : "text";
    toggle.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });
  var guardNotice = sessionStorage.getItem("cdnb_guard_notice");
  if (guardNotice) { ui.toast(guardNotice,"warning"); sessionStorage.removeItem("cdnb_guard_notice"); }

  document.getElementById("student-login-form").addEventListener("submit", async function (event) {
    event.preventDefault();
    var identifier = document.getElementById("student-identifier").value;
    var submit = document.getElementById("student-login-submit");
    document.getElementById("identifier-error").textContent = "";
    document.getElementById("password-error").textContent = "";
    document.getElementById("student-login-error").textContent = "";
    if (!identifier) { document.getElementById("identifier-error").textContent = "College email is required."; return; }
    if (!password.value) { document.getElementById("password-error").textContent = "Password is required."; return; }
    submit.disabled = true; submit.innerHTML = '<span class="spinner"></span> Signing in';
    var result = await window.NB.studentAuth.login(identifier,password.value,document.getElementById("remember-me").checked);
    submit.disabled = false; submit.textContent = "Login";
    if (!result.ok) { document.getElementById("student-login-error").textContent = result.error; ui.toast(result.error,"error"); return; }
    var redirect = params.get("redirect");
    var studentPages = ["student-dashboard.html","student-profile.html"];
    var target = redirect && studentPages.includes(redirect.split("?")[0]) ? redirect : "student-dashboard.html";
    ui.toast("Welcome back, " + result.data.fullName.split(" ")[0] + "!","success");
    window.location.href = target;
  });
})();
