// Purpose: Implements browser-demo authentication and protected route guards.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var config = window.NB.config;
  var storage = window.NB.storage;
  var utils = window.NB.utils;

  /** Produce the documented deterministic fallback SHA-like hash. */
  function fallbackHash(value) {
    var hash = 2166136261;
    for (var i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    var first = ("00000000" + (hash >>> 0).toString(16)).slice(-8);
    var second = ("00000000" + (Math.imul(hash, 31) >>> 0).toString(16)).slice(-8);
    return "fallback:" + first + second;
  }

  /** Hash a password with SHA-256 when available, otherwise the fallback. */
  async function hashPassword(value) {
    if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === "function") {
      try {
        var encoded = new TextEncoder().encode(value);
        var digest = await window.crypto.subtle.digest("SHA-256", encoded);
        return Array.from(new Uint8Array(digest)).map(function (byte) { return byte.toString(16).padStart(2, "0"); }).join("");
      } catch (error) {
        return fallbackHash(value);
      }
    }
    return fallbackHash(value);
  }

  /** Initialize the demo admin with a password hash. */
  async function initializeAdmin() {
    var admins = storage.getCollection(config.storageKeys.admins);
    var admin = admins.find(function (item) { return item.username === "admin"; });
    if (!admin || !admin.passwordHash) {
      var passwordHash = await hashPassword(config.demoAdmin.password);
      storage.setItem(config.storageKeys.admins, [{
        id: 1,
        username: "admin",
        email: "admin@college.edu",
        passwordHash: passwordHash,
        createdAt: new Date().toISOString()
      }]);
    }
  }

  /** Get the current valid session, clearing expired sessions. */
  function getSession() {
    var session = storage.getItem(config.storageKeys.adminSession);
    if (!session) return null;
    if (!session.expiresAt || new Date(session.expiresAt).getTime() <= Date.now()) {
      storage.removeItem(config.storageKeys.adminSession);
      return null;
    }
    return session;
  }

  /** Require an active session and return a consistent result. */
  function requireAdmin() {
    var session = getSession();
    return session ? { ok: true, data: session } : { ok: false, error: "Admin login required." };
  }

  /** Authenticate a demo administrator. */
  async function login(identifier, password) {
    var validation = window.NB.validation.validateLogin(identifier, password);
    if (!validation.valid) return { ok: false, error: "Please complete the login form.", fieldErrors: validation.errors };
    await initializeAdmin();
    var admins = storage.getCollection(config.storageKeys.admins);
    var candidate = admins.find(function (admin) {
      return admin.username === String(identifier).trim().toLowerCase() || admin.email.toLowerCase() === String(identifier).trim().toLowerCase();
    });
    var hash = await hashPassword(password);
    var validFallback = candidate && candidate.passwordHash.indexOf("fallback:") === 0 && candidate.passwordHash === fallbackHash(password);
    if (!candidate || (!validFallback && candidate.passwordHash !== hash)) {
      return { ok: false, error: "Invalid username or password" };
    }
    var loginAt = new Date();
    var session = {
      adminId: candidate.id,
      username: candidate.username,
      loginAt: loginAt.toISOString(),
      expiresAt: new Date(loginAt.getTime() + config.sessionHours * 60 * 60 * 1000).toISOString()
    };
    storage.setItem(config.storageKeys.adminSession, session);
    return { ok: true, data: session };
  }

  /** Log out the current admin. */
  function logout() {
    var result = requireAdmin();
    if (!result.ok) return result;
    storage.removeItem(config.storageKeys.adminSession);
    return { ok: true, data: null };
  }

  /** Guard a protected page, returning true when allowed. */
  function guard() {
    if (getSession()) return true;
    sessionStorage.setItem("cdnb_login_notice", "Please log in to access the dashboard");
    window.location.replace("admin-login.html");
    return false;
  }

  window.NB.auth = {
    login: login,
    logout: logout,
    getSession: getSession,
    requireAdmin: requireAdmin,
    guard: guard,
    initializeAdmin: initializeAdmin,
    hashPassword: hashPassword
  };
  initializeAdmin();
})();
