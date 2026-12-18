# EduPrep — FBISE OMR Objective Portal

A full-stack MERN (MongoDB, Express, React, Node.js) web application for practicing timed **FBISE Section-A OMR bubble-sheet** objective papers across **Classes 9–12**, featuring instant grading, detailed explanations, attempt history, reflection notes, and an admin question manager.



## Live Deployment

- **Frontend (React / Vite on Vercel):** `https://fbise-board-exam-preperation-websit-ecru.vercel.app/`
- **Backend API (Express on Vercel):** `https://fbise-board-exam-preperation-websit.vercel.app`
- **API Health Check:** `https://fbise-board-exam-preperation-websit.vercel.app/api/health`
- **Database:** MongoDB Atlas (M0 Free Cluster)

## Login Account
-** Roll Number: '100001'
-** Password: 'Demo@1234'

> **Deployment note:** The frontend and backend are deployed as two separate Vercel projects from this repository (using `client/` and `server/` as their respective Root Directories), with `CLIENT_ORIGIN` and `VITE_API_URL` configured as environment variables for CORS and API communication.

---

## Features

- **Timed OMR Bubble Sheet:** Interactive A/B/C/D bubble table with live progress bar, countdown timer, auto-submit on timeout, and optional strict lock mode.
- **Instant Grading & Answer Key:** Automatic score and percentage calculation with question-by-question review, chosen vs. correct answer, and explanations.
- **Bilingual Support:** Automatic RTL rendering for Urdu questions and options.
- **Class & Subject Coverage:** Classes 9, 10, 11, and 12 (SSC-I/II & HSSC-I/II) covering Physics, Chemistry, Mathematics, Biology, Computer Science, English, Urdu, Islamiyat, and Pakistan Studies.
- **Attempts Dashboard:** View past attempts, summary statistics (total attempts & average accuracy), search/filter by class or subject, add/edit reflection notes, and delete records.
- **Role-Based Auth (JWT):** Secure login/registration with `student` and `admin` roles using stateless JWT authentication.
- **Admin Question Manager:** Create, update, and delete MCQs directly from the portal.

---

## Tech Stack

- **Frontend:** React (Vite), CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose)
- **Authentication:** JWT (`jsonwebtoken`), `bcryptjs`

---

## Project Structure

```text
.
├── .gitignore
├── README.md
├── client/                  # React (Vite) frontend
│   ├── .env.example
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── AdminQuestionManager.jsx
│   │   │   ├── AttemptsDashboard.jsx
│   │   │   ├── AuthForm.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── OmrSheet.jsx
│   │   │   └── ResultReview.jsx
│   │   └── App.jsx
│   └── package.json
└── server/                  # Express + MongoDB backend
    ├── .env.example
    ├── config/db.js
    ├── middleware/auth.js
    ├── models/
    │   ├── Attempt.js
    │   ├── Question.js
    │   └── User.js
    ├── routes/
    │   └── attemptRoutes.js
    ├── seed/
    │   ├── extraSubjects.js
    │   ├── quiz-data.json
    │   └── seed.js
    └── package.json

  
