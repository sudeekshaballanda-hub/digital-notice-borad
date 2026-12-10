// Purpose: Requests Supabase recovery links and completes verified password resets.
(async function () {
  "use strict";
  if (!await window.NB.accessGuard.apply()) return;
  var ui = window.NB.ui;
  var stepOne = document.getElementById("forgot-step-one");
  var stepTwo = document.getElementById("forgot-step-two");
  var resetForm = document.getElementById("forgot-reset");
  var newPassword = document.getElementById("forgot-new-password");

  function showResetForm() {
    stepOne.hidden = true;
    stepTwo.hidden = false;
  }

  var hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  if (window.NB.studentAuth.authEvent() === "PASSWORD_RECOVERY" || hashParams.get("type") === "recovery") {
    showResetForm();
  }
  window.supabaseClient.auth.onAuthStateChange(function (event) {
    if (event === "PASSWORD_RECOVERY") showResetForm();
  });

  document.getElementById("forgot-identify").addEventListener("submit", async function (event) {
    event.preventDefault();
    var email = document.getElementById("forgot-email").value.trim();
    var error = document.getElementById("forgot-error");
    var submit = event.currentTarget.querySelector('button[type="submit"]');
    error.textContent = "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = "Enter a valid college email address.";
      return;
    }
    submit.disabled = true;
    var result = await window.NB.studentAuth.requestPasswordReset(email);
    submit.disabled = false;
    if (!result.ok) {
      error.textContent = result.error;
      return;
    }
    error.textContent = "If an account exists for this email, a secure reset link will be sent.";
  });

  document.getElementById("forgot-password-toggle").addEventListener("click", function () {
    newPassword.type = newPassword.type === "text" ? "password" : "text";
  });
  newPassword.addEventListener("input", function (event) {
    var strength = window.NB.validation.getPasswordStrength(event.target.value);
    var meter = document.getElementById("forgot-strength");
    meter.className = "strength-meter " + strength.label.toLowerCase();
    Array.prototype.forEach.call(meter.children, function (segment, index) {
      segment.classList.toggle("active", index < strength.score);
    });
    document.getElementById("forgot-strength-label").textContent = strength.label;
  });
  document.getElementById("forgot-confirm").addEventListener("input", function (event) {
    var matches = event.target.value === newPassword.value;
    var indicator = document.getElementById("forgot-match");
    indicator.className = "match-indicator " + (matches ? "success" : "error");
    indicator.textContent = matches ? "Passwords match" : "Passwords do not match";
  });

  resetForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var password = newPassword.value;
    var confirm = document.getElementById("forgot-confirm").value;
    var error = document.getElementById("forgot-reset-error");
    if (window.NB.studentAuth.authEvent() !== "PASSWORD_RECOVERY" && hashParams.get("type") !== "recovery") {
      error.textContent = "Open the secure password reset link sent to your email first.";
      return;
    }
    if (password !== confirm) {
      error.textContent = "Passwords do not match.";
      return;
    }
    var strength = window.NB.validation.getPasswordStrength(password);
    if (strength.score < 3 || password.length < 8) {
      error.textContent = "Choose a stronger password.";
      return;
    }
    var result = await window.NB.studentAuth.completePasswordReset(password);
    if (!result.ok) {
      error.textContent = result.error;
      return;
    }
    var logout = await window.NB.studentAuth.logout();
    if (!logout.ok) {
      error.textContent = logout.error;
      return;
    }
    ui.toast("Password reset successfully. Please log in.", "success");
    setTimeout(function () { window.location.href = "student-login.html?passwordReset=1"; }, 1200);
  });
})();
