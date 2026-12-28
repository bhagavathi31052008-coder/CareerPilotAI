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
  if (typeof resultsDiv.setAttribute === 'function') resultsDiv.setAttribute('aria-busy', 'false');
  resultsDiv.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'error-box';
  const icon = document.createElement('span');
  icon.style.fontSize = '20px';
  icon.textContent = '❌';
  const wrap = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = 'Analysis Failed';
  const br = document.createElement('br');
  const span = document.createElement('span');
  span.style.fontSize = '13px';
  span.textContent = message == null ? '' : String(message);
  wrap.appendChild(strong);
  wrap.appendChild(br);
  wrap.appendChild(span);
  box.appendChild(icon);
  box.appendChild(wrap);
  resultsDiv.appendChild(box);
}

function showLoading() {
  if (typeof resultsDiv.setAttribute === 'function') resultsDiv.setAttribute('aria-busy', 'true');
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
  if (typeof resultsDiv.setAttribute === 'function') resultsDiv.setAttribute('aria-busy', 'false');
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
    <h4 style="justify-content: center;">🎯 AI-Estimated ATS Match Score</h4>
    <div class="score-circle" style="--score-deg: ${scoreDeg}deg;">
      <div class="score-number" style="color: ${scoreColor};">${score}</div>
      <div class="score-label">out of 100</div>
    </div>
    <p class="score-message">${escapeHtml(scoreMessage)}</p>
    <p class="score-disclaimer" style="font-size: 12px; color: var(--muted); margin-top: 8px;">This is an AI estimate, not an actual employer ATS score.</p>
  `;
  resultsDiv.appendChild(scoreCard);

  // Score explanation
  const explCard = document.createElement('div');
  explCard.className = 'result-card';
  const h4e = document.createElement('h4');
  h4e.textContent = '🧮 Score Explanation';
  const pe = document.createElement('p');
  pe.style.fontSize = '14px';
  pe.style.lineHeight = '1.6';
  pe.style.color = 'var(--text)';
  pe.textContent = (analysis.score_explanation && String(analysis.score_explanation).trim())
    ? analysis.score_explanation
    : 'Score reflects how well your resume matches the job description based on keywords, skills, and experience described in your resume. Add the missing keywords and address the improvements to raise it.';
  explCard.appendChild(h4e);
  explCard.appendChild(pe);
  resultsDiv.appendChild(explCard);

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
  const kwList = document.createElement('ul');
  kwList.className = 'keyword-list';
  kwList.setAttribute('role', 'list');
  kwList.setAttribute('aria-label', 'Missing keywords');
  const seenKw = new Set();
  (analysis.missing_keywords || []).forEach((k) => {
    const kw = String(k == null ? '' : k).trim();
    if (!kw) return;
    const key = kw.toLowerCase();
    if (seenKw.has(key)) return;
    seenKw.add(key);
    const li = document.createElement('li');
    li.className = 'keyword-item';
    const chip = renderChip(kw);
    li.appendChild(chip);
    // Whitespace text node keeps copied/extracted text separated without affecting flex layout.
    li.appendChild(document.createTextNode(' '));
    kwList.appendChild(li);
  });
  kwCard.appendChild(h4k);
  kwCard.appendChild(hint);
  kwCard.appendChild(kwList);
  resultsDiv.appendChild(kwCard);

  // Skills present
  const spCard = document.createElement('div');
  spCard.className = 'result-card';
  const h4sp = document.createElement('h4');
  h4sp.textContent = '✅ Skills Found in Your Resume';
  const spList = document.createElement('div');
  spList.className = 'keyword-list';
  const seenSp = new Set();
  (analysis.skills_present || []).forEach((k) => {
    const kw = String(k == null ? '' : k).trim();
    if (!kw) return;
    const key = kw.toLowerCase();
    if (seenSp.has(key)) return;
    seenSp.add(key);
    spList.appendChild(renderChip(kw));
  });
  spCard.appendChild(h4sp);
  spCard.appendChild(spList);
  resultsDiv.appendChild(spCard);

  // Skills missing
  const smCard = document.createElement('div');
  smCard.className = 'result-card';
  const h4sm = document.createElement('h4');
  h4sm.textContent = '❌ Skills Missing from Your Resume';
  const smList = document.createElement('div');
  smList.className = 'keyword-list';
  const seenSm = new Set();
  (analysis.skills_missing || []).forEach((k) => {
    const kw = String(k == null ? '' : k).trim();
    if (!kw) return;
    const key = kw.toLowerCase();
    if (seenSm.has(key)) return;
    seenSm.add(key);
    smList.appendChild(renderChip(kw));
  });
  smCard.appendChild(h4sm);
  smCard.appendChild(smList);
  resultsDiv.appendChild(smCard);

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

  const hasAbort = typeof AbortController !== 'undefined';
  const controller = hasAbort ? new AbortController() : null;
  let timedOut = false;
  let timeoutId = null;
  const timeoutPromise = hasAbort ? null : new Promise((_, reject) => {
    // Fallback for browsers without AbortController: Promise.race stops waiting after
    // 30s but cannot cancel the underlying fetch; the request may continue in the background.
    timeoutId = setTimeout(() => { timedOut = true; reject(new Error('TIMEOUT')); }, 30000);
  });
  if (hasAbort) {
    timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, 30000);
  }

  try {
    const fetchPromise = fetch(ANALYZE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume, jobDesc }),
      signal: controller ? controller.signal : undefined
    });
    const response = timeoutPromise ? await Promise.race([fetchPromise, timeoutPromise]) : await fetchPromise;

    let data = null;
    try { data = await response.json(); } catch (e) { data = null; }

    if (!response.ok) {
      throw new Error((data && data.error) || `Request failed (${response.status})`);
    }
    if (!data) {
      throw new Error('Analysis failed. Please try again later.');
    }

    displayResults(data);
  } catch (error) {
    if (error && (error.name === 'AbortError' || timedOut || error.message === 'TIMEOUT')) {
      showError('The request timed out. Please try again.');
    } else {
      showError(error && error.message ? error.message : 'Analysis failed. Please try again later.');
    }
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    setLoading(false);
  }
}

analyzeBtn.addEventListener('click', analyzeResume);

/* ════════════════════════════════════════════════════════════════
   PDF resume upload (PDF.js)
    - Extracts PDF text LOCALLY in the browser.
    - The original PDF file is not uploaded.
    - Extracted resume text is sent to the AI backend only when the user clicks Analyze.
   - Populates the existing #resume textarea so the user can edit it before analyzing.
   - Does not change the Analyze button or the /api/analyze request.
   ════════════════════════════════════════════════════════════════ */

const PDFJS_BASE = '/vendor/pdfjs/3.11.174';
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_PAGES = 100;
const MAX_PDF_CHARS = 100000;

const resumeFileInput = document.getElementById('resumeFile');
const pdfStatus = document.getElementById('pdfStatus');

let pdfjsLoading = null;
let pdfjsScript = null;
let pdfRequestId = 0;

function setPdfStatus(message, type) {
  if (!pdfStatus) return;
  pdfStatus.textContent = message;
  pdfStatus.className = 'pdf-status' + (type ? ' pdf-status--' + type : '');
}

function isPdfFile(file) {
  if (!file) return false;
  const nameOk = /\.pdf$/i.test(file.name || '');
  const typeOk = file.type === 'application/pdf' || file.type === 'application/x-pdf' || file.type === '';
  return nameOk && typeOk;
}

function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfjsLoading) return pdfjsLoading;

  pdfjsLoading = new Promise((resolve, reject) => {
    // Remove any stale loader script from a previous attempt to avoid duplicates.
    if (pdfjsScript && pdfjsScript.parentNode) pdfjsScript.parentNode.removeChild(pdfjsScript);

    const script = document.createElement('script');
    script.src = PDFJS_BASE + '/build/pdf.min.js';
    pdfjsScript = script;

    const fail = (message) => {
      if (script.parentNode) script.parentNode.removeChild(script);
      pdfjsScript = null;
      pdfjsLoading = null; // allow a subsequent upload to retry
      reject(new Error(message));
    };

    script.onload = () => {
      if (!window.pdfjsLib) {
        fail('PDF library did not initialize. Please refresh and try again.');
        return;
      }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + '/build/pdf.worker.min.js';
      pdfjsLoading = null; // resolved; later calls hit the window.pdfjsLib early-return
      resolve(window.pdfjsLib);
    };
    script.onerror = () => {
      fail('Could not load the PDF library. Please refresh and try again.');
    };

    document.head.appendChild(script);
  });
  return pdfjsLoading;
}

function pdfErrorName(err) {
  return (err && (err.name || err.message)) || '';
}

async function extractPdfText(file) {
  // Read the file buffer outside the guarded flow so its errors keep the existing handler path.
  const data = new Uint8Array(await file.arrayBuffer());

  let loadingTask = null;
  try {
    // Load the library inside the guarded flow so load/worker failures are caught and cleaned up.
    const pdfjsLib = await loadPdfJs();
    loadingTask = pdfjsLib.getDocument({ data });
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PDF_PAGES) {
      return { ok: false, reason: 'limit', message: 'This PDF has too many pages (max 100). Please use a smaller file.' };
    }
    let text = '';
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(' ') + '\n';
      if (text.length + pageText.length > MAX_PDF_CHARS) {
        return { ok: false, reason: 'limit', message: 'This PDF is too large to extract (max 100,000 characters). Please use a smaller file.' };
      }
      text += pageText;
    }
    return { ok: true, text: text.trim(), pages: pdf.numPages };
  } catch (err) {
    const name = pdfErrorName(err);
    const msg = String((err && err.message) || '');
    // Library load failure: rethrow as a friendly error so the caller shows the specific message.
    if (err && /Could not load the PDF library/i.test(msg)) {
      throw new Error(msg);
    }
    if (name === 'PasswordException' || /password|encrypted/i.test(msg)) {
      return { ok: false, reason: 'password' };
    }
    if (name === 'InvalidPDFException' || /invalid pdf|not a pdf|corrupt|unable to/i.test(msg)) {
      return { ok: false, reason: 'invalid' };
    }
    return { ok: false, reason: 'unknown', message: msg };
  } finally {
    if (loadingTask) {
      try { await loadingTask.destroy(); } catch (e) { /* ignore cleanup errors */ }
    }
  }
}

async function handlePdfFile(file, requestId) {
  if (!file) return;

  // Synchronous validation (this is the latest selection; safe to show status now).
  if (file.size === 0) {
    setPdfStatus('That file is empty. Please choose a valid PDF.', 'error');
    return;
  }
  if (!isPdfFile(file)) {
    setPdfStatus('Please choose a PDF file (.pdf).', 'error');
    return;
  }
  if (file.size > MAX_PDF_BYTES) {
    setPdfStatus('That PDF is too large (max 5 MB). Please choose a smaller file.', 'error');
    return;
  }

  setPdfStatus('Extracting text from your PDF…', 'loading');

  try {
    const result = await extractPdfText(file);

    // Stale selection: a newer PDF was chosen; do not overwrite its results.
    if (requestId !== pdfRequestId) return;

    if (!result.ok) {
      if (result.reason === 'password') {
        setPdfStatus('This PDF is password-protected. Please remove the password or use a different file.', 'error');
      } else if (result.reason === 'invalid') {
        setPdfStatus('This PDF could not be read. It may be corrupt or not a valid PDF.', 'error');
      } else if (result.reason === 'limit') {
        setPdfStatus(result.message || 'This PDF is too large to extract. Please use a smaller file.', 'error');
      } else {
        setPdfStatus('We could not read that PDF. Please try again.', 'error');
      }
      return;
    }

    if (!result.text) {
      setPdfStatus('No text could be extracted from this PDF. It may be a scanned image; please paste the text manually.', 'warning');
      return;
    }

    resumeInput.value = result.text;
    setPdfStatus(`Extracted ${result.text.length.toLocaleString()} characters from ${result.pages} page(s). You can edit the text below.`, 'success');
  } catch (err) {
    // Stale selection: ignore errors from superseded requests.
    if (requestId !== pdfRequestId) return;
    if (err && /Could not load the PDF library/i.test(err.message || '')) {
      setPdfStatus(err.message, 'error');
    } else {
      setPdfStatus('Something went wrong while reading that PDF. Please try again.', 'error');
    }
  }
}

if (resumeFileInput) {
  resumeFileInput.addEventListener('change', (event) => {
    // Increment immediately so a cancelled/empty selection invalidates any pending extraction.
    const requestId = ++pdfRequestId;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    handlePdfFile(file, requestId).finally(() => {
      // Only clear the input for the latest selection (allows re-selecting the same file).
      if (requestId === pdfRequestId) {
        resumeFileInput.value = '';
      }
    });
  });
}
