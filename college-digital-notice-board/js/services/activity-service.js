// Purpose: Records and reads the last 50 administrator actions.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var storage = window.NB.storage;
  var key = window.NB.config.storageKeys.activityLog;

  /** Add an administrator activity entry and enforce the 50-item limit. */
  function log(action, noticeTitle) {
    var entries = storage.getCollection(key);
    var admin = window.NB.adminAuth.getSession();
    entries.unshift({
      id: "A" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      action: action,
      noticeTitle: noticeTitle,
      adminUsername: admin ? admin.username : "admin",
      timestamp: new Date().toISOString()
    });
    storage.setItem(key, entries.slice(0, 50));
  }

  /** Reset activity entries during demo reset. */
  function reset() { storage.setItem(key, []); }

  /** Read activity entries newest first. */
  function getAll() { return storage.getCollection(key); }

  window.NB.activity = { log: log, reset: reset, getAll: getAll };
})();
