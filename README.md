# CareerPilot AI

AI-powered resume analyzer built for the ApnoAI AI Career Copilot assignment.

## Architecture

- **Frontend**: `index.html`, `style.css`, `app.js` — vanilla HTML/CSS/JS. No API key, no direct Gemini calls.
- **Backend**: `api/analyze.js` — Vercel serverless function. Reads `GEMINI_API_KEY` from server-side environment variables only, proxies to Google Gemini (`gemini-3.5-flash-lite`), validates and returns structured JSON.
- **AI Provider**: Google Gemini API (free tier).
- **Deployment**: Vercel free tier.
- **Source control**: Public GitHub repo; all secrets in `.gitignore`.

## Request flow

1. User pastes resume + job description and clicks Analyze.
2. `app.js` POSTs `{ resume, jobDesc }` to `/api/analyze`.
3. Vercel function reads `GEMINI_API_KEY` from env, calls Gemini `generateContent`.
4. Function validates input, parses/validates the JSON response, returns clean JSON.
5. Frontend renders results safely (no `innerHTML` for AI content).

## Files

- `index.html` — UI shell (starter design preserved).
- `style.css` — extracted CSS.
- `app.js` — frontend logic; calls `/api/analyze`, safe DOM rendering.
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
- PDF upload and local analysis history are planned for later stages (not implemented yet).

