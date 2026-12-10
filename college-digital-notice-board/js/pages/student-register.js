// Purpose: Implements the full student registration experience and validation.
(async function () {
  "use strict";
  if (!await window.NB.accessGuard.apply()) return;
  var config = window.NB.config;
  var ui = window.NB.ui;
  var validation = window.NB.validation;
  var form = document.getElementById("register-form");

  /** Populate registration dropdown options from shared configuration. */
  function populate() {
    ["department","course","semester"].forEach(function (name) {
      var select = document.getElementById("reg-" + name);
      var choices = name === "department" ? config.departments : name === "course" ? config.courses : config.semesters;
      select.innerHTML = '<option value="">Choose ' + name + '</option>' + choices.map(function (value) { return '<option value="' + window.NB.utils.escapeHTML(value) + '">' + window.NB.utils.escapeHTML(value) + "</option>"; }).join("");
    });
  }

  /** Attach show/hide behavior to a password field. */
  function passwordToggle(buttonId, inputId) {
    var button = document.getElementById(buttonId);
    var input = document.getElementById(inputId);
    button.innerHTML = window.NB.icons.icon("eye",19);
    button.addEventListener("click", function () {
      var showing = input.type === "text";
      input.type = showing ? "password" : "text";
      button.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    });
  }

  /** Render password strength segments and label. */
  function updateStrength() {
    var password = document.getElementById("reg-password").value;
    var result = validation.getPasswordStrength(password);
    var meter = document.getElementById("password-strength");
    meter.className = "strength-meter " + result.label.toLowerCase();
    Array.prototype.forEach.call(meter.children, function (segment, index) { segment.classList.toggle("active", index < result.score); });
    document.getElementById("strength-label").textContent = result.label;
  }

  /** Render password confirmation state. */
  function updateMatch() {
    var password = document.getElementById("reg-password").value;
    var confirm = document.getElementById("reg-confirm").value;
    var indicator = document.getElementById("match-indicator");
    indicator.className = "match-indicator";
    if (!confirm) { indicator.textContent = ""; return; }
    var matches = password === confirm;
    indicator.classList.add(matches ? "success" : "error");
    indicator.textContent = matches ? "Passwords match" : "Passwords do not match";
  }

  /** Clear and display student validation messages. */
  function showErrors(errors) {
    ["fullName","studentId","email","department","course","semester","password","confirmPassword","terms"].forEach(function (name) {
      var error = document.getElementById(name + "-error");
      if (error) error.textContent = errors[name] || "";
      var field = form.querySelector('[name="' + name + '"], #' + name);
      if (field) field.classList.toggle("invalid", Boolean(errors[name]));
    });
    var first = form.querySelector(".invalid");
    if (first) first.focus();
  }
  populate();
  passwordToggle("reg-password-toggle","reg-password");
  passwordToggle("reg-confirm-toggle","reg-confirm");
  document.getElementById("reg-password").addEventListener("input", function () { updateStrength(); updateMatch(); });
  document.getElementById("reg-confirm").addEventListener("input", updateMatch);
  document.getElementById("open-terms").addEventListener("click", function () {
    ui.confirmModal("Terms and Conditions","This demo stores account details and notices only in this browser. Do not use real passwords or sensitive data. Browser data can be viewed or modified.","Accept");
  });
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    var submit = document.getElementById("register-submit");
    var data = {
      fullName: document.getElementById("reg-name").value,
      studentId: document.getElementById("reg-usn").value,
      email: document.getElementById("reg-email").value,
      department: document.getElementById("reg-department").value,
      course: document.getElementById("reg-course").value,
      semester: document.getElementById("reg-semester").value,
      password: document.getElementById("reg-password").value,
      confirmPassword: document.getElementById("reg-confirm").value,
      terms: document.getElementById("reg-terms").checked
    };
    var result = window.NB.validation.validateStudent(data, []);
    if (!result.valid) { showErrors(result.errors); ui.toast("Please correct the highlighted fields.","error"); return; }
    submit.disabled = true; submit.innerHTML = '<span class="spinner"></span> Creating account';
    var saved = await window.NB.studentAuth.register(data);
    submit.disabled = false; submit.textContent = "Create Account";
    if (!saved.ok) { showErrors(saved.fieldErrors || {}); ui.toast(saved.error,"error"); return; }
    if (saved.data.needsConfirmation) {
      ui.toast("Account created. Check your college email to confirm it before logging in.","success");
      setTimeout(function () {
        window.location.href = "student-login.html?registered=1&confirmation=1&email=" + encodeURIComponent(saved.data.email);
      },1800);
      return;
    }
    ui.toast("Account created successfully.","success");
    setTimeout(function () { window.location.href = "student-dashboard.html"; },1200);
  });
})();
