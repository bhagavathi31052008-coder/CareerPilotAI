/* ════════════════════════════════════════════════════════════════
   CareerPilot AI — Frontend (app.js)
   Calls the secure backend proxy at /api/analyze.
   No API key is stored here. No direct Gemini calls from the browser.
   ═══════════════════════════════════════════════════════════════ */

const ANALYZE_ENDPOINT = '/api/analyze';

const resumeInput = document.getElementById('resume');
const jobDescInput = document.getElementById('jobDesc');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultsDiv = document.getElementById('results');

function setLoading(loading) {
  analyzeBtn.disabled = loading;
  analyzeBtn.innerHTML = loading
    ? '<span class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></span> AI is analyzing...'
    : '<span>🚀</span> Analyze Resume';
}

function showError(message) {
  resultsDiv.innerHTML = `
    <div class="error-box">
      <span style="font-size: 20px;">❌</span>
      <div>
        <strong>Analysis Failed</strong><br>
        <span style="font-size: 13px;">${escapeHtml(message)}</span>
      </div>
    </div>`;
}

function showLoading() {
  resultsDiv.innerHTML = `
    <div class="loading">
      <div class="spinner"></div>
      <p style="font-weight: 600;">Analyzing your resume against the job description...</p>
      <p style="font-size: 13px; margin-top: 8px;">This usually takes 5-10 seconds</p>
    </div>`;
}

function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function createSafeElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = String(text);
  return el;
}

function renderChip(keyword) {
  const span = document.createElement('span');
  span.className = 'keyword';
  span.textContent = keyword;
  return span;
}

function renderInsightItem(text, extraClass) {
  const li = document.createElement('li');
  if (extraClass) li.classList.add(extraClass);
  li.textContent = text;
  return li;
}

function displayResults(analysis) {
  resultsDiv.innerHTML = '';

  const score = Math.min(100, Math.max(0, Number(analysis.ats_score) || 0));
  const scoreDeg = (score / 100) * 360;

  let scoreColor = 'var(--danger)';
  let scoreMessage = 'Low match — major revisions needed';
  if (score >= 80) { scoreColor = 'var(--success)'; scoreMessage = 'Excellent match! Your resume is well-optimized.'; }
  else if (score >= 60) { scoreColor = 'var(--warning)'; scoreMessage = 'Good match — some improvements can help.'; }
  else if (score >= 40) { scoreMessage = 'Fair match — consider significant updates.'; }

  // Score card
  const scoreCard = document.createElement('div');
  scoreCard.className = 'result-card score-card';
  scoreCard.innerHTML = `
    <h4 style="justify-content: center;">🎯 ATS Match Score</h4>
    <div class="score-circle" style="--score-deg: ${scoreDeg}deg;">
      <div class="score-number" style="color: ${scoreColor};">${score}</div>
      <div class="score-label">out of 100</div>
    </div>
    <p class="score-message">${escapeHtml(scoreMessage)}</p>
  `;
  resultsDiv.appendChild(scoreCard);

  // Summary
  const summaryCard = document.createElement('div');
  summaryCard.className = 'result-card';
  const h4 = document.createElement('h4');
  h4.textContent = '📝 AI Summary';
  const p = document.createElement('p');
  p.style.fontSize = '15px';
  p.style.lineHeight = '1.6';
  p.style.color = 'var(--text)';
  p.textContent = analysis.summary || 'No summary provided.';
  summaryCard.appendChild(h4);
  summaryCard.appendChild(p);
  resultsDiv.appendChild(summaryCard);

  // Strengths
  const strengthsCard = document.createElement('div');
  strengthsCard.className = 'result-card';
  const h4s = document.createElement('h4');
  h4s.textContent = '✅ What Your Resume Does Well';
  const ul = document.createElement('ul');
  ul.className = 'insight-list';
  (analysis.strengths || []).forEach((s) => {
    ul.appendChild(renderInsightItem(s));
  });
  strengthsCard.appendChild(h4s);
  strengthsCard.appendChild(ul);
  resultsDiv.appendChild(strengthsCard);

  // Missing keywords
  const kwCard = document.createElement('div');
  kwCard.className = 'result-card';
  const h4k = document.createElement('h4');
  h4k.textContent = ' Missing Keywords (Add These!)';
  const hint = document.createElement('p');
  hint.style.fontSize = '13px';
  hint.style.color = 'var(--muted)';
  hint.style.marginBottom = '12px';
  hint.textContent = 'These keywords from the job description are missing in your resume. Add them naturally to improve your ATS score.';
  const kwList = document.createElement('div');
  kwList.className = 'keyword-list';
  (analysis.missing_keywords || []).forEach((k) => {
    kwList.appendChild(renderChip(k));
  });
  kwCard.appendChild(h4k);
  kwCard.appendChild(hint);
  kwCard.appendChild(kwList);
  resultsDiv.appendChild(kwCard);

  // Improvements
  const impCard = document.createElement('div');
  impCard.className = 'result-card';
  const h4i = document.createElement('h4');
  h4i.textContent = '💡 Recommended Improvements';
  const ul2 = document.createElement('ul');
  ul2.className = 'insight-list improvement-list';
  (analysis.improvements || []).forEach((i) => {
    ul2.appendChild(renderInsightItem(i));
  });
  impCard.appendChild(h4i);
  impCard.appendChild(ul2);
  resultsDiv.appendChild(impCard);

  // Action box
  const actionBox = document.createElement('div');
  actionBox.className = 'tips-box';
  actionBox.style.background = '#f0fdf4';
  actionBox.style.borderColor = '#bbf7d0';
  actionBox.style.color = '#14532d';
  actionBox.innerHTML = '<strong>🎯 Next Steps:</strong> Update your resume with the missing keywords and improvements above, then run the analysis again to see your score improve!';
  resultsDiv.appendChild(actionBox);

  resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function analyzeResume() {
  const resume = resumeInput.value.trim();
  const jobDesc = jobDescInput.value.trim();

  if (!resume || !jobDesc) {
    showError('Please fill in both fields. Paste your resume AND the job description to get AI feedback.');
    return;
  }

  if (resume.length < 50 || jobDesc.length < 50) {
    showError('Content too short. Please paste the full resume and complete job description for accurate analysis.');
    return;
  }

  showLoading();
  setLoading(true);

  try {
    const response = await fetch(ANALYZE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume, jobDesc })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    displayResults(data);
  } catch (error) {
    showError(error.message || 'Analysis failed. Please try again later.');
  } finally {
    setLoading(false);
  }
}

analyzeBtn.addEventListener('click', analyzeResume);
