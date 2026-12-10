// Purpose: Implements the clearly labelled demo password reset flow.
(function () {
  "use strict";
  window.NB.accessGuard.apply();
  var ui = window.NB.ui;
  var account = null;
  document.getElementById("forgot-identify").addEventListener("submit", function (event) {
    event.preventDefault();
    var email = document.getElementById("forgot-email").value;
    var usn = document.getElementById("forgot-usn").value;
    var students = window.NB.storage.getCollection(window.NB.config.storageKeys.students);
    account = students.find(function (student) { return student.email.toLowerCase() === email.trim().toLowerCase() && student.studentId.toUpperCase() === usn.trim().toUpperCase(); });
    if (!account) { document.getElementById("forgot-error").textContent = "The email and USN do not match an account."; return; }
    document.getElementById("forgot-error").textContent = "";
    document.getElementById("forgot-step-one").hidden = true;
    document.getElementById("forgot-step-two").hidden = false;
  });
  document.getElementById("forgot-password-toggle").addEventListener("click", function () {
    var input = document.getElementById("forgot-new-password");
    input.type = input.type === "text" ? "password" : "text";
  });
  document.getElementById("forgot-new-password").addEventListener("input", function (event) {
    var strength = window.NB.validation.getPasswordStrength(event.target.value);
    var meter = document.getElementById("forgot-strength");
    meter.className = "strength-meter " + strength.label.toLowerCase();
    Array.prototype.forEach.call(meter.children,function (segment,index) { segment.classList.toggle("active",index < strength.score); });
    document.getElementById("forgot-strength-label").textContent = strength.label;
  });
  document.getElementById("forgot-confirm").addEventListener("input", function (event) {
    var match = event.target.value === document.getElementById("forgot-new-password").value;
    var indicator = document.getElementById("forgot-match");
    indicator.className = "match-indicator " + (match ? "success" : "error");
    indicator.textContent = match ? "Passwords match" : "Passwords do not match";
  });
  document.getElementById("forgot-reset").addEventListener("submit", async function (event) {
    event.preventDefault();
    var password = document.getElementById("forgot-new-password").value;
    var confirm = document.getElementById("forgot-confirm").value;
    if (password !== confirm) { document.getElementById("forgot-reset-error").textContent = "Passwords do not match."; return; }
    var result = await window.NB.studentAuth.resetPassword(account.email,account.studentId,password);
    if (!result.ok) { document.getElementById("forgot-reset-error").textContent = result.error; return; }
    ui.toast("Password reset successfully. Please log in.","success");
    setTimeout(function () { window.location.href = "student-login.html?email=" + encodeURIComponent(account.email); },1200);
  });
})();
