// Purpose: Migrates legacy browser data and seeds role-specific demo state once.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var config = window.NB.config;
  var storage = window.NB.storage;

  /** Generate an identifier for a demo or registered student. */
  function makeId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /** Hash a student password with salt using the existing fallback-compatible rule. */
  async function hashStudentPassword(password, salt) {
    var value = salt + password;
    if (window.crypto && window.crypto.subtle) {
      try {
        var digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
        return Array.from(new Uint8Array(digest)).map(function (byte) { return byte.toString(16).padStart(2, "0"); }).join("");
      } catch (error) {}
    }
    var hash = 2166136261;
    for (var i = 0; i < value.length; i++) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return "fallback:" + ("00000000" + (hash >>> 0).toString(16)).slice(-8);
  }

  /** Run the one-time, idempotent upgrade migration. */
  async function migrate() {
    var settings = storage.getItem(config.storageKeys.settings);
    if (!settings || typeof settings !== "object") settings = {};

    var oldSession = storage.getItem(config.storageKeys.oldAdminSession);
    if (oldSession && !storage.getItem(config.storageKeys.adminSession)) {
      storage.setItem(config.storageKeys.adminSession, oldSession);
    }
    if (oldSession) storage.removeItem(config.storageKeys.oldAdminSession);

    var students = storage.getCollection(config.storageKeys.students);
    var demo = config.demoStudent;
    if (!students.some(function (student) { return student.email === demo.email.toLowerCase(); })) {
      var salt = "cdnb-demo-" + makeId("");
      students.push({
        id: "Sdemo001",
        fullName: demo.fullName,
        studentId: demo.studentId,
        email: demo.email,
        department: demo.department,
        course: demo.course,
        semester: demo.semester,
        passwordHash: await hashStudentPassword(demo.password, salt),
        salt: salt,
        createdAt: new Date().toISOString(),
        lastLoginAt: null
      });
      storage.setItem(config.storageKeys.students, students);
    }
    if (!storage.getCollection(config.storageKeys.activityLog).length) storage.setItem(config.storageKeys.activityLog, []);
    if (!storage.getItem(config.storageKeys.studentPrefs)) storage.setItem(config.storageKeys.studentPrefs, {});
    settings.schemaVersion = config.schemaVersion;
    storage.setItem(config.storageKeys.settings, settings);
  }

  window.NB.migration = { migrate: migrate, hashStudentPassword: hashStudentPassword, makeId: makeId };
  migrate();
})();
