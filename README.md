# CareerPilot AI

AI-powered resume analyzer built for the ApnoAI AI Career Copilot assignment.

## Architecture

- **Frontend**: `index.html`, `style.css`, `app.js` — vanilla HTML/CSS/JS. No API key, no direct Gemini calls.
- **Backend**: `api/analyze.js` — Vercel serverless function. Reads `GEMINI_API_KEY` from server-side environment variables only, proxies to Google Gemini (`gemini-3.5-flash-lite`), validates and returns structured JSON.
- **AI Provider**: Google Gemini API (free tier).
- **Deployment**: Vercel free tier.
- **Source control**: Public GitHub repo; all secrets in `.gitignore`.

## Features

- Resume and job-description analysis with ATS score, strengths, missing keywords, and actionable improvements.
- **PDF resume upload** — extract text locally in the browser with PDF.js and populate the resume textarea for editing before analysis.

## Request flow

1. User pastes their resume or uploads a PDF (text extracted locally) plus a job description, then clicks Analyze.
2. `app.js` POSTs `{ resume, jobDesc }` to `/api/analyze`.
3. Vercel function reads `GEMINI_API_KEY` from env, calls Gemini `generateContent`.
4. Function validates input, parses/validates the JSON response, returns clean JSON.
5. Frontend renders results safely (no `innerHTML` for AI content).

## PDF upload details

- Uses PDF.js 3.11.174 (self-hosted under `vendor/pdfjs/3.11.174`, pinned version; no runtime CDN dependency).
- PDF parsing happens entirely client-side; the file is never uploaded to the server.
- Supports: valid PDFs, text-based PDFs. Handles gracefully: empty file, non-PDF file, files > 5 MB, corrupt/unreadable PDFs, and password-protected PDFs (with a clear message).
- Scanned/image-only PDFs yield no text layer — the UI warns and suggests pasting manually.
- Extracted text lands in the `#resume` textarea and can be edited before Analyze.

## Files

- `index.html` — UI shell (starter design preserved).
- `style.css` — extracted CSS.
- `app.js` — frontend logic; PDF upload (PDF.js, local extraction) and `/api/analyze` calls, safe DOM rendering.
- `api/analyze.js` — secure Vercel serverless proxy.
- `.gitignore` — excludes `node_modules`, `.env*`, logs, builds.
- `.env.example` — template for `GEMINI_API_KEY` (never commit real values).
- `starter/index.html.html` — original starter (preserved, read-only).

## Local setup

1. Copy `.env.example` to `.env.local` and add your Gemini API key:
   ```
   GEMINI_API_KEY=your_actual_key
   ```
2. Install the Vercel CLI (optional, for local dev):
   ```
   npm i -g vercel
   vercel dev
   ```
3. Open `index.html` (served alongside `/api/analyze` by `vercel dev`) or deploy to Vercel.

## Vercel deployment

1. Push this repo to GitHub (secrets excluded via `.gitignore`).
2. Import the project in Vercel.
3. Add `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.
4. Deploy. The function is available at `https://<your-project>.vercel.app/api/analyze`.

## Security

- API key is server-side only; never in frontend code.
- No direct Gemini requests from the browser.
- AI-generated content is rendered via `textContent` / DOM creation (no `innerHTML`).
- Request size capped (~1 MB) and input lengths limited.
- Errors are sanitized; the key is never logged or returned.

## Notes

- `gemini-2.0-flash` (used in the starter) is shut down as of June 1, 2026. The backend uses `gemini-3.5-flash-lite`, a current free-tier replacement.
- PDF upload is implemented (PDF.js, client-side extraction). Local analysis history is still planned for a later stage (not implemented yet).

