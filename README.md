# 🎓 College Digital Notice Board

A centralized, web-based platform designed to simplify communication between college administration and students through digital announcements, organized notices, and accessible information.

<p align="center">
  <strong>One Platform. Every Announcement. Better Campus Communication.</strong>
</p>

---

## 📌 About the Project

The **College Digital Notice Board** is a web application developed to modernize the traditional college notice board system.

In many educational institutions, students depend on physical notice boards, messaging groups, and scattered communication channels to receive important announcements. This can lead to missed updates, delayed communication, and difficulty finding relevant information.

Our solution provides a centralized digital platform where administrators can manage college announcements and students can conveniently access published notices from anywhere.

The platform aims to make campus communication more organized, accessible, and efficient.

## 🎯 Problem Statement

Traditional notice board systems often create communication challenges:

- Students may miss important announcements displayed on physical notice boards.
- Students need to visit campus to check updates.
- Information is scattered across multiple communication channels.
- Updating and managing printed notices requires manual effort.
- Important announcements may not receive sufficient visibility.
- Finding previously published notices can be difficult.

## 💡 Our Solution

The College Digital Notice Board addresses these challenges through a centralized web-based system.

It provides separate interfaces for students and administrators.

**For administrators:**
- Manage college announcements through an administrative dashboard.
- Create, publish, edit, and organize notices.
- Assign categories and priority levels.
- Manage notice information and attachments.

**For students:**
- Register and log in securely.
- Access published college announcements.
- Browse notices by category.
- Identify important announcements through priority labels.
- Save notices for future reference.
- Manage personal profile information.

## ✨ Key Features

### 👨‍🎓 Student Portal

- Student registration and login.
- Supabase authentication integration.
- Email confirmation support, depending on authentication configuration.
- Forgot-password functionality.
- Personalized student dashboard.
- View published notices.
- Browse notices by categories.
- Save important notices.
- View and update profile information.
- Password recovery and account session management.

### 🛡️ Administrator Portal

- Dedicated administrator interface.
- Notice management dashboard.
- Create and manage announcements.
- Organize notices by category.
- Assign notice priorities:
  - Normal
  - Important
  - Urgent
- Manage notice publication information.
- Administrative activity tracking and dashboard analytics.

### 📢 Notice Management

Notices can be organized into the following categories:

1. Examination Notices
2. Academic Announcements
3. Events and Activities
4. Holiday Announcements
5. Placement and Internship
6. Scholarships
7. General Announcements
8. Sports Activities

### 🔐 Security and Data Management

- Supabase-based authentication.
- Row Level Security (RLS) policies.
- Separate student and administrator access policies.
- Centralized PostgreSQL database.
- Private notice-attachment storage bucket.
- Database triggers for automatic student profile creation.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive layouts |
| Vanilla JavaScript | Frontend functionality |
| Supabase Auth | User authentication |
| Supabase PostgreSQL | Database management |
| Supabase Storage | Notice attachment storage |
| Supabase JavaScript Client | Frontend-backend communication |
| npm | Dependency management and build scripts |
| esbuild | Local Supabase client bundling |
| Git and GitHub | Version control and source code management |
| Vercel | Website hosting and deployment |

## 🏗️ System Architecture

The application follows a simple client-server architecture.

```text
                 USERS
                   |
          -------------------
          |                 |
       STUDENT          ADMINISTRATOR
          |                 |
          v                 v
     STUDENT PORTAL    ADMIN DASHBOARD
          |                 |
          ---------+--------
                   |
                   v
          HTML / CSS / JavaScript
                   |
                   v
             SUPABASE CLIENT
                   |
          ---------------------
          |         |         |
          v         v         v
       AUTH      DATABASE   STORAGE
          |         |         |
          v         v         v
       Student   PostgreSQL  Attachments
       Accounts  Tables
```

Supabase provides the backend services required for authentication, persistent data storage, and file management.

## 🗄️ Database Structure

The project uses Supabase PostgreSQL for centralized data storage.

The main database tables are:

| Table | Description |
|---|---|
| `profiles` | Stores student profile information |
| `admin_users` | Stores administrator account records |
| `categories` | Stores notice categories |
| `notices` | Stores college announcements |
| `saved_notices` | Stores notices saved by students |
| `admin_activity_logs` | Records administrator activities |

### Database Relationships

- Each student profile is associated with a Supabase Auth user.
- Each notice belongs to a category.
- Each notice is associated with its administrator.
- Students can save notices using the `saved_notices` table.
- Administrator activities are recorded in `admin_activity_logs`.

### Storage

A private Supabase Storage bucket named `notice-attachments` is used for notice-related files.

## 🔒 Security Implementation

Security is an important part of the application.

The database uses **Row Level Security (RLS)** to control access to records.

