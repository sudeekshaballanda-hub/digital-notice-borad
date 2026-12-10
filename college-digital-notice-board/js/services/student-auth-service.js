// Purpose: Provides Supabase-backed student authentication and profile access.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var client = window.supabaseClient;
  var activeSession = null;
  var activeProfile = null;
  var authEvent = null;
  var authError = null;
  var sessionVersion = 0;

  function setSession(session) {
    activeSession = session || null;
    activeProfile = null;
  }

  function semesterNumber(value) {
    var match = /^(?:semester\s+)?(\d+)$/i.exec(String(value || "").trim());
    if (!match) return null;
    var number = Number(match[1]);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }

  function semesterLabel(value) {
    var number = semesterNumber(value);
    return number === null ? String(value || "").trim() : "Semester " + number;
  }

  function toProfile(row, user) {
    return {
      id: row.id,
      fullName: row.full_name || "",
      studentId: row.student_id || "",
      email: row.email || (user && user.email) || "",
      department: row.department || "",
      course: row.course || "",
      semester: semesterLabel(row.sem),
      createdAt: user && user.created_at || ""
    };
  }

  function toStudentSession(session) {
    if (!session || !session.user) return null;
    var user = session.user;
    var metadata = user.user_metadata || {};
    var profile = activeProfile && activeProfile.id === user.id ? activeProfile : null;
    var fullName = profile ? profile.fullName : (metadata.full_name || "");
    return {
      studentId: user.id,
      name: fullName || user.email || "Student",
      fullName: fullName,
      email: user.email || "",
      department: profile ? profile.department : (metadata.department || ""),
      course: profile ? profile.course : (metadata.course || ""),
      semester: profile ? profile.semester : semesterLabel(metadata.semester),
      user: user
    };
  }

  function mapError(error, operation) {
    var message = String(error && error.message || "");
    var lower = message.toLowerCase();
    var code = String(error && (error.code || error.status) || "");
    var codeLower = code.toLowerCase();
    if (lower.indexOf("student_id") >= 0 || lower.indexOf("student id") >= 0 || lower.indexOf("usn") >= 0) {
      return "This Student ID / USN is already registered.";
    }
    if (lower.indexOf("already registered") >= 0 || lower.indexOf("already exists") >= 0 ||
        lower.indexOf("email address is already") >= 0 || lower.indexOf("user already") >= 0) {
      return "An account with this email already exists.";
    }
    if (codeLower.indexOf("email_not_confirmed") >= 0 || lower.indexOf("email_not_confirmed") >= 0 || lower.indexOf("email not confirmed") >= 0) {
      return "Please confirm your email address before logging in.";
    }
    if (lower.indexOf("invalid login credentials") >= 0 || lower.indexOf("invalid credentials") >= 0) {
      return "Invalid email or password.";
    }
    if (code === "23505") {
      return operation === "register"
        ? "A student record with this email or Student ID already exists."
        : "A database uniqueness rule rejected this request.";
    }
    if (lower.indexOf("database error saving user") >= 0 || lower.indexOf("database error") >= 0) {
      return "Supabase could not save the student profile. The Student ID may already be registered, or the database trigger or a profile constraint may need attention.";
    }
    if (error && error.code) {
      return operation + " failed (database/auth error " + error.code + ").";
    }
    return operation + " failed. " + (message || "Please try again.");
  }

  async function loadProfile(user, force) {
    if (!user || !user.id) return { ok: false, error: "No authenticated student was provided." };
    if (!force && activeProfile && activeProfile.id === user.id) {
      return { ok: true, data: activeProfile };
    }
    var result = await client.from("profiles")
      .select("id,email,full_name,student_id,department,course,sem")
      .eq("id", user.id)
      .maybeSingle();
    if (result.error) {
      return { ok: false, reason: "database", error: mapError(result.error, "Loading student profile") };
    }
    if (!result.data) {
      return { ok: false, reason: "profile", error: "Your account has no matching public.profiles record. Contact the administrator to verify the signup trigger." };
    }
    activeProfile = toProfile(result.data, user);
    return { ok: true, data: activeProfile };
  }

  function normalizeRegistration(data) {
    return {
      full_name: String(data.fullName || "").trim().replace(/\s+/g, " "),
      student_id: String(data.studentId || "").trim().toUpperCase(),
      department: String(data.department || "").trim(),
      course: String(data.course || "").trim(),
      semester: semesterNumber(data.semester)
    };
  }

  if (!client || !client.auth) {
    authError = new Error("Supabase Auth is unavailable. Check the Supabase client scripts and configuration.");
  } else {
    client.auth.onAuthStateChange(function (event, session) {
      authEvent = event;
      sessionVersion++;
      setSession(session);
    });
  }

  var ready = client && client.auth
    ? client.auth.getSession().then(function (result) {
      if (result.error) {
        authError = result.error;
        return null;
      }
      if (sessionVersion === 0) setSession(result.data.session);
      return toStudentSession(activeSession);
    }).catch(function (error) {
      authError = error;
      return null;
    })
    : Promise.resolve(null);

  async function register(data) {
    var validation = window.NB.validation.validateStudent(data, []);
    if (!validation.valid) {
      return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: validation.errors };
    }
    if (authError) return { ok: false, error: mapError(authError, "Registration") };

    var metadata = normalizeRegistration(data);
    if (metadata.semester === null) {
      return {
        ok: false,
        error: "Choose a valid semester.",
        fieldErrors: { semester: "Choose a valid semester." }
      };
    }
    var result = await client.auth.signUp({
      email: String(data.email).trim().toLowerCase(),
      password: String(data.password),
      options: { data: metadata }
    });
    if (result.error) return { ok: false, error: mapError(result.error, "Registration") };

    var user = result.data.user;
    if (user && Array.isArray(user.identities) && user.identities.length === 0) {
      return { ok: false, error: "An account with this email already exists." };
    }
    if (!user) return { ok: false, error: "Supabase did not return a user after registration." };

    if (result.data.session) {
      setSession(result.data.session);
      var profile = await loadProfile(user, true);
      if (!profile.ok) {
        await client.auth.signOut();
        setSession(null);
        return { ok: false, accountCreated: true, error: profile.error };
      }
    }
    return {
      ok: true,
      data: {
        user: user,
        email: user.email || String(data.email).trim().toLowerCase(),
        fullName: metadata.full_name,
        needsConfirmation: !result.data.session
      }
    };
  }

  async function login(identifier, password, remember) {
    var email = String(identifier || "").trim().toLowerCase();
    if (!email || !password) {
      return {
        ok: false,
        error: "Email and password are required.",
        fieldErrors: { identifier: !email ? "College email is required." : "", password: !password ? "Password is required." : "" }
      };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: "Sign in with the college email address registered to this account." };
    }
    if (authError) return { ok: false, error: mapError(authError, "Login") };

    if (window.supabaseAuthStorage) window.supabaseAuthStorage.setRemember(Boolean(remember));
    var result = await client.auth.signInWithPassword({ email: email, password: password });
    if (result.error) return { ok: false, error: mapError(result.error, "Login") };
    if (!result.data.user || !result.data.session) {
      return { ok: false, error: "Supabase did not return an authenticated session." };
    }
    setSession(result.data.session);
    var profile = await loadProfile(result.data.user, true);
    if (!profile.ok) {
      await client.auth.signOut();
      setSession(null);
      return { ok: false, error: profile.error };
    }
    return { ok: true, data: profile.data };
  }

  async function validateSession() {
    await ready;
    if (authError) return { ok: false, reason: "auth", error: mapError(authError, "Session validation") };
    var result = await client.auth.getUser();
    if (result.error || !result.data.user) {
      var hadSession = Boolean(activeSession);
      setSession(null);
      return {
        ok: false,
        reason: result.error && hadSession ? "auth" : "session",
        error: result.error ? mapError(result.error, "Session validation") : "Student login required."
      };
    }
    var current = await client.auth.getSession();
    if (current.error) {
      setSession(null);
      return { ok: false, reason: "session", error: mapError(current.error, "Session validation") };
    }
    if (!current.data.session || current.data.session.user.id !== result.data.user.id) {
      setSession(null);
      return { ok: false, reason: "session", error: "Student login required." };
    }
    setSession(current.data.session);
    var profile = await loadProfile(result.data.user, true);
    if (!profile.ok) return { ok: false, reason: profile.reason, error: profile.error };
    return { ok: true, data: profile.data };
  }

  async function getProfile() {
    await ready;
    var user = activeSession && activeSession.user;
    return loadProfile(user, false);
  }

  async function updateProfile(data) {
    var checked = window.NB.validation.validateStudent(data, null, { profileOnly: true });
    if (!checked.valid) return { ok: false, error: "Please correct the profile fields.", fieldErrors: checked.errors };
    var semester = semesterNumber(data.semester);
    if (semester === null) {
      return {
        ok: false,
        error: "Choose a valid semester.",
        fieldErrors: { semester: "Choose a valid semester." }
      };
    }
    var user = activeSession && activeSession.user;
    if (!user) return { ok: false, error: "Student login required." };
    var result = await client.from("profiles").update({
      full_name: String(data.fullName).trim().replace(/\s+/g, " "),
      department: data.department,
      course: data.course,
      sem: semester
    }).eq("id", user.id).select("id,email,full_name,student_id,department,course,sem").maybeSingle();
    if (result.error) return { ok: false, error: mapError(result.error, "Profile update") };
    if (!result.data) return { ok: false, error: "The profile could not be updated. Check the profile row and its RLS update policy." };
    activeProfile = toProfile(result.data, user);
    return { ok: true, data: activeProfile };
  }

  async function changePassword(currentPassword, newPassword) {
    var user = activeSession && activeSession.user;
    if (!user || !user.email) return { ok: false, error: "Student login required." };
    var check = await client.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (check.error) return { ok: false, error: "Current password is incorrect." };
    var result = await client.auth.updateUser({ password: newPassword });
    if (result.error) return { ok: false, error: mapError(result.error, "Password update") };
    var current = await client.auth.getSession();
    if (current.error) return { ok: false, error: mapError(current.error, "Password update") };
    setSession(current.data.session || check.data.session);
    return { ok: true };
  }

  async function requestPasswordReset(email) {
    if (!client || !client.auth) return { ok: false, error: mapError(authError, "Password reset request") };
    var redirectTo = new URL("student-forgot-password.html", window.location.href).href;
    var result = await client.auth.resetPasswordForEmail(String(email || "").trim().toLowerCase(), { redirectTo: redirectTo });
    if (result.error) return { ok: false, error: mapError(result.error, "Password reset request") };
    return { ok: true };
  }

  async function completePasswordReset(password) {
    if (!client || !client.auth) return { ok: false, error: mapError(authError, "Password reset") };
    var result = await client.auth.updateUser({ password: password });
    if (result.error) return { ok: false, error: mapError(result.error, "Password reset") };
    return { ok: true };
  }

  async function logout() {
    if (!client || !client.auth) return { ok: false, error: mapError(authError, "Logout") };
    var result = await client.auth.signOut({ scope: "local" });
    if (result.error) return { ok: false, error: mapError(result.error, "Logout") };
    setSession(null);
    return { ok: true };
  }

  window.NB.studentAuth = {
    ready: ready,
    authEvent: function () { return authEvent; },
    getInitializationError: function () { return authError; },
    getSession: function () { return toStudentSession(activeSession); },
    getProfile: getProfile,
    validateSession: validateSession,
    register: register,
    login: login,
    updateProfile: updateProfile,
    changePassword: changePassword,
    requestPasswordReset: requestPasswordReset,
    completePasswordReset: completePasswordReset,
    logout: logout
  };
})();
