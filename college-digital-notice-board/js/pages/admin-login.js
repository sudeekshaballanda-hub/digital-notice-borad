// Purpose: Implements separate demo administrator login and redirects.
(function () {
  "use strict";
  window.NB.accessGuard.apply();
  var ui=window.NB.ui;
  var password=document.getElementById("admin-password");
  var toggle=document.getElementById("admin-password-toggle");
  toggle.innerHTML=window.NB.icons.icon("eye",19);
  toggle.addEventListener("click",function(){var showing=password.type==="text";password.type=showing?"password":"text";toggle.setAttribute("aria-label",showing?"Show password":"Hide password");});
  document.getElementById("admin-login-form").addEventListener("submit",async function(event){
    event.preventDefault();
    var identifier=document.getElementById("admin-identifier").value;
    var submit=document.getElementById("admin-login-submit");
    document.getElementById("admin-identifier-error").textContent=identifier?"":"Username or email is required.";
    document.getElementById("admin-password-error").textContent=password.value?"":"Password is required.";
    if(!identifier||!password.value)return;
    submit.disabled=true;submit.innerHTML='<span class="spinner"></span> Signing in';
    var result=await window.NB.adminAuth.login(identifier,password.value);
    submit.disabled=false;submit.textContent="Login to Dashboard";
    if(!result.ok){document.getElementById("admin-login-error").textContent=result.error;ui.toast(result.error,"error");return;}
    ui.toast("Administrator login successful.","success");
    window.location.href="admin-dashboard.html";
  });
})();
