# InternGuard

**Verify Before You Apply.** A working hackathon MVP based on the InternGuard presentation: paste an internship offer, inspect transparent risk signals, and decide what to verify next.

## What works

- Paste an email/offer or enter structured company, role, stipend, sender, website, and application details.
- Analyze fees, pressure tactics, guaranteed selection, sensitive-information requests, unusually high monthly stipends, email/domain inconsistencies, and suspicious URL structures.
- Read a 0–100 indicator score, Low/Medium/High label, evidence, explanations, missing information, and actionable recommendations.
- Save analyses to a database, reopen them, download JSON reports, and delete them.
- Submit a private suspicious-offer report with a pending-review status. Unreviewed allegations are never published.
- Search a clearly labeled fictional opportunity directory and read a practical safety guide.

## Run locally

Install **Node.js 24 or newer**, then:

```sh
npm start
```

Open the URL printed in the terminal. No API keys or npm dependencies are required. The local server uses SQLite in `.data/`, which is excluded from Git. Local mode uses a single demo identity and binds to loopback by default; it is intended for development and a laptop hackathon demonstration.

```sh
npm test
npm run build
```

The build produces a Cloudflare-compatible Worker in `dist/server/index.js` with the frontend embedded, plus the hosting configuration and database migration. The same application code runs locally and in the hosted deployment.

## Design and architecture

The presentation proposed HTML/CSS/JavaScript, Flask, and SQLite/MySQL. This implementation keeps a lightweight HTML/CSS/JavaScript frontend and transparent rule-based scoring, with a JavaScript backend so it can run on Sites hosting. Local development uses Node's built-in SQLite; hosting uses Cloudflare D1. There is no machine-learning classifier or paid AI dependency.

- `public/`: responsive dashboard, forms, risk reports, history, directory, and safety guidance.
- `src/analysis.js`: deterministic scoring and evidence extraction.
- `src/api.js`: input validation, authenticated data access, report endpoints.
- `src/storage.js`: database operations using bound parameters.
- `scripts/`: local server and deterministic deployment build.
- `drizzle/`: versioned SQL schema.
- `tests/`: rule regressions and API/data-isolation checks.

On Sites, authentication is provided by the hosting platform. The backend keys saved records to the trusted Site user ID. Every stored-report operation checks ownership; client-supplied user IDs are not accepted. Missing hosted identity is rejected. The site's audience remains private unless its owner changes access.

## What the checks mean

The score is a weighted total of detected indicators, capped at 100. It is **not a probability of fraud**. Low is below 30, Medium is 30–59, and High is 60 or above. Missing company details remain unknown. Domain alignment means only that supplied domains align, not that the sender or offer is authentic.

The app does not contact submitted URLs, inspect redirected pages, query government/company registries, verify website ownership, or confirm that an internship exists. It never marks an offer as definitively real or fake. Public company verification APIs, a reviewer/admin workflow, genuinely reviewed directory entries, Gmail authorization, multilingual support, and machine learning are future work.

Community reports are saved privately as **pending**. There is no automated moderation or claim that a human review has occurred. Directory entries are fictional demonstrations and are not real internship recommendations.

## Data

Saved analyses contain the result and short evidence excerpts; the complete submitted offer is not stored separately. Evidence can still include personal information supplied by a user, so redact unnecessary personal details before analysis. Community report descriptions are stored as submitted. Reports are never exposed as public accusations.

Local database files, environment files, credentials, and build output are excluded from source control. Do not commit secrets or the original presentation with private team information.

## GitHub handoff

The source is ready for a repository. To push from your own computer after extracting the source:

```sh
git init -b main
git add .
git commit -m "Build InternGuard hackathon MVP"
gh auth login
gh repo create internguard --private --source=. --remote=origin --push
```

Choose your own repository name/visibility. This project requires a backend for saved reports; GitHub Pages alone cannot run it. Use the deployed Sites version or host the Node server with persistent storage and production authentication. Do not expose local demo mode as a public multi-user service.

## Hackathon demo

1. Load the suspicious example and run the analysis.
2. Explain the score using its fee, urgency, domain, and link evidence.
3. Compare the clear example, including the unknown verification checks.
4. Download a report, reopen it from My reports, and submit a private report for review.
5. Show the demo directory and safety guide, and explain the planned live-verification integration.
