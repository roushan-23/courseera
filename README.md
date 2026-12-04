# Courseera — Online Programming Learning Platform

A complete, full-stack, local-first online programming education platform built with **React 19 + Tailwind CSS v4**, **Node.js + Express.js**, and **SQLite (`node:sqlite`)**.

## Features Included
- **11 Complete Courses (INR ₹)**: Python, Java, C, C++, JavaScript, HTML & CSS, React.js, Node.js, Backend Development, Full Stack Development, and SQL & Database Management.
- **Role-Based Portals**: Student, Instructor, and Admin dashboards with JWT authentication, `bcryptjs` password hashing, and protected API routes.
- **Live Classes & Recordings**: Weekly schedules, embedded Jitsi Meet live classrooms, live Q&A chat, and recorded video playback.
- **Weekly Tests & Assignments**: Auto-evaluated MCQs, programming questions, performance reports, and instructor grading.
- **Razorpay INR Payments**: UPI, Debit Card, Credit Card, and Net Banking with real HMAC-SHA256 signature verification (and a local development sandbox when Razorpay keys are not yet set).
- **Verified PDF Certificates**: Downloadable landscape A4 PDFs (`pdfkit`) issued strictly after verifying completion criteria, plus a public Certificate Verification page.
- **Light & Dark Mode**: System-aware theme with persistent manual toggle and FOUC prevention.

## Prerequisites
- **Node.js v22.5+** (verified on Node.js v24.19.0 with built-in `node:sqlite`)

## Local Installation & Running
1. Install all dependencies (root, server, client):
   ```sh
   npm run install:all
   ```
2. Configure `server/.env` (already pre-configured for local development; add your `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from Razorpay Dashboard when ready for live/test keys).
3. Start both the Express API (`http://localhost:5000`) and Vite React frontend (`http://localhost:5173`):
   ```sh
   npm run dev
   ```

## Demo Accounts
- **Student**: `student@codecraft.in` / `Student@123`
- **Instructor**: `ananya@codecraft.in` / `Instructor@123`
- **Admin**: `admin@codecraft.in` / `Admin@123`
- **Sample Verified Certificate ID**: `CC-2026-PY-1001`
