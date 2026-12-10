# College Digital Notice Board

A frontend-only academic notice platform for visitors, registered students and administrators. The project uses HTML5, CSS3, vanilla JavaScript and browser storage only.

## User roles

- **Visitor:** browse active notices, categories, details and project information.
- **Student:** register, log in, save notices, view a personalised dashboard and edit profile details.
- **Administrator:** manage notices, analytics, activity and demo data through a separate login.

## Features

Visitor landing page, public notice search/filter/sort, category browsing, notice details, PDF attachments, NEW and priority labels, live expiry states, student accounts, remember-me sessions, saved notices, profile editing, password changes, demo password reset, admin CRUD, live charts, activity logging and a premium dark visual system.

## Technologies

- HTML5 for semantic pages and forms
- CSS3 for the graphite/gold design system and responsive layouts
- Vanilla JavaScript ES6+ for presentation and business logic
- LocalStorage for notices, accounts, preferences and activity
- SessionStorage for unticked student sessions and temporary route notices

No backend, framework, package manager or build tool is used. The site supports direct `file://` use and static HTTP servers.

## Design

The dark theme is the default. The palette uses deep charcoal `--bg`, graphite `--surface`, champagne gold `--gold`, warm ivory `--text`, bronze, muted brick, sage and dusty blue. Public pages are full bleed; dashboards and profile views use a rounded app shell over the warm taupe canvas at widths of 1280 px and above. A matching light theme is included.

Typography uses Georgia for display headings and Segoe UI/system sans-serif for interface text. No external font or icon service is required.

## Architecture

```text
Presentation                         Business Logic                         Data
js/pages + js/ui  ---------------->  js/services  ----------------------->  js/core/storage.js
HTML, CSS, DOM rendering              auth, validation, CRUD, prefs          LocalStorage and sessionStorage
                                       REST-equivalent service APIs
```

In a production migration, presentation becomes a static or rendered frontend, `js/services` maps to Node.js/Express handlers, and `js/core/storage.js` maps to MySQL repositories.

## Pages and access

| Page | Access |
|---|---|
| `index.html` | Public |
| `notices.html` | Public |
| `notice-details.html` | Public; admin preview when signed in |
| `categories.html` | Public |
| `about.html` | Public |
| `student-register.html` | Student guest |
| `student-login.html` | Student guest |
| `student-forgot-password.html` | Student guest |
| `student-dashboard.html` | Student |
| `student-profile.html` | Student |
| `admin-login.html` | Admin guest |
| `admin-dashboard.html` | Administrator |
| `login.html` | Redirect to `admin-login.html` |
| `dashboard.html` | Redirect to `admin-dashboard.html` |

## Data model

Existing notice records are preserved with `id`, `title`, `description`, `categoryId`, `adminId`, `priority`, `publishDate`, `expiryDate`, `status`, `attachment`, `createdAt` and `updatedAt`.

Student accounts contain `id`, `fullName`, `studentId`, `email`, `department`, `course`, `semester`, `passwordHash`, `salt`, `createdAt` and `lastLoginAt`. They do not collect phone numbers, addresses or identity documents.

Students and administrators use independent sessions. The admin session expires after eight hours. Remember-me student sessions expire after seven days; otherwise sessions use sessionStorage.

## Storage keys

- `cdnb_notices`
- `cdnb_categories`
- `cdnb_admins`
- `cdnb_admin_session`
- `cdnb_students`
- `cdnb_student_session`
- `cdnb_student_prefs`
- `cdnb_activity_log`
- `cdnb_theme`
- `cdnb_settings`
- `cdnb_seed_version`
- `cdnb_session` (legacy key; migrated and removed)

## Demo credentials

**Administrator**
- Username: `admin`
- Email: `admin@college.edu`
- Password: `Admin@123`

**Student**
- Email: `aarav.sharma@college.edu`
- USN: `1CD22CS001`
- Password: `Student@123`

## Notice rules

Notice state is always computed:

- **Draft:** stored status is draft.
- **Scheduled:** published status with a future publication date.
- **Expired:** published status with an expiry date before today.
- **Active:** published, publication reached and not expired. A notice expiring today remains active.
- **NEW:** active and published within the last three local calendar days.

## Setup

Open `college-digital-notice-board/index.html` directly, or serve the project with:

```text
python -m http.server 8000
```

Then visit `http://localhost:8000/college-digital-notice-board/`.

## Resetting demo data

Use **Reset Demo Data** in the administrator overview. The reset restores notices and activity while preserving other browser data unless a full account reset is explicitly chosen in the implementation.

## Authentication limitation

> This is a frontend-only academic demonstration. Accounts, password hashes and sessions are stored in the browser and can be read or modified by anyone with access to the device. This is NOT secure authentication and must never be used with real credentials or in production. A real deployment requires server-side authentication (for example Node.js/Express with bcrypt, MySQL and secure HTTP-only sessions).

The demo forgot-password flow resets browser-local passwords and does not send email.

## Browser support

Modern Chrome, Edge, Firefox and Safari with LocalStorage, Crypto API and SVG support. PDF preview and download use Blob/object URLs.

## Known limitations

- Browser storage is commonly limited to roughly 5 MB per origin.
- Data is not shared across browsers or devices.
- Password storage and sessions are demonstrative and modifiable.
- PDF attachments are limited to 1 MB.
- The migration leaves existing notices untouched.

## Future scope

Node.js/Express/MySQL, bcrypt or Argon2 passwords, secure HTTP-only sessions, role permissions, email verification, real reset links, server-side file storage and push notifications.
