// Purpose: Implements student profile, password change, saved notices, and account logout.
(function () {
  "use strict";
  if (!window.NB.accessGuard.apply()) return;
  var config = window.NB.config;
  var storage = window.NB.storage;
  var session = window.NB.studentAuth.getSession();
  var account = storage.getCollection(config.storageKeys.students).find(function (item) { return item.id === session.studentId; });
  var ui = window.NB.ui;
  var utils = window.NB.utils;

  /** Fill profile read-only and editable fields. */
  function populate() {
    var initials = account.fullName.split(" ").map(function(part){return part.charAt(0);}).slice(0,2).join("").toUpperCase();
    document.getElementById("profile-avatar").textContent = initials;
    document.getElementById("profile-name").textContent = account.fullName;
    document.getElementById("profile-meta").textContent = account.studentId + " · " + account.email + " · Member since " + utils.formatDate(account.createdAt);
    document.getElementById("profile-fullname").value = account.fullName;
    ["department","course","semester"].forEach(function(name){
      var choices = name==="department"?config.departments:name==="course"?config.courses:config.semesters;
      var select=document.getElementById("profile-"+name);
      select.innerHTML=choices.map(function(value){return '<option value="'+utils.escapeHTML(value)+'">'+utils.escapeHTML(value)+'</option>';}).join("");
      select.value=account[name];
    });
  }

  /** Render saved notices and remove controls. */
  function renderSaved() {
    var prefs = window.NB.studentPrefs.getPrefs(account.id);
    var ids = prefs.savedNoticeIds || [];
    var container = document.getElementById("profile-saved");
    var notices = window.NB.notices;
    var live = ids.map(function(id){var result=notices.getNoticeById(id,{});return result.ok?result.data:null;}).filter(Boolean);
    container.innerHTML = live.length ? live.map(function(notice){return ui.noticeCard(notice,{student:true});}).join("") : ui.emptyState("tag","No saved notices","Save notices from the student dashboard.");
  }
  populate(); renderSaved();
  document.getElementById("profile-menu").addEventListener("click",function(){document.getElementById("profile-sidebar").classList.toggle("open");});
  document.querySelectorAll("[data-theme-toggle]").forEach(function(button){button.addEventListener("click",function(){window.NB.layout.applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");});});
  document.getElementById("profile-form").addEventListener("submit",function(event){
    event.preventDefault();
    var data = {
      fullName:document.getElementById("profile-fullname").value,
      department:document.getElementById("profile-department").value,
      course:document.getElementById("profile-course").value,
      semester:document.getElementById("profile-semester").value
    };
    var result = window.NB.validation.validateStudent(data, null, { profileOnly:true });
    if (!result.valid) { document.getElementById("profile-name-error").textContent=result.errors.fullName || ""; ui.toast("Please correct the profile fields.","error"); return; }
    var students=storage.getCollection(config.storageKeys.students);
    var index=students.findIndex(function(item){return item.id===account.id;});
    students[index].fullName=data.fullName.trim().replace(/\s+/g," ");
    students[index].department=data.department;
    students[index].course=data.course;
    students[index].semester=data.semester;
    var saved=storage.setItem(config.storageKeys.students,students);
    if (!saved.ok) { ui.toast(saved.error,"error"); return; }
    account=students[index];
    populate();
    ui.toast("Profile updated successfully.","success");
  });
  document.getElementById("password-form").addEventListener("submit",async function(event){
    event.preventDefault();
    var current=document.getElementById("current-password").value;
    var password=document.getElementById("new-password").value;
    var confirm=document.getElementById("confirm-password").value;
    var candidate=await window.NB.studentAuth.hashPassword(current,account.salt);
    var valid=(account.passwordHash.indexOf("fallback:")===0 ? candidate===account.passwordHash : candidate===account.passwordHash);
    if (!valid) { document.getElementById("password-error").textContent="Current password is incorrect."; return; }
    if (password!==confirm) { document.getElementById("password-error").textContent="Passwords do not match."; return; }
    var strength=window.NB.validation.getPasswordStrength(password);
    if (strength.score<3) { document.getElementById("password-error").textContent="Choose a stronger password."; return; }
    var students=storage.getCollection(config.storageKeys.students);
    var index=students.findIndex(function(item){return item.id===account.id;});
    students[index].passwordHash=await window.NB.studentAuth.hashPassword(password,account.salt);
    var saved=storage.setItem(config.storageKeys.students,students);
    if (!saved.ok) { ui.toast(saved.error,"error"); return; }
    account=students[index];
    document.getElementById("password-error").textContent="";
    ui.toast("Password changed successfully.","success");
  });
  document.getElementById("profile-logout").addEventListener("click",async function(){
    var confirmed=await ui.confirmModal("Confirm logout","Sign out of your student account?","Logout");
    if (!confirmed) return;
    window.NB.studentAuth.logout();
    window.location.href="index.html";
  });
  document.getElementById("profile-saved").addEventListener("click",function(event){
    var button=event.target.closest("[data-save]");
    if (!button) return;
    window.NB.studentPrefs.toggleSaved(button.dataset.save);
    renderSaved();
  });
  ui.refreshAfterStorageChange=function(){renderSaved();};
})();
