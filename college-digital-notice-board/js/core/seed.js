// Purpose: Seeds sample categories, admin, and relative-date notice data.
(function () {
  "use strict";
  window.NB = window.NB || {};
  var config = window.NB.config;
  var storage = window.NB.storage;
  var utils = window.NB.utils;

  /** Build a valid-looking tiny PDF data URL for demo attachments. */
  function createSeedPdf(title) {
    var stream = "BT /F1 16 Tf 50 760 Td (" + title.replace(/[()]/g, "") + ") Tj ET";
    var objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream"
    ];
    var pdf = "%PDF-1.4\n";
    var offsets = [0];
    objects.forEach(function (body, index) {
      offsets.push(pdf.length);
      pdf += (index + 1) + " 0 obj\n" + body + "\nendobj\n";
    });
    var xref = pdf.length;
    pdf += "xref\n0 " + (objects.length + 1) + "\n";
    pdf += "0000000000 65535 f \n";
    offsets.slice(1).forEach(function (offset) {
      pdf += String(offset).padStart(10, "0") + " 00000 n \n";
    });
    pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    var binary = "";
    for (var i = 0; i < pdf.length; i++) binary += String.fromCharCode(pdf.charCodeAt(i));
    return "data:application/pdf;base64," + btoa(binary);
  }

  /** Shift today's date by a number of days. */
  function dateByOffset(offset) {
    var date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + offset);
    return utils.todayString ? (function () {
      var year = date.getFullYear();
      var month = String(date.getMonth() + 1).padStart(2, "0");
      var day = String(date.getDate()).padStart(2, "0");
      return year + "-" + month + "-" + day;
    })() : "";
  }

  /** Seed demo data once or whenever a reset is requested. */
  function seedDemoData(force) {
    var currentVersion = Number(storage.getItem(config.storageKeys.seedVersion) || 0);
    if (!force && currentVersion >= config.seedVersion) return { ok: true, seeded: false };
    storage.setItem(config.storageKeys.categories, config.categories);
    storage.setItem(config.storageKeys.admins, [{
      id: 1,
      username: "admin",
      email: "admin@college.edu",
      passwordHash: ""
    }]);
    var now = new Date().toISOString();
    var pdfOne = createSeedPdf("Mid-Semester Examination Timetable");
    var pdfTwo = createSeedPdf("Placement Drive Guidelines");
    var notices = [
      ["Mid-Semester Examination Timetable", "The mid-semester examination timetable for all undergraduate departments is now available. Students must report 30 minutes before the scheduled time and carry their valid college identity cards.", 1, "urgent", -1, 10, "published", { name: "Mid-Semester-Timetable.pdf", type: "application/pdf", size: atob(pdfOne.split(",")[1]).length, dataUrl: pdfOne }],
      ["Internal Assessment Marks Submission", "Faculty members are requested to submit internal assessment marks through the department office portal before the published deadline.", 1, "important", -3, 5, "published", null],
      ["Library Timings for Examination Week", "The central library will remain open from 8:00 AM to 10:00 PM during the examination period. Reference material may not be issued overnight.", 8, "normal", -2, 20, "published", null],
      ["TCS Campus Drive Registration", "TCS recruiters will conduct a campus drive for final-year students. Eligible candidates must complete registration and upload their updated resumes.", 5, "urgent", -1, 7, "published", { name: "TCS-Placement-Guidelines.pdf", type: "application/pdf", size: atob(pdfTwo.split(",")[1]).length, dataUrl: pdfTwo }],
      ["National Scholarship Portal Deadline", "Applications under eligible national scholarship schemes must be submitted on the NSP portal before the deadline. Verify bank and Aadhaar details.", 6, "important", -5, 4, "published", null],
      ["Annual Sports Meet", "The annual inter-college sports meet will begin in the main stadium. Entries for athletics, cricket, football, badminton, and volleyball are open.", 7, "important", 0, 12, "published", null],
      ["Tech Fest Hackathon 2026", "Registration is open for the 24-hour college hackathon. Teams may contain two to four students; problem statements will be announced on event day.", 3, "important", 0, 15, "published", null],
      ["Republic Day Campus Programme", "The Republic Day programme will include flag hoisting and cultural performances. Students should assemble near the central quadrangle by 8:15 AM.", 3, "normal", -8, 30, "published", null],
      ["Diwali Holiday Announcement", "The college will remain closed for Diwali break. Administrative offices will reopen after the holiday period.", 4, "normal", -9, -2, "published", null],
      ["Fee Payment Deadline", "Students should complete semester fee payment by the announced date to avoid a late payment fine. Keep the transaction receipt for verification.", 2, "urgent", -12, -4, "published", null],
      ["NSS Community Camp", "The NSS unit invites volunteers for a week-long community service camp. Registration closes through the NSS coordinator's office.", 3, "normal", 10, 25, "scheduled", null],
      ["Final Year Project Review", "All final-year project teams must submit a review presentation and work summary. The detailed department-wise schedule will follow.", 2, "normal", 0, null, "draft", null],
      ["Merit Scholarship Interview", "Shortlisted merit scholarship candidates are required to attend a document verification interview with the scholarship committee.", 6, "important", 0, null, "draft", null],
      ["Guest Lecture on Artificial Intelligence", "A guest lecture on responsible artificial intelligence and career opportunities is scheduled for students of computer science and allied disciplines.", 2, "normal", -4, 12, "published", null],
      ["Inter-Department Badminton Trials", "Badminton trials for the inter-department team will take place in the indoor court. Participants must bring their college identity cards.", 7, "normal", -2, 8, "published", null]
    ];
    var mapped = notices.map(function (item, index) {
      var publish = item[6] === "scheduled" ? dateByOffset(item[4]) : dateByOffset(item[4]);
      var expiry = item[5] === null ? null : dateByOffset(item[5]);
      return {
        id: "N" + (index + 1).toString().padStart(3, "0") + "-" + Date.now().toString(36),
        title: item[0],
        description: item[1],
        categoryId: item[2],
        adminId: 1,
        priority: item[3],
        publishDate: publish,
        expiryDate: expiry,
        status: item[6] === "scheduled" ? "published" : item[6],
        attachment: item[7],
        createdAt: new Date(Date.now() - (15 - index) * 86400000).toISOString(),
        updatedAt: now
      };
    });
    storage.setItem(config.storageKeys.notices, mapped);
    storage.setItem(config.storageKeys.seedVersion, config.seedVersion);
    return { ok: true, seeded: true };
  }

  window.NB.seed = { seedDemoData: seedDemoData, createSeedPdf: createSeedPdf };
  seedDemoData(false);
})();
