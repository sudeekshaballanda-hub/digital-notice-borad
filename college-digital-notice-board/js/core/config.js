// Purpose: Defines shared storage keys, categories, limits, and demo configuration.
(function () {
  "use strict";

  /** Create configuration namespaces used by every project layer. */
  window.NB = window.NB || {};
  window.NB.config = {
    storageKeys: {
      notices: "cdnb_notices",
      categories: "cdnb_categories",
      admins: "cdnb_admins",
      adminSession: "cdnb_admin_session",
      studentSession: "cdnb_student_session",
      students: "cdnb_students",
      studentPrefs: "cdnb_student_prefs",
      activityLog: "cdnb_activity_log",
      settings: "cdnb_settings",
      theme: "cdnb_theme",
      seedVersion: "cdnb_seed_version",
      oldAdminSession: "cdnb_session"
    },
    seedVersion: 2,
    schemaVersion: 2,
    sessionHours: 8,
    maxPdfBytes: 1024 * 1024,
    categories: [
      { id: 1, name: "Examination Notices", slug: "examination-notices", description: "Timetables, assessments, and examination updates.", color: "indigo", icon: "calendar" },
      { id: 2, name: "Academic Announcements", slug: "academic-announcements", description: "Classes, curriculum, and academic administration.", color: "teal", icon: "book" },
      { id: 3, name: "Events and Activities", slug: "events-and-activities", description: "Festivals, camps, workshops, and college programmes.", color: "purple", icon: "calendar" },
      { id: 4, name: "Holiday Announcements", slug: "holiday-announcements", description: "College holidays and important closure notices.", color: "coral", icon: "sun" },
      { id: 5, name: "Placement and Internship", slug: "placement-and-internship", description: "Recruitment drives and internship opportunities.", color: "emerald", icon: "briefcase" },
      { id: 6, name: "Scholarships", slug: "scholarships", description: "Scholarship portals, applications, and deadlines.", color: "amber", icon: "tag" },
      { id: 7, name: "General Announcements", slug: "general-announcements", description: "Library, facilities, and other college updates.", color: "sand", icon: "bell" },
      { id: 8, name: "Sports Activities", slug: "sports-activities", description: "Matches, trials, sports meet notices, and results.", color: "olive", icon: "sports" }
    ],
    priorities: ["normal", "important", "urgent"],
    demoAdmin: {
      id: 1,
      username: "admin",
      email: "admin@college.edu",
      password: "Admin@123"
    },
    demoStudent: {
      fullName: "Aarav Sharma",
      studentId: "1CD22CS001",
      email: "aarav.sharma@college.edu",
      department: "Computer Science & Engineering",
      course: "B.E.",
      semester: "Semester 5",
      password: "Student@123"
    },
    departments: ["Computer Science & Engineering","Information Science & Engineering","Electronics & Communication","Electrical & Electronics","Mechanical Engineering","Civil Engineering","Artificial Intelligence & Data Science","Master of Computer Applications","Business Administration"],
    courses: ["B.E.","B.Tech","BCA","B.Sc","B.Com","BBA","M.Tech","MCA","MBA"],
    semesters: ["Semester 1","Semester 2","Semester 3","Semester 4","Semester 5","Semester 6","Semester 7","Semester 8"],
    allowedEmailDomains: []
  };
})();