The implemented security approach includes:

- Students can access and manage their own profile information.
- Students can manage their own saved notices.
- Published notices are made available for student access according to database policies.
- Administrative operations are restricted through administrator access policies.
- Notice attachments are stored in a private storage bucket.
- Database triggers automatically create student profile records when a new authenticated student account is created.

**Note:** Security policies must be tested with real student and administrator accounts before production use. Frontend visibility alone is not a security boundary.

## 🚀 Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Make sure you have installed:

- [Git](https://git-scm.com/)
- [Node.js and npm](https://nodejs.org/)
- [Visual Studio Code](https://code.visualstudio.com/)
- A [Supabase](https://supabase.com/) account

### 1. Clone the Repository

```bash
git clone https://github.com/sudeekshaballanda-hub/digital-notice-borad.git
```

### 2. Navigate to the Project Directory

```bash
cd digital-notice-borad/college-digital-notice-board
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Supabase

Create a Supabase project.

Obtain the following from your Supabase project settings:

- Project URL
- Publishable key

Configure these values in:

```text
js/supabase-config.js
```

Use the following format, matching the configuration expected by the project:

```javascript
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_PUBLISHABLE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";
```

**Important:** Never place a Supabase service-role key or other secret credentials in frontend JavaScript or commit them to GitHub. The publishable key is intended for client-side use and must be protected by appropriate database and storage policies.

### 5. Build the Supabase Client Bundle

The project uses a locally bundled Supabase JavaScript client instead of depending on a third-party CDN.

Run:

```bash
npm run build:supabase
```

### 6. Run the Website Locally

Open the project folder in Visual Studio Code.

You can use the Live Server extension to launch the website.

Alternatively, run a local static server if one is available.

Open the local URL provided by your server in your browser.

## 🌐 Deployment

The project can be deployed using Vercel.

### Deployment Steps

1. Push the project source code to GitHub.
2. Sign in to [Vercel](https://vercel.com/).
3. Import the GitHub repository.
4. Set the Root Directory to:

   ```text
   college-digital-notice-board
   ```

5. Configure the project build settings according to the repository's npm scripts.
6. Deploy the application.
7. Configure the Supabase Authentication Site URL and allowed redirect URLs using the deployed Vercel domain.

After deployment, the application can be accessed through its Vercel URL.

## 📂 Project Structure

```text
digital-notice-borad/
│
├── college-digital-notice-board/
│   │
│   ├── index.html
│   ├── about.html
│   ├── notices.html
│   ├── categories.html
│   ├── notice-details.html
│   │
│   ├── student-login.html
│   ├── student-register.html
│   ├── student-dashboard.html
│   ├── student-profile.html
│   ├── student-forgot-password.html
│   │
│   ├── admin-login.html
│   ├── admin-dashboard.html
│   │
│   ├── css/
│   │
│   ├── js/
│   │   ├── supabase-config.js
│   │   ├── supabase-client-entry.js
│   │   └── supabase-client.bundle.js
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── README.md
│
└── README.md
```

*The structure above highlights the main application files; additional stylesheets, scripts, assets, and legacy pages may also be present.*

## 🔄 Application Workflow

1. The administrator accesses the administrative interface.
2. Notices are created and organized by category and priority.
3. Published notices become available to students according to access policies.
4. Students register and authenticate through Supabase.
5. Student profile information is stored in the PostgreSQL database.
6. Students access announcements through their dashboard.
7. Students can save notices and manage their profile information.

## 🔮 Future Enhancements

The project can be extended with additional capabilities:

- Real-time notice updates.
- Email notifications for important announcements.
- Mobile push notifications.
- WhatsApp or SMS notification integration.
- Search and advanced filtering.
- Department-wise and semester-wise announcements.
- Notice expiry automation.
- Progressive Web App (PWA) support.
- Mobile application integration.
- QR-code-based access to notices.

## 🎯 Project Objectives

The primary objectives of this project are:

- To digitize the traditional college notice board system.
- To provide a centralized communication platform.
- To improve accessibility to college announcements.
- To reduce dependence on physical notice boards.
- To simplify administrative notice management.
- To provide persistent and structured data storage.
- To improve the overall student information-access experience.

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a new branch.

   ```bash
   git checkout -b feature/your-feature-name
   ```

3. Commit your changes.

   ```bash
   git commit -m "Add: your feature description"
   ```

4. Push the branch.

   ```bash
   git push origin feature/your-feature-name
   ```

5. Open a Pull Request.

## 📄 License

This project is developed for educational and academic purposes.

A formal open-source license can be added to the repository if the project is intended for public reuse.

---

<p align="center">
  <strong>College Digital Notice Board</strong><br/>
  Making Campus Communication Smarter, Simpler, and More Accessible.
</p>
