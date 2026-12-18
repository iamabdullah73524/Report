# REPORT — PhD Research Progress & RAC Evaluation Portal

A full-stack role-based web application built to streamline PhD scholar enrollment, semester progress report submission, Supervisor & RAC (Research Advisory Committee) evaluation, and official RAC PDF report generation.

## Key Features

- **Role-Based Access Control (JWT Authentication):**
  - **Admin / RAC:** User & role management, scholar enrollment, Supervisor/RAC committee mapping, report oversight, PDF export, and evaluation reset.
  - **Supervisor:** View assigned scholars, review semester progress reports, record grades/remarks, and request resubmissions.
  - **RAC Member:** Evaluate committee-assigned scholar reports and record committee recommendations.
  - **Scholar:** View assigned Supervisor/RAC committee, save/submit semester progress reports with document attachments, track feedback, and download official RAC PDF reports.
- **Semester Progress Reports & PDF Export:**
  - Multi-file attachment uploads for research documents and publications.
  - Official RAC PDF report generation with scholar details, summaries, evaluations, and signature blocks.
- **Search, Filters & UX Safeguards:**
  - Search and filter submitted reports by scholar name, enrollment number, research title, status, and semester.
  - Dynamic results counter (`Showing X of Y reports`) and confirmation prompts for sensitive actions (Admin evaluation reset and user deactivation).
- **Modular Frontend Architecture:**
  - Refactored dashboard into clean, reusable components under `frontend/src/components/dashboard/`.

## Tech Stack

- **Frontend:** React.js, Vite, React Router, CSS3
- **Backend:** Node.js, Express.js, JWT Auth, Multer (file uploads), PDFKit (PDF export)
- **Database:** MongoDB (Mongoose)

## Local Setup

### 1. Clone the Repository
```bash
git clone [https://github.com/iamabdullah73524/Report.git](https://github.com/iamabdullah73524/Report.git)
cd Report