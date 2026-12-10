# College Digital Notice Board

A static academic notice platform for visitors, registered students and administrators. The project uses HTML5, CSS3, vanilla JavaScript, Supabase Authentication for students, and browser storage for demo notice-board data.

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
- Supabase JS v2 for student Authentication and `public.profiles`
- LocalStorage/SessionStorage for notice-board demo data, saved-notice preferences, the separate demo admin session, and temporary route notices

No application server, framework, package manager or build tool is used. Serve the site over HTTP and configure the Supabase Auth redirect allowlist for the deployed origin.

## Design

The dark theme is the default. The palette uses deep charcoal `--bg`, graphite `--surface`, champagne gold `--gold`, warm ivory `--text`, bronze, muted brick, sage and dusty blue. Public pages are full bleed; dashboards and profile views use a rounded app shell over the warm taupe canvas at widths of 1280 px and above. A matching light theme is included.

Typography uses Georgia for display headings and Segoe UI/system sans-serif for interface text. No external font or icon service is required.

## Architecture

```text
Presentation                         Business Logic                         Data
js/pages + js/ui  ---------------->  js/services  ----------------------->  Supabase Auth + public.profiles
HTML, CSS, DOM rendering              validation, Auth, notice rules         LocalStorage for demo notice data
```

Student profile creation relies on a Supabase database trigger. The trigger, table constraints and RLS policies must be verified in the Supabase project; no schema migration is included in this repository. Notice content and administrator authentication remain browser-side demo functionality.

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

Student credentials are managed by Supabase Auth. Signup sends `full_name`, `student_id`, `department`, `course` and `semester` as Auth user metadata; the configured database trigger is responsible for inserting the corresponding `public.profiles` row. Profile reads/updates use that table. No phone numbers, addresses or identity documents are collected.

Student routes require a server-validated Supabase session and a readable matching profile row. The remember-me choice stores Supabase Auth session data in LocalStorage or SessionStorage; Auth token expiry is controlled by Supabase. Administrator authentication remains a separate browser-side demo flow.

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

Student accounts must be registered through Supabase Auth; the previous browser-demo student account is not a Supabase account.

## Notice rules

Notice state is always computed:

- **Draft:** stored status is draft.
- **Scheduled:** published status with a future publication date.
- **Expired:** published status with an expiry date before today.
- **Active:** published, publication reached and not expired. A notice expiring today remains active.
- **NEW:** active and published within the last three local calendar days.

## Setup

Serve the project over HTTP:

```text
python -m http.server 8000
```

Then visit `http://localhost:8000/college-digital-notice-board/`. Configure the matching redirect URL in Supabase Auth before testing email confirmation or password recovery.

For development or when updating dependencies, run `npm ci` followed by `npm run build:supabase` from the project directory. The generated `js/supabase-client.bundle.js` is loaded locally by the HTML pages and should be included in static deployments.

## Resetting demo data

Use **Reset Demo Data** in the administrator overview. The reset restores notices and activity while preserving other browser data unless a full account reset is explicitly chosen in the implementation.

## Authentication limitation

Student authentication uses Supabase Auth. Supabase session tokens are held in browser storage by the client, so users should sign out on shared devices. The separate administrator demo authentication and notice data remain browser-side and are not production-secure. Verify the profile trigger and RLS policies in the Supabase Dashboard; this repository cannot confirm their deployed state.

Student password recovery sends a Supabase reset link. Its redirect URL must be included in the Supabase Auth URL allowlist.

## Browser support

Modern Chrome, Edge, Firefox and Safari with LocalStorage, Crypto API and SVG support. PDF preview and download use Blob/object URLs.

## Known limitations

- Browser storage is commonly limited to roughly 5 MB per origin.
- Data is not shared across browsers or devices.
- Administrator authentication and notice data are demonstrative and modifiable.
- Profile creation depends on a database trigger and RLS configuration that are not defined in this repository.
- PDF attachments are limited to 1 MB.
- The migration leaves existing notices untouched.

## Future scope

Secure server-side administrator authorization, role permissions, server-side file storage and push notifications.
