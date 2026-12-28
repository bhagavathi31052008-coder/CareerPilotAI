// ════════════════════════════════════════════════════════════════
// CareerPilot AI — Vercel serverless function: /api/analyze
// Secure Gemini proxy. Reads GEMINI_API_KEY from server env only.
// Never returns or logs the API key.
// ════════════════════════════════════════════════════════════════

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MAX_INPUT_CHARS = 50000;

const SYSTEM_PROMPT = `You are an expert career coach and ATS (Applicant Tracking System) specialist with 10+ years of experience helping professionals land their dream jobs at top companies.

Your task: Analyze the provided resume against the job description and provide detailed, actionable feedback.

You MUST return your analysis as a valid JSON object with these exact fields:
{
  "ats_score": <number 0-100, where 100 is perfect match>,
  "summary": "<2-3 sentence overall assessment, specific and data-backed>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>", "<strength 4>"],
  "missing_keywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>", "<keyword 4>", "<keyword 5>"],
  "improvements": ["<specific actionable improvement 1>", "<specific actionable improvement 2>", "<specific actionable improvement 3>"]
}

Rules:
- Be SPECIFIC and DATA-BACKED. Use numbers where possible (e.g., "3 years experience" not "good experience")
- Focus on ACTIONABLE advice, not generic feedback
- missing_keywords must be actual keywords from the job description that are NOT in the resume
- strengths must highlight what the resume does WELL
- improvements must be specific changes the candidate can make
- Keep each item concise (1-2 sentences max)
- If information is missing, note it as a gap
- Do NOT include any text outside the JSON object`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    ats_score: { type: 'NUMBER' },
    summary: { type: 'STRING' },
    strengths: { type: 'ARRAY', items: { type: 'STRING' } },
    missing_keywords: { type: 'ARRAY', items: { type: 'STRING' } },
    improvements: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['ats_score', 'summary', 'strengths', 'missing_keywords', 'improvements']
};

function sanitizeError(message) {
  const lower = String(message || '').toLowerCase();
  if (lower.includes('api key') || lower.includes('api_key') || lower.includes('authentication') || lower.includes('401') || lower.includes('403')) {
    return 'AI service is not configured correctly. Please contact support.';
  }
  if (lower.includes('quota') || lower.includes('rate limit') || lower.includes('429')) {
    return 'AI service rate limit exceeded. Please try again later.';
  }
  if (lower.includes('not found') || lower.includes('404')) {
    return 'AI model unavailable. Please try again later.';
  }
  return 'Analysis failed. Please try again later.';
}

export default async function handler(req, res) {
  // 1. Method guard
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  // 2. API key present (server-side only; never logged)
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'AI service is not configured.' });
  }

  // 3. Request-size guard (Vercel also enforces its own limit)
  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > 1024 * 1024) {
    return res.status(413).json({ error: 'Request body too large. Keep inputs under ~1 MB.' });
  }

  // 4. Parse body
  let body;
  try {
    body = typeof req.body === 'object' ? req.body : JSON.parse(req.body);
  } catch (e) {
    return res.status(400).json({ error: 'Invalid request body.' });
  }

  const { resume, jobDesc } = body;

  // 5. Validate input types and lengths
  if (typeof resume !== 'string' || typeof jobDesc !== 'string') {
    return res.status(400).json({ error: 'resume and jobDesc must be strings.' });
  }
  if (!resume.trim() || !jobDesc.trim()) {
    return res.status(400).json({ error: 'Both resume and job description are required.' });
  }
  if (resume.length > MAX_INPUT_CHARS || jobDesc.length > MAX_INPUT_CHARS) {
    return res.status(400).json({ error: `Each input must be under ${MAX_INPUT_CHARS} characters.` });
  }

  const userPrompt = `Resume:\n${resume}\n\nJob Description:\n${jobDesc}\n\nProvide your analysis as a JSON object with the exact fields specified.`;

  // 6. Call Gemini (server-side; key never leaves this function)
  let geminiResponse;
  try {
    geminiResponse = await fetch(`${GEMINI_BASE}/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: SYSTEM_PROMPT + '\n\n' + userPrompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA
        }
      })
    });
  } catch (e) {
    return res.status(502).json({ error: 'Unable to reach the AI service. Please try again later.' });
  }

  // 7. Handle upstream HTTP errors without exposing key
  let data;
  try {
    data = await geminiResponse.json();
  } catch (e) {
    return res.status(502).json({ error: 'Invalid response from AI service.' });
  }

  if (!geminiResponse.ok) {
    return res.status(502).json({ error: sanitizeError(data.error && data.error.message ? data.error.message : `Upstream error: ${geminiResponse.status}`) });
  }

  // 8. Extract text
  const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!aiResponse) {
    return res.status(502).json({ error: 'Empty response from AI.' });
  }

  // 9. Parse and validate JSON
  let analysis;
  try {
    analysis = JSON.parse(aiResponse);
  } catch (e) {
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(502).json({ error: 'AI did not return valid JSON.' });
    }
    try {
      analysis = JSON.parse(jsonMatch[0]);
    } catch (e2) {
      return res.status(502).json({ error: 'AI returned malformed JSON.' });
    }
  }

  // 10. Validate structure and coerce types
  if (
    typeof analysis.ats_score !== 'number' ||
    typeof analysis.summary !== 'string' ||
    !Array.isArray(analysis.strengths) ||
    !Array.isArray(analysis.missing_keywords) ||
    !Array.isArray(analysis.improvements)
  ) {
    return res.status(502).json({ error: 'AI response missing required fields.' });
  }

  const clean = {
    ats_score: Math.min(100, Math.max(0, Number(analysis.ats_score) || 0)),
    summary: String(analysis.summary || '').slice(0, 2000),
    strengths: analysis.strengths.map(String).slice(0, 10),
    missing_keywords: analysis.missing_keywords.map(String).slice(0, 20),
    improvements: analysis.improvements.map(String).slice(0, 10)
  };

  return res.status(200).json(clean);
}
