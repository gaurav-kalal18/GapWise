# GapWise

**A resume-based skill gap analyzer for software roles.**

GapWise helps you understand how your resume matches a software role or a job description. It extracts skills and experience from a PDF, compares them with role requirements, and shows where your resume provides evidence, where that evidence is partial, and what may be missing.

**Live demo:** [gapwise-2vy0.onrender.com](https://gapwise-2vy0.onrender.com)

> The live version is currently hosted on Render's free web-service plan. It is intended for trying out the project, not for storing important personal data. Please read the [deployment limitations](#live-demo-and-current-limitations) before using it.

## What you can do

- Upload a text-based PDF resume (up to 5 MB).
- Analyze your resume against one of the supported software roles or a custom job description.
- See required and preferred skills separately.
- Review each requirement as **Demonstrated**, **Partial**, or **Not demonstrated**, with the available resume evidence.
- Explore evidence coverage, skill gaps, and suggested next steps.
- Create an account, sign in, and work with saved candidate reports.

GapWise evaluates what your resume shows. It does not verify your actual abilities or predict whether you will get a job. Its coverage percentage is an evidence-coverage measure, not a hiring probability.

## How it works

1. **Upload:** The backend extracts text from the PDF.
2. **Understand:** The analysis pipeline identifies and normalizes skills, experience, and project evidence.
3. **Compare:** Resume evidence is matched against the selected role or job description.
4. **Review:** The result explains which requirements are demonstrated, partially supported, or not demonstrated.
5. **Improve:** Use the identified gaps and next steps to decide what to strengthen in your resume and preparation.

The core analysis is deterministic and does not need an external AI API.

## Live demo and current limitations

The public demo is running on **Render's free web-service plan**. This keeps the project accessible without a monthly hosting cost, but it comes with a few trade-offs:

- **Cold starts:** Render spins down an inactive free service. The first request after inactivity can take around 50 seconds or more while the service starts again.
- **Temporary database storage:** The app currently uses SQLite. The free Render service does not provide a persistent disk, so database files on the service's local filesystem are not durable. Accounts and saved reports may be lost when the service restarts, is redeployed, or its instance is replaced. Do not rely on the live demo to retain your data.
- **AI roadmap is disabled on the hosted demo:** The Gemini roadmap endpoint is present in the codebase, but it is switched off in the current Render deployment. The main resume analysis and skill-gap workflow work without it.
- **Demo, not a production data service:** Avoid uploading sensitive resumes or information you would not want to use in a public project demonstration.

These are hosting and deployment choices, not requirements of the core analysis pipeline. A later deployment can use persistent storage (or a managed database) and enable the AI roadmap after its model configuration, API key handling, and data-use implications have been checked.

## Run locally

### Requirements

- Node.js 22
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/gaurav-kalal18/GapWise.git
cd GapWise
```

### 2. Install dependencies

From the repository root:

```bash
npm ci --prefix backend
npm ci --prefix frontend
```

### 3. Start the backend

In one terminal, from the repository root:

```bash
node backend/server.js
```

The backend runs at [http://localhost:5000](http://localhost:5000). Check [http://localhost:5000/api/health](http://localhost:5000/api/health) to confirm it is running. The server runs the database migrations during startup.

### 4. Start the frontend

Open a second terminal at the repository root:

```bash
npm run dev --prefix frontend
```

Open [http://localhost:5173](http://localhost:5173). During local development, Vite proxies API requests to the backend on port 5000.

## Tests and build

Run the backend test suite from the backend folder:

```bash
cd backend
node --test
```

Build the frontend from the repository root:

```bash
npm run build --prefix frontend
```

## Tech stack

- **Frontend:** React, Vite, Axios, Framer Motion
- **Backend:** Node.js, Express
- **Database:** SQLite with versioned migrations
- **Resume processing:** PDF text extraction
- **Analysis:** Skill normalization, requirement parsing, and contextual evidence matching
- **Optional AI integration:** Google Gemini API (disabled on the hosted demo)

## Repository layout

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
├── PROJECT_PROGRESS.md # Milestones, current status, and next steps
└── README.md
```

## A note on the assessment

A resume is only a partial picture of a candidate. GapWise reports evidence found in the submitted document; a missing skill may simply be missing from the resume, not from the person's actual experience. Review the evidence and use your own judgment rather than treating the score as a final assessment.

## Project status

GapWise is deployed as a public demo. The core resume analysis flow, account flow, and saved-report workflow have been tested on the hosted application. The current free hosting setup has the limitations described above.

For more detail on the implementation and development history, see [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) and [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md).
