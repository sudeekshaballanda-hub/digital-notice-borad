// Purpose: Implements public/admin notice APIs and shared filtering, sorting, and statistics.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var config = window.NB.config;
  var storage = window.NB.storage;
  var utils = window.NB.utils;

  /** Return the live state of a notice using local calendar dates. */
  function getNoticeState(notice, today) {
    if (!notice || notice.status === "draft") return "draft";
    var todayValue = today || utils.todayString();
    if (notice.publishDate > todayValue) return "scheduled";
    if (notice.expiryDate && notice.expiryDate < todayValue) return "expired";
    return "active";
  }

  /** Determine whether an active notice was published within the last three days. */
  function isNew(notice) {
    if (getNoticeState(notice) !== "active") return false;
    var age = utils.differenceInDays(notice.publishDate, utils.todayString());
    return age >= 0 && age <= 3;
  }

  /** Apply shared search, category, priority, state, and sorting rules. */
  function applyFilters(list, filters) {
    var options = filters || {};
    var query = String(options.q || "").trim().toLowerCase();
    var result = list.filter(function (notice) {
      if (query && !(notice.title + " " + notice.description).toLowerCase().includes(query)) return false;
      if (options.categoryId && Number(notice.categoryId) !== Number(options.categoryId)) return false;
      if (options.priority && notice.priority !== options.priority) return false;
      if (options.state && getNoticeState(notice) !== options.state) return false;
      return true;
    });
    var sort = options.sort || "newest";
    result.sort(function (a, b) {
      if (sort === "oldest") return a.publishDate.localeCompare(b.publishDate) || a.createdAt.localeCompare(b.createdAt);
      if (sort === "priority") {
        var rank = { urgent: 0, important: 1, normal: 2 };
        return rank[a.priority] - rank[b.priority] || b.publishDate.localeCompare(a.publishDate);
      }
      if (sort === "expiring") {
        var aExp = a.expiryDate || "9999-12-31";
        var bExp = b.expiryDate || "9999-12-31";
        return aExp.localeCompare(bExp);
      }
      if (sort === "title") return a.title.localeCompare(b.title);
      return b.publishDate.localeCompare(a.publishDate) || b.createdAt.localeCompare(a.createdAt);
    });
    return result;
  }

  /** Get categories with live active notice counts. */
  function getCategories() {
    var categories = storage.getCollection(config.storageKeys.categories);
    var publicNotices = getPublicNotices({});
    if (!publicNotices.ok) return publicNotices;
    var notices = publicNotices.data;
    return { ok: true, data: categories.map(function (category) {
      return Object.assign({}, category, { count: notices.filter(function (notice) { return notice.categoryId === category.id; }).length });
    }) };
  }

  /** Return active public notices and optional filters. */
  function getPublicNotices(filters) {
    var all = storage.getCollection(config.storageKeys.notices).filter(function (notice) {
      return getNoticeState(notice) === "active";
    });
    return { ok: true, data: applyFilters(all, filters) };
  }

  /** Return every notice for an authenticated admin. */
  function getAllNotices(filters) {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    return { ok: true, data: applyFilters(storage.getCollection(config.storageKeys.notices), filters) };
  }

  /** Return a notice by ID according to public or admin access. */
  function getNoticeById(id, options) {
    var notice = storage.getCollection(config.storageKeys.notices).find(function (item) { return item.id === id; });
    if (!notice) return { ok: false, error: "Notice not found." };
    if (options && options.asAdmin) {
      if (!window.NB.auth.requireAdmin().ok) return { ok: false, error: "Admin login required." };
      return { ok: true, data: notice };
    }
    var state = getNoticeState(notice);
    if (state !== "active") return { ok: false, error: "This notice is not available." };
    return { ok: true, data: notice };
  }

  /** Create a notice after server-equivalent validation and authorization. */
  function createNotice(data) {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    var status = data.status === "draft" ? "draft" : "published";
    var validation = window.NB.validation.validateNotice(data, status);
    if (!validation.valid) return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: validation.errors };
    var now = new Date().toISOString();
    var notice = {
      id: utils.generateId("N"),
      title: data.title.trim(),
      description: data.description ? data.description.trim() : "",
      categoryId: Number(data.categoryId),
      adminId: auth.data.adminId,
      priority: data.priority,
      publishDate: data.publishDate,
      expiryDate: data.expiryDate || null,
      status: status,
      attachment: data.attachment || null,
      createdAt: now,
      updatedAt: now
    };
    var notices = storage.getCollection(config.storageKeys.notices);
    notices.unshift(notice);
    var saved = storage.saveCollection(config.storageKeys.notices, notices);
    if (saved.ok && window.NB.activity) window.NB.activity.log("created", notice.title);
    return saved.ok ? { ok: true, data: notice } : saved;
  }

  /** Update an existing notice after authorization and validation. */
  function updateNotice(id, data) {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    var status = data.status === "draft" ? "draft" : "published";
    var validation = window.NB.validation.validateNotice(data, status);
    if (!validation.valid) return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: validation.errors };
    var notices = storage.getCollection(config.storageKeys.notices);
    var index = notices.findIndex(function (notice) { return notice.id === id; });
    if (index < 0) return { ok: false, error: "Notice not found." };
    notices[index] = Object.assign({}, notices[index], {
      title: data.title.trim(),
      description: data.description ? data.description.trim() : "",
      categoryId: Number(data.categoryId),
      priority: data.priority,
      publishDate: data.publishDate,
      expiryDate: data.expiryDate || null,
      status: status,
      attachment: data.attachment || null,
      updatedAt: new Date().toISOString()
    });
    var saved = storage.saveCollection(config.storageKeys.notices, notices);
    if (saved.ok && window.NB.activity) window.NB.activity.log("updated", notices[index].title);
    return saved.ok ? { ok: true, data: notices[index] } : saved;
  }

  /** Change only a notice's stored status. */
  function setNoticeStatus(id, status) {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    if (!["draft", "published"].includes(status)) return { ok: false, error: "Invalid status." };
    var notices = storage.getCollection(config.storageKeys.notices);
    var notice = notices.find(function (item) { return item.id === id; });
    if (!notice) return { ok: false, error: "Notice not found." };
    notice.status = status;
    notice.updatedAt = new Date().toISOString();
    var saved = storage.saveCollection(config.storageKeys.notices, notices);
    if (saved.ok && window.NB.activity) window.NB.activity.log(status === "published" ? "published" : "unpublished", notice.title);
    return saved.ok ? { ok: true, data: notice } : saved;
  }

  /** Delete a notice permanently after authorization. */
  function deleteNotice(id) {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    var notices = storage.getCollection(config.storageKeys.notices);
    var removed = notices.find(function (notice) { return notice.id === id; });
    var filtered = notices.filter(function (notice) { return notice.id !== id; });
    if (filtered.length === notices.length) return { ok: false, error: "Notice not found." };
    var saved = storage.saveCollection(config.storageKeys.notices, filtered);
    if (saved.ok && window.NB.activity) window.NB.activity.log("deleted", removed.title);
    return saved.ok ? { ok: true, data: null } : saved;
  }

  /** Return live dashboard statistics. */
  function getDashboardStats() {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    var all = storage.getCollection(config.storageKeys.notices);
    var states = all.map(function (notice) { return getNoticeState(notice); });
    var published = all.filter(function (notice) { return notice.status === "published"; });
    var categories = getCategories().data.map(function (category) {
      var count = all.filter(function (notice) { return notice.categoryId === category.id; }).length;
      return { id: category.id, name: category.name, count: count, color: category.color };
    });
    var priorities = ["normal", "important", "urgent"].map(function (priority) {
      return { priority: priority, count: all.filter(function (notice) { return notice.priority === priority; }).length };
    });
    var expiring = all.filter(function (notice) {
      return getNoticeState(notice) === "active" && notice.expiryDate &&
        utils.differenceInDays(utils.todayString(), notice.expiryDate) >= 0 &&
        utils.differenceInDays(utils.todayString(), notice.expiryDate) <= 7;
    }).sort(function (a, b) { return a.expiryDate.localeCompare(b.expiryDate); });
    var recent = all.slice().sort(function (a, b) { return b.updatedAt.localeCompare(a.updatedAt); }).slice(0, 5);
    return { ok: true, data: {
      total: all.length,
      published: published.length,
      active: states.filter(function (state) { return state === "active"; }).length,
      drafts: states.filter(function (state) { return state === "draft"; }).length,
      scheduled: states.filter(function (state) { return state === "scheduled"; }).length,
      expired: states.filter(function (state) { return state === "expired"; }).length,
      urgentActive: all.filter(function (notice) { return notice.priority === "urgent" && getNoticeState(notice) === "active"; }).length,
      attachments: all.filter(function (notice) { return notice.attachment; }).length,
      categories: categories,
      priorities: priorities,
      expiring: expiring,
      recent: recent
    } };
  }

  /** Return published notice counts grouped by ISO week for the last eight weeks. */
  function getPublishedPerWeek() {
    var all = storage.getCollection(config.storageKeys.notices).filter(function (notice) { return notice.status === "published"; });
    var weeks = [];
    for (var i = 7; i >= 0; i--) {
      var end = new Date();
      end.setHours(12, 0, 0, 0);
      end.setDate(end.getDate() - i * 7);
      var start = new Date(end);
      start.setDate(start.getDate() - 6);
      var count = all.filter(function (notice) {
        var date = utils.parseLocalDate(notice.publishDate);
        return date && date >= start && date <= end;
      }).length;
      weeks.push({ label: end.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), count: count });
    }
    return { ok: true, data: weeks };
  }

  /** Return a count breakdown for all live notice states. */
  function getStatusBreakdown() {
    var all = storage.getCollection(config.storageKeys.notices);
    var states = ["active", "scheduled", "expired", "draft"].map(function (state) {
      return { state: state, count: all.filter(function (notice) { return getNoticeState(notice) === state; }).length };
    });
    return { ok: true, data: states };
  }

  /** Return active notices expiring within the next seven days. */
  function getExpiringSoon() {
    var today = utils.todayString();
    var list = storage.getCollection(config.storageKeys.notices).filter(function (notice) {
      return getNoticeState(notice) === "active" && notice.expiryDate &&
        utils.differenceInDays(today, notice.expiryDate) >= 0 &&
        utils.differenceInDays(today, notice.expiryDate) <= 7;
    }).sort(function (a, b) { return a.expiryDate.localeCompare(b.expiryDate); });
    return { ok: true, data: list };
  }

  /** Reset demo notices and optionally student accounts through an admin-only API. */
  function resetDemoData(resetStudents) {
    var auth = window.NB.auth.requireAdmin();
    if (!auth.ok) return auth;
    window.NB.seed.seedDemoData(true);
    window.NB.activity.reset();
    if (window.NB.activity) window.NB.activity.log("reset", "Demo data");
    if (resetStudents) {
      storage.removeItem(config.storageKeys.students);
      storage.removeItem(config.storageKeys.studentPrefs);
      storage.removeItem(config.storageKeys.studentSession);
      sessionStorage.removeItem(config.storageKeys.studentSession);
      window.NB.migration.migrate();
    }
    return { ok: true, data: null };
  }

  window.NB.notices = {
    getNoticeState: getNoticeState,
    isNew: isNew,
    getCategories: getCategories,
    getPublicNotices: getPublicNotices,
    getAllNotices: getAllNotices,
    getNoticeById: getNoticeById,
    createNotice: createNotice,
    updateNotice: updateNotice,
    setNoticeStatus: setNoticeStatus,
    deleteNotice: deleteNotice,
    getDashboardStats: getDashboardStats,
    getPublishedPerWeek: getPublishedPerWeek,
    getStatusBreakdown: getStatusBreakdown,
    getExpiringSoon: getExpiringSoon,
    resetDemoData: resetDemoData,
    applyFilters: applyFilters
  };
})();
