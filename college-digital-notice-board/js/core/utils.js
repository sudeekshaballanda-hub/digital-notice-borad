// Purpose: Provides shared date, DOM, escaping, debounce, and ID utility functions.
(function () {
  "use strict";
  window.NB = window.NB || {};

  /** Parse a YYYY-MM-DD string as a local calendar date. */
  function parseLocalDate(value) {
    if (!value || typeof value !== "string") return null;
    var parts = value.split("-");
    if (parts.length !== 3) return null;
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (date.getFullYear() !== Number(parts[0]) || date.getMonth() !== Number(parts[1]) - 1 || date.getDate() !== Number(parts[2])) return null;
    return date;
  }

  /** Return today's local date in YYYY-MM-DD format. */
  function todayString() {
    var date = new Date();
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  /** Format a YYYY-MM-DD or ISO date for display. */
  function formatDate(value, withTime) {
    var date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseLocalDate(value) : new Date(value);
    if (!date || isNaN(date.getTime())) return "Not set";
    var options = withTime
      ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
      : { day: "2-digit", month: "short", year: "numeric" };
    return date.toLocaleDateString("en-IN", options);
  }

  /** Escape text before it is inserted into HTML. */
  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  /** Return a debounced copy of a function. */
  function debounce(callback, delay) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { callback.apply(null, args); }, delay);
    };
  }

  /** Read a URL query parameter. */
  function getUrlParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  /** Generate a unique notice identifier. */
  function generateId(prefix) {
    return (prefix || "N") + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /** Format a byte count into a readable string. */
  function formatFileSize(bytes) {
    if (!bytes) return "0 bytes";
    if (bytes < 1024) return bytes + " bytes";
    if (bytes < 1048576) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + " KB";
    return (bytes / 1048576).toFixed(2) + " MB";
  }

  /** Calculate the inclusive difference in local calendar days. */
  function differenceInDays(from, to) {
    var start = parseLocalDate(from);
    var end = parseLocalDate(to);
    if (!start || !end) return 0;
    return Math.round((Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86400000);
  }

  window.NB.utils = {
    parseLocalDate: parseLocalDate,
    todayString: todayString,
    formatDate: formatDate,
    escapeHTML: escapeHTML,
    debounce: debounce,
    getUrlParam: getUrlParam,
    generateId: generateId,
    formatFileSize: formatFileSize,
    differenceInDays: differenceInDays
  };
})();
