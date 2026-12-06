# Courseera — Online Programming Learning Platform

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-REST_API-000000?style=for-the-badge&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-INR_Checkout-0C2451?style=for-the-badge&logo=razorpay&logoColor=white)

A full-stack, local-first online programming education platform built with **React 19 + Tailwind CSS v4**, **Node.js + Express.js**, and **SQLite (`node:sqlite`)**, featuring INR (`₹`) Razorpay payments, PDF payment receipts & certificates, an in-browser code playground, timestamped video notes, career roadmaps, and role-based portals.

---

## Key Features

### Learning & Course Experience
- **62 Structured Courses across 7 Categories** (INR `₹2,500`–`₹5,000`):
  - Programming Languages, Frontend Development, Backend Development, Database Management, Full Stack Development, Data Science & AI, and Development Tools.
  - Each course includes **6 syllabus modules**, **6–7 structured video lessons**, **5 learning objectives**, **3 prerequisites**, and **4 downloadable study materials** (`Complete Study Notes.pdf`, `Quick Revision Cheat Sheet.pdf`, `starter-examples.txt`, `Practice Exercises & Interview Q&A.pdf`).
- **In-Browser Code Playground**: Interactive **JavaScript** (sandboxed Web Worker with console capture & timeout protection) and **HTML/CSS** (live sandboxed `iframe` preview) right inside the Course Player.
- **Timestamped Lesson Notes**: Save notes at the exact video playback second, click any timestamp badge to jump straight to that moment, or export notes as `.txt`.
- **Career Roadmaps (`/roadmaps`)**: 5 guided multi-course learning paths (MERN, Python & AI, Java Backend, Frontend UI, DevOps & Cloud) with live track progress.
- **Course Wishlist (Save for Later)**: Heart toggle on course cards and detail pages, plus a dedicated **Saved Wishlist** section in **My Courses**.

### Student Portal, Gamification & Live Learning
- **Resume Where You Left Off + Weekly Study Goal Tracker**: Jump back into your active course and monitor weekly study minutes on `/student/dashboard`.
- **Live Classes & Recordings**: Weekly live schedules, embedded Jitsi Meet classrooms, live Q&A chat, and recorded video playback.
- **Weekly Tests, Quizzes & Assignments**: Auto-evaluated MCQs, coding challenges, and instructor-graded assignments.
- **XP, Streaks & Leaderboard**: Earn XP and badges for completing lessons, tests, and daily coding challenges.
- **Community Forum & Project Showcase**: Discuss doubts and share student projects with peer comments.

### Payments, Receipts & Certificates
- **Razorpay INR Checkout + Local Sandbox**: Supports UPI, Cards, and Net Banking with HMAC-SHA256 signature verification (and a built-in local Razorpay Sandbox for offline/dev testing).
- **Promo / Coupon Codes**: Server-validated discount codes at checkout (`WELCOME20`, `STUDENT10`, `FESTIVE500`, `COURSEERA30`) with automatic GST & INR recalculation.
- **Official PDF Payment Receipts**: Instant downloadable A4 PDF receipts (`pdfkit`) with payment ID, order ID, IST timestamp, and GST breakdown.
- **Verified PDF Certificates**: Downloadable landscape A4 certificates issued upon meeting completion criteria, with a public Certificate Verification page.

### Role-Based Portals & UI
- **3 Role Dashboards**: Student, Instructor, and Admin portals protected by JWT authentication and `bcryptjs` password hashing.
- **Light & Dark Mode**: System-aware theme with persistent toggle and FOUC prevention.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js (v22.5+ / `node:sqlite`), Express.js, JWT, `bcryptjs`, `pdfkit` |
| **Payments** | Razorpay SDK + HMAC-SHA256 Verification + Local Sandbox |
| **Database** | SQLite (`study.db`) with automatic schema initialization & seed script |

---

## Project Structure

```text
study/
├── client/                     # React 19 + Vite + Tailwind CSS v4 frontend
│   └── src/
│       ├── components/         # Navbar, CourseCard, CodePlayground, CheckoutModal, etc.
│       ├── context/            # AuthContext & ThemeContext
│       ├── lib/                # API client & INR formatting helpers
│       └── pages/              # Catalog, CoursePlayer, Roadmaps, Dashboards, Checkout, etc.
├── server/                     # Node.js + Express + SQLite backend
│   └── src/
│       ├── db/                 # database.js (schema), catalogData.js (62 courses), seed.js
│       ├── middleware/         # JWT auth & rate limiting
│       ├── routes/             # auth, courses, payments, liveClasses, materials, tests, etc.
│       └── utils/              # receiptPdf.js, certificatePdf.js, gamification.js, completion.js
└── package.json                # Root scripts (concurrently API + WEB)
```

---

## Getting Started

### Prerequisites
- **Node.js v22.5+** (uses built-in `node:sqlite`; verified on Node.js v24+)

### Installation & Setup
1. **Clone the repository**
   ```sh
   git clone https://github.com/roushan-23/courseera.git
   cd courseera
   ```
2. **Install all dependencies (root, server, and client)**
   ```sh
   npm run install:all
   ```
3. **Seed the SQLite database** *(optional — creates 62 courses, 12 instructors, demo accounts, live classes, materials, tests, and sample certificate)*
   ```sh
   npm --prefix server run seed
   ```
4. **Configure environment (`server/.env`)**
   - Pre-configured for local development. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from your Razorpay Dashboard if you want to switch from the local sandbox to live/test Razorpay keys.
5. **Run both backend and frontend**
   ```sh
   npm run dev
   ```
   - Frontend: `http://localhost:5174` (or `5173` depending on Vite port)
   - Backend API: `http://localhost:5000`

---

## Promo Codes (Checkout)

| Code | Discount | Details |
| :--- | :--- | :--- |
| `WELCOME20` | **20% OFF** | Up to ₹1,000 off (min. ₹500) |
| `STUDENT10` | **10% OFF** | Up to ₹600 off (min. ₹500) |
| `FESTIVE500` | **₹500 OFF** | Flat ₹500 off (min. ₹2,000) |
| `COURSEERA30` | **30% OFF** | Up to ₹1,500 off (min. ₹1,000) |

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@codecraft.in` | `Student@123` |
| **Instructor** | `ananya@codecraft.in` | `Instructor@123` |
| **Admin** | `admin@codecraft.in` | `Admin@123` |

- **Sample Verified Certificate ID**: `CC-2026-PY-1001`

---

## Author

Built by **[roushan-23](https://github.com/roushan-23)**
