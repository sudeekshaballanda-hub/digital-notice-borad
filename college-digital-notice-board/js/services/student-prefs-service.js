// Purpose: Stores per-student notice bookmarks and visit preferences.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var config = window.NB.config;
  var storage = window.NB.storage;

  /** Read preferences for the supplied student ID. */
  function getPrefs(studentId) {
    var all = storage.getItem(config.storageKeys.studentPrefs) || {};
    return all[studentId] || { savedNoticeIds: [], lastVisit: null };
  }

  /** Save a student's preference object. */
  function setPrefs(studentId, prefs) {
    var all = storage.getItem(config.storageKeys.studentPrefs) || {};
    all[studentId] = prefs;
    return storage.setItem(config.storageKeys.studentPrefs, all);
  }

  /** Toggle a saved notice and return the resulting preference. */
  function toggleSaved(noticeId) {
    var session = window.NB.studentAuth.getSession();
    if (!session) return { ok: false, error: "Student login required." };
    var prefs = getPrefs(session.studentId);
    prefs.savedNoticeIds = prefs.savedNoticeIds || [];
    var index = prefs.savedNoticeIds.indexOf(noticeId);
    if (index >= 0) prefs.savedNoticeIds.splice(index, 1);
    else prefs.savedNoticeIds.push(noticeId);
    var saved = setPrefs(session.studentId, prefs);
    return saved.ok ? { ok: true, data: prefs } : saved;
  }

  window.NB.studentPrefs = { getPrefs: getPrefs, setPrefs: setPrefs, toggleSaved: toggleSaved };
})();
