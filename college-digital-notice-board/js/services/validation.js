// Purpose: Centralizes validation rules for notice and login forms.
(function () {
  "use strict";
  window.NB = window.NB || {};

  /** Validate a notice for publishing or draft saving. */
  function validateNotice(data, status) {
    var errors = {};
    if (!data.title || data.title.trim().length < 5) errors.title = "Title must be at least 5 characters.";
    else if (data.title.trim().length > 150) errors.title = "Title must not exceed 150 characters.";
    if (!data.categoryId) errors.categoryId = "Choose a category.";
    if (status === "published" && (!data.description || data.description.trim().length < 20)) errors.description = "Description must be at least 20 characters.";
    else if (data.description && data.description.trim().length > 5000) errors.description = "Description must not exceed 5000 characters.";
    if (!["normal", "important", "urgent"].includes(data.priority)) errors.priority = "Choose a valid priority.";
    if (status === "published" && !data.publishDate) errors.publishDate = "Choose a publication date.";
    if (data.publishDate && !window.NB.utils.parseLocalDate(data.publishDate)) errors.publishDate = "Enter a valid publication date.";
    if (data.expiryDate) {
      if (!window.NB.utils.parseLocalDate(data.expiryDate)) errors.expiryDate = "Enter a valid expiry date.";
      else if (data.publishDate && data.expiryDate < data.publishDate) errors.expiryDate = "Expiry date must be on or after the publication date.";
    }
    if (data.attachment) {
      if (data.attachment.type !== "application/pdf") errors.attachment = "Only PDF files are allowed.";
      else if (data.attachment.size > window.NB.config.maxPdfBytes) errors.attachment = "PDF must be 1 MB or smaller.";
    }
    return { valid: Object.keys(errors).length === 0, errors: errors };
  }

  /** Validate required login fields. */
  function validateLogin(identifier, password) {
    var errors = {};
    if (!identifier || !identifier.trim()) errors.identifier = "Username or email is required.";
    if (!password) errors.password = "Password is required.";
    return { valid: Object.keys(errors).length === 0, errors: errors };
  }

  /** Validate and normalize a student registration or profile payload. */
  function validateStudent(data, existing, options) {
    var errors = {};
    var profileOnly = options && options.profileOnly;
    var name = String(data.fullName || "").trim().replace(/\s+/g, " ");
    if (name.length < 3) errors.fullName = "Full name must be at least 3 characters.";
    else if (name.length > 60) errors.fullName = "Full name must not exceed 60 characters.";
    else if (!/^[A-Za-z .'-]+$/.test(name)) errors.fullName = "Use letters, spaces, periods, apostrophes or hyphens only.";
    if (!profileOnly) {
      var studentId = String(data.studentId || "").trim().toUpperCase();
      var email = String(data.email || "").trim().toLowerCase();
      if (!studentId) errors.studentId = "Student ID / USN is required.";
      else if (!/^[A-Za-z0-9]{6,15}$/.test(studentId)) errors.studentId = "USN must be 6–15 letters or digits.";
      if (!email) errors.email = "College email is required.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid college email.";
      if (existing) {
        if (existing.some(function (item) { return String(item.email || "").toLowerCase() === email; })) errors.email = "An account with this email already exists";
        if (existing.some(function (item) { return String(item.studentId).toUpperCase() === studentId; })) errors.studentId = "An account with this USN already exists";
      }
    }
    if (!data.department) errors.department = "Choose a department.";
    if (!data.course) errors.course = "Choose a course.";
    if (!data.semester) errors.semester = "Choose a semester.";
    if (!profileOnly) {
      var password = String(data.password || "");
      if (!password) errors.password = "Password is required.";
      else if (password.length < 8) errors.password = "Password must be at least 8 characters.";
      else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) errors.password = "Use upper and lowercase letters, a number and a special character.";
      else if (password.toLowerCase() === String(data.email || "").trim().toLowerCase() || password.toLowerCase() === String(data.studentId || "").trim().toLowerCase()) errors.password = "Password cannot equal the email or USN.";
      if (!data.confirmPassword) errors.confirmPassword = "Confirm your password.";
      else if (data.confirmPassword !== password) errors.confirmPassword = "Passwords do not match.";
      if (!data.terms) errors.terms = "You must agree to the Terms and Conditions.";
    }
    return { valid: Object.keys(errors).length === 0, errors: errors };
  }

  /** Return a password strength level and 1–4 segment strength. */
  function getPasswordStrength(password) {
    var score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) score++;
    return { score: score, label: ["Weak","Weak","Fair","Good","Strong"][score] };
  }

  window.NB.validation = { validateNotice: validateNotice, validateLogin: validateLogin, validateStudent: validateStudent, getPasswordStrength: getPasswordStrength };
})();
