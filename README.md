# 🚀 GapWise

### Understand your resume. Identify your gaps. Plan your next move.

GapWise is a resume-based skill gap analyzer built to help software candidates see how their experience lines up with a target role. Upload a resume, choose a role or paste a job description, and get a breakdown of the skills your resume demonstrates, partially supports, or doesn't mention yet.

<p align="center">
  <a href="https://gapwise-2vy0.onrender.com"><strong>🌐 Try the live demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/gaurav-kalal18/GapWise"><strong>💻 Explore the code</strong></a>
</p>

> **A quick heads-up:** The live app is an early public demo hosted on Render's free plan. The main analysis flow is available; AI roadmap generation is currently disabled, and account/report data may not persist. See [Current demo notes](#-current-demo-notes) before trying it.

---

## 💡 Why GapWise?

When preparing for a role, it's easy to look at a job description and wonder: *Which of these skills do I actually demonstrate? What am I missing? And what should I work on next?*

GapWise makes that comparison easier to understand. Instead of returning only a match percentage, it shows the resume evidence behind each requirement so you can inspect the result and decide what to improve.

## ✨ What you can do

| Feature | What it does |
| --- | --- |
| 📄 Resume parsing | Extracts information from text-based PDF resumes (up to 5 MB). |
| 🎯 Role matching | Compares a resume with supported software roles or a custom job description. |
| 🧩 Skill breakdown | Separates required and preferred requirements. |
| 🔎 Evidence review | Classifies requirements as **Demonstrated**, **Partial**, or **Not demonstrated**. |
| 📊 Gap analysis | Shows evidence coverage and highlights areas that may need attention. |
| 👤 Candidate workspace | Supports accounts and saved candidate reports. |

## 🔍 How it works

```text
        PDF Resume
            |
            v
      Text Extraction
            |
            v
   Skill & Evidence Analysis
            |
            v
   Role / Job Description
            |
            v
   Requirement Comparison
            |
            v
   Evidence + Skill Gaps
            |
            v
      Suggested Next Steps
```

1. **Upload a resume** — GapWise extracts text from the PDF.
2. **Choose a target** — Select a supported software role or provide your own job description.
3. **Analyze the evidence** — Skills and experience from the resume are normalized and compared with role requirements.
4. **Review the breakdown** — See which requirements are demonstrated, partially supported, or not demonstrated.
5. **Decide what to improve** — Use the gaps as a starting point for your learning and preparation.

The core skill-gap analysis is deterministic and works without an external AI service.

## 🧰 Built with

| Part | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Axios, Framer Motion |
| Backend | Node.js, Express |
| Database | SQLite, versioned migrations |
| Resume processing | PDF text extraction |
| Analysis | Skill normalization, requirement parsing, contextual evidence matching |
| Optional roadmap integration | Google Gemini API (not enabled in the live demo) |

## 🖥️ Run it locally

Want to explore the code or run your own instance? Here's the setup.

### Prerequisites

- Node.js 22
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/gaurav-kalal18/GapWise.git
cd GapWise
```

### 2. Install dependencies

Run this from the project root:

```bash
npm ci --prefix backend
npm ci --prefix frontend
```

### 3. Start the backend

Open a terminal at the project root:

```bash
node backend/server.js
```

The API starts at [http://localhost:5000](http://localhost:5000). You can check [http://localhost:5000/api/health](http://localhost:5000/api/health) to confirm it is running. Database migrations run when the server starts.

### 4. Start the frontend

Open a second terminal at the project root:

```bash
npm run dev --prefix frontend
```

Visit [http://localhost:5173](http://localhost:5173). During development, Vite proxies API requests to the backend on port 5000.

## 🧪 Tests and build

Run the backend tests:

```bash
cd backend
node --test
```

Build the frontend (from the repository root):

```bash
npm run build --prefix frontend
```

## ☁️ Current demo notes

The live demo is hosted on **Render's free web-service plan**. It makes the project easy to try without a paid hosting setup, with a few limitations worth knowing:

- **It may take a little while to wake up.** Free services spin down after a period of inactivity, so the first visit after a quiet period can take around 50 seconds or more.
- **Saved data is temporary.** GapWise currently uses SQLite, and the free service does not have a persistent disk. Accounts and saved reports can be lost after a restart, redeployment, or instance replacement.
- **AI roadmap generation is switched off in the live demo.** The Gemini integration is part of the codebase, but the hosted version currently focuses on the core resume analysis and skill-gap workflow.
- **Please use sample data.** This is a public project demo, not a service for storing sensitive resumes or personal information.

These limitations are specific to the current hosting setup. Persistent storage and the optional roadmap integration can be revisited as the deployment evolves.

## 📁 Project structure

```text
GapWise/
├── backend/
│   ├── data/           # Role and skill data
│   ├── src/            # Routes, middleware, database, and services
│   ├── tests/          # Automated tests
│   └── server.js       # Backend entry point
├── frontend/
│   └── src/            # React pages, components, and API client
├── PROJECT_CONTEXT.md  # Technical architecture and project background
├── PROJECT_PROGRESS.md # Milestones and current status
└── README.md
```

## 📌 A note about the results

GapWise evaluates the evidence present in a resume; it does not verify someone's actual abilities or predict hiring outcomes. A skill marked as missing may simply not have been mentioned in the document. Treat the analysis as a guide for reviewing your resume and planning what to work on—not as a final judgment.

---

Built as a hands-on project to explore resume parsing, explainable skill matching, backend engineering, and deployment.

**Have feedback or suggestions?** Feel free to open an issue or start a discussion.
