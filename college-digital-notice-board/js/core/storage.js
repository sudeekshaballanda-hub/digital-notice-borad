// Purpose: Serves as the only LocalStorage access layer.
(function () {
  "use strict";
  window.NB = window.NB || {};

  /** Parse LocalStorage JSON and recover from corrupt values. */
  function getItem(key) {
    var raw = localStorage.getItem(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch (error) {
      console.warn("Corrupt browser storage value for " + key + ".");
      removeItem(key);
      if (window.NB.ui && window.NB.ui.toast) window.NB.ui.toast("Saved data was corrupted and restored for this section.", "warning");
      return null;
    }
  }

  /** Save a value as JSON and report quota failures clearly. */
  function setItem(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (error) {
      if (error && error.name === "QuotaExceededError") {
        return { ok: false, error: "Storage is full. Remove large attachments or old notices." };
      }
      return { ok: false, error: "Unable to save data in browser storage." };
    }
  }

  /** Remove a LocalStorage item safely. */
  function removeItem(key) {
    localStorage.removeItem(key);
  }

  /** Read a stored array, returning an empty array for invalid collection values. */
  function getCollection(key) {
    var value = getItem(key);
    return Array.isArray(value) ? value : [];
  }

  /** Save an array and return a storage result. */
  function saveCollection(key, data) {
    if (!Array.isArray(data)) return { ok: false, error: "Invalid collection data." };
    return setItem(key, data);
  }

  window.addEventListener("storage", function () {
    if (window.NB.ui && window.NB.ui.refreshAfterStorageChange) window.NB.ui.refreshAfterStorageChange();
  });

  window.NB.storage = {
    getCollection: getCollection,
    saveCollection: saveCollection,
    getItem: getItem,
    setItem: setItem,
    removeItem: removeItem
  };
})();
