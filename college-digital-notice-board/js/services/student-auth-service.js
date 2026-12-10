// Purpose: Implements demo student registration, login, password reset, and sessions.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var config = window.NB.config;
  var storage = window.NB.storage;

  /** Produce the deterministic fallback hash used when crypto.subtle is unavailable. */
  function fallbackHash(value) {
    var hash = 2166136261;
    for (var i = 0; i < value.length; i++) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return "fallback:" + ("00000000" + (hash >>> 0).toString(16)).slice(-8);
  }

  /** Hash a salted password for a student account. */
  async function hashPassword(password, salt) {
    var value = salt + password;
    if (window.crypto && window.crypto.subtle) {
      try {
        var digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
        return Array.from(new Uint8Array(digest)).map(function (byte) { return byte.toString(16).padStart(2, "0"); }).join("");
      } catch (error) {}
    }
    return fallbackHash(value);
  }

  /** Read the active student session from either storage location. */
  function getSession() {
    var session = storage.getItem(config.storageKeys.studentSession);
    if (session) {
      if (session.expiresAt && new Date(session.expiresAt).getTime() > Date.now()) return session;
      storage.removeItem(config.storageKeys.studentSession);
    }
    var raw = sessionStorage.getItem(config.storageKeys.studentSession);
    if (!raw) return null;
    try {
      session = JSON.parse(raw);
      if (session.expiresAt && new Date(session.expiresAt).getTime() <= Date.now()) {
        sessionStorage.removeItem(config.storageKeys.studentSession);
        return null;
      }
      return session;
    } catch (error) {
      sessionStorage.removeItem(config.storageKeys.studentSession);
      return null;
    }
  }

  /** Return a consistent student authorization result. */
  function requireStudent() {
    var session = getSession();
    return session ? { ok: true, data: session } : { ok: false, error: "Student login required." };
  }

  /** Register a new student account. */
  async function register(data) {
    var students = storage.getCollection(config.storageKeys.students);
    var validation = window.NB.validation.validateStudent(data, students);
    if (!validation.valid) return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: validation.errors };
    var salt = "cdnb-" + window.NB.migration.makeId("");
    var account = {
      id: window.NB.migration.makeId("S"),
      fullName: String(data.fullName).trim().replace(/\s+/g, " "),
      studentId: String(data.studentId).trim().toUpperCase(),
      email: String(data.email).trim().toLowerCase(),
      department: data.department,
      course: data.course,
      semester: data.semester,
      passwordHash: await hashPassword(String(data.password), salt),
      salt: salt,
      createdAt: new Date().toISOString(),
      lastLoginAt: null
    };
    students.push(account);
    var saved = storage.setItem(config.storageKeys.students, students);
    if (!saved.ok) return saved;
    return { ok: true, data: account };
  }

  /** Login a student by email or USN. */
  async function login(identifier, password, remember) {
    var normalized = String(identifier || "").trim();
    if (!normalized || !password) return { ok: false, error: "Username and password are required.", fieldErrors: { identifier: !normalized ? "Email or USN is required." : "", password: !password ? "Password is required." : "" } };
    var lower = normalized.toLowerCase();
    var students = storage.getCollection(config.storageKeys.students);
    var account = students.find(function (student) {
      return student.email.toLowerCase() === lower || String(student.studentId).toUpperCase() === lower.toUpperCase();
    });
    if (!account) return { ok: false, error: "Invalid credentials. Please check your email/USN and password." };
    var candidate = await hashPassword(password, account.salt);
    var fallback = account.passwordHash.indexOf("fallback:") === 0 && candidate === account.passwordHash;
    if (!fallback && candidate !== account.passwordHash) return { ok: false, error: "Invalid credentials. Please check your email/USN and password." };
    var now = new Date();
    var expires = new Date(now.getTime() + (remember ? 7 * 24 : 24) * 60 * 60 * 1000);
    var session = { studentId: account.id, name: account.fullName, loginAt: now.toISOString(), expiresAt: expires.toISOString(), remember: Boolean(remember) };
    if (remember) {
      storage.removeItem(config.storageKeys.studentSession);
      storage.setItem(config.storageKeys.studentSession, session);
    } else {
      storage.removeItem(config.storageKeys.studentSession);
      sessionStorage.setItem(config.storageKeys.studentSession, JSON.stringify(session));
    }
    account.lastLoginAt = now.toISOString();
    storage.setItem(config.storageKeys.students, students);
    return { ok: true, data: account };
  }

  /** Clear all student session locations. */
  function logout() {
    storage.removeItem(config.storageKeys.studentSession);
    sessionStorage.removeItem(config.storageKeys.studentSession);
    return { ok: true, data: null };
  }

  /** Reset a demo password after matching email and USN. */
  async function resetPassword(email, studentId, password) {
    var students = storage.getCollection(config.storageKeys.students);
    var account = students.find(function (student) {
      return student.email.toLowerCase() === String(email).trim().toLowerCase() &&
        String(student.studentId).toUpperCase() === String(studentId).trim().toUpperCase();
    });
    if (!account) return { ok: false, error: "The email and USN do not match an account." };
    var strength = window.NB.validation.getPasswordStrength(password);
    if (strength.score < 3 || password.length < 8) return { ok: false, error: "Choose a stronger password." };
    account.passwordHash = await hashPassword(password, account.salt);
    var saved = storage.setItem(config.storageKeys.students, students);
    return saved.ok ? { ok: true, data: account } : saved;
  }

  window.NB.studentAuth = {
    getSession: getSession,
    requireStudent: requireStudent,
    register: register,
    login: login,
    logout: logout,
    resetPassword: resetPassword,
    hashPassword: hashPassword
  };
})();
