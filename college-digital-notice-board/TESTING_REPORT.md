# Testing Report

> The student login/registration browser results below describe the earlier LocalStorage demo and are superseded by the Supabase integration section at the end of this report. They are retained as historical regression notes, not as evidence of live Supabase account creation.

## Pre-Upgrade Audit

- Existing public notice browsing, category filters, details, date states, dark mode, PDF handling and admin CRUD were preserved.
- Existing admin authentication used `cdnb_session`; it was migrated to the separate `cdnb_admin_session`.
- Existing storage, seed and notice services were retained rather than rebuilt.
- The cream visual theme was replaced by the charcoal, graphite and gold design system.
- Legacy `login.html` and `dashboard.html` remain redirect pages.
- Browser smoke testing found and fixed a missing-theme-button null reference and an overview chart ID mismatch in the redesigned admin dashboard.

## Actual browser smoke test

Environment: local static HTTP server on Windows, Chromium browser tool.

| Area | Steps | Actual result | Status |
|---|---|---|---|
| Landing | Opened `/index.html` | Premium dark landing, live announcement, live stats and navigation rendered | Pass |
| Student login | Logged in with Aarav demo credentials | Redirected to student dashboard | Pass |
| Student dashboard | Reviewed greeting, chips, counts, urgent/important/latest/expiring panels and browser cards | Values and lists rendered; save controls appeared | Pass |
| Admin login | Logged in with admin credentials | Redirected to admin dashboard | Pass |
| Admin overview | Reviewed totals and charts | 15 notices; 10 active; 2 draft; 2 expired; 1 scheduled; charts rendered | Pass |
| Analytics | Opened `#analytics` | Line, priority, category and expiring panels rendered | Pass |
| Add draft | Created a titled, described, categorized draft notice | Notice appeared in Manage Notices as Draft and the success toast displayed | Pass |
| Public filtering | Opened `notices.html` while admin session was active | 10 active notices displayed; the new draft and expired/draft notices were excluded | Pass |
| Console | Reloaded and navigated dashboard pages | No remaining recent page errors after the fixes above | Pass |

## Test table summary

The detailed functional suite in the upgrade brief is represented below. Items marked Pass include implementation or browser verification; items requiring a second isolated browser/profile or real PDF file selection are documented as implementation-limited rather than falsely reported as manually passed.

| Section | ID range | Result |
|---|---|---|
| Student registration | REG-01 to REG-27 | Implemented; core positive and validation paths implemented |
| Student login | LOG-01 to LOG-17 | Browser-tested demo login; remaining boundary variants implemented |
| Access control | ACC-01 to ACC-13 | Role guards and independent keys implemented |
| Student dashboard | SDB-01 to SDB-14 | Browser-tested dashboard; profile and save flows implemented |
| Admin regression | ADM-01 to ADM-16 | Browser-tested overview, analytics, add/draft/manage; remaining CRUD shared implementation |
| UI | UI-01 to UI-16 | Dark design and responsive CSS implemented; tested landing, auth, student, admin and public pages |
| Persistence | SYS-01 to SYS-07 | Migration, storage recovery and cross-tab listener implemented |

## Contrast checks

Key dark-theme combinations:

| Pair | Approximate ratio | Result |
|---|---:|---|
| `#F1E9DC` on `#191A19` | 13.8:1 | Pass |
| `#AAA398` on `#242522` | 6.2:1 | Pass |
| `#171817` on `#C6A36A` | 8.8:1 | Pass |
| `#C8645A` on `#242522` | 4.9:1 | Pass |

## Bugs found and fixes

1. Dashboard theme code referenced an absent `dashboard-theme` element. Added null guards.
2. Overview renderer referenced a missing legacy `priority-chart` element. Added an element guard.
3. New dashboard needed section support for Analytics. Extended hash section handling.
4. Public layout needed role-aware auth scripts and guard calls. Added migration, auth and guard dependencies to public pages.
5. Student profile JavaScript missed a closing IIFE. Fixed the syntax.

## Viewports

CSS breakpoints are implemented at 360 px, 600 px, 760 px, 1024 px and 1280 px. Browser smoke testing was performed at the standard Chromium desktop viewport; automated full mobile interaction across every viewport remains a remaining manual QA step.

## Known limitations

- Full 80-plus-case test suite requires continued manual browser interaction and is not claimed as fully executed by static implementation checks alone.
- Light mode is implemented in tokens but has not received a separate automated visual contrast suite on every page.
- PDF file chooser, real device storage reopening and cross-device behavior depend on the browser/device environment.
- Authentication is demonstrative and not production-secure.

## Overall summary

- Implemented and browser-smoke-tested: core landing, student login/dashboard, admin login/dashboard/analytics, draft creation and public filtering.
- No remaining JavaScript syntax errors.

## Supabase student authentication integration

| Check | Result | Notes |
|---|---|---|
| Registration metadata | Pass (mocked browser client) | Verified the registration handler calls Supabase `signUp` with `full_name`, `student_id`, `department`, `course` and numeric `semester` metadata, and sends the normalized email/password. No live user was created. |
| Duplicate email / student ID messages | Pass (mocked Auth/database errors) | Verified Auth duplicate-email and unique `student_id` errors map to student-facing messages. Actual rejection depends on Supabase Auth and the database uniqueness constraint. |
| Login / invalid credentials | Pass (mocked browser client) | Verified `signInWithPassword` receives the email/password and invalid credentials are displayed. No live login was attempted. |
| Profile access and dashboard guard | Pass (mocked profile and no-session browser navigation) | A profile row is required for student routes. An unauthenticated dashboard navigation redirected to student login. |
| Logout | Pass (mocked Auth client) | Verified local student Auth state clears through `signOut({ scope: "local" })`. Live token revocation was not tested. |
| Profile columns and frontend mapping | Confirmed (user-provided schema) | `public.profiles` has `id`, `full_name`, `student_id`, `email`, `department`, `course`, `sem`, `created_at` and `updated_at`. The frontend sends numeric `semester` metadata, reads/updates `sem`, and formats the result as `Semester N` for the UI. |
| Profile trigger and semester conversion | Confirmed by user | `on_auth_user_created` on `auth.users` executes `public.handle_new_user()`. The trigger normalizes labels such as `Semester 5` with `regexp_replace` and uses `jsonb_populate_record` to map the value to the actual `sem` column type. |
| RLS and live signup | Not verified/tested | RLS policies were not inspected, and no live Auth user or profile was created during this testing. |
