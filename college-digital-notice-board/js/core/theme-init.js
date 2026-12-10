// Purpose: Applies the saved or preferred theme before paint to prevent flashing.
(function () {
  "use strict";
  var theme = localStorage.getItem("cdnb_theme");
  if (theme) {
    try { theme = JSON.parse(theme); } catch (error) {}
  }
  if (theme !== "light" && theme !== "dark") theme = "dark";
  document.documentElement.dataset.theme = theme;
})();
