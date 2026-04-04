const state = {
  baseUrl: '',
  proxyBaseUrl: '',
  proxyEnabled: false,
  useProxy: false,
  pollingTimer: null,
  eventSource: null,
  activeMobile: '',
  latestResults: [],
  eligibilityBusy: false,
  selectionBusy: false,
  packetReady: false,
};

const el = {
  baseUrl: document.querySelector('#baseUrl'),
  saveBaseUrl: document.querySelector('#saveBaseUrl'),
  connectionHint: document.querySelector('#connectionHint'),
  connectionMode: document.querySelector('#connectionMode'),
  eligibilityForm: document.querySelector('#eligibilityForm'),
  selectionForm: document.querySelector('#selectionForm'),
  selectionMobile: document.querySelector('#selectionMobile'),
  selectionType: document.querySelector('#selectionType'),
  selectionValue: document.querySelector('#selectionValue'),
  requestReview: document.querySelector('#requestReview'),
  refreshProgress: document.querySelector('#refreshProgress'),
  resultsSummary: document.querySelector('#resultsSummary'),
  resultsCards: document.querySelector('#resultsCards'),
  packetState: document.querySelector('#packetState'),
  systemStatus: document.querySelector('#systemStatus'),
  activeMobile: document.querySelector('#activeMobile'),
  liveSummary: document.querySelector('#liveSummary'),
  liveMode: document.querySelector('#liveMode'),
  currentPhase: document.querySelector('#currentPhase'),
  agentCount: document.querySelector('#agentCount'),
  sourceCount: document.querySelector('#sourceCount'),
  lastUpdated: document.querySelector('#lastUpdated'),
  stageTracker: document.querySelector('#stageTracker'),
  agentWatch: document.querySelector('#agentWatch'),
  sourceWatch: document.querySelector('#sourceWatch'),
  progressFeed: document.querySelector('#progressFeed'),
  topResultsPreview: document.querySelector('#topResultsPreview'),
};

function safeJsonParse(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  const parsed = safeJsonParse(value, []);
  return Array.isArray(parsed) ? parsed : [];
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeMobileNumber(value) {
  return String(value || '').replace(/\D/g, '').slice(-10);
}

function formatWindow(result) {
  if (result.application_window_text) return result.application_window_text;
  if (result.application_start_date || result.application_end_date) {
    return `${result.application_start_date || 'Check source'} -> ${result.application_end_date || 'Check source'}`;
  }
  return 'Check the official page for the current cycle';
}

function formatClock(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

function truncateText(value, maxLength = 140) {
  const text = String(value || '').trim();
  if (!text) return '';
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function uniqueLatestRows(rows, rowType) {
  const sourceRows = rows.filter((row) => row.row_type === rowType);
  const seen = new Set();
  const items = [];

  for (const row of sourceRows) {
    const key = `${row.title || ''}|${row.details || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(row);
    if (items.length >= 4) break;
  }

  return items;
}

function getWatchChipClass(text) {
  const value = String(text || '').toLowerCase();
  if (value.includes('failed') || value.includes('error') || value.includes('http_')) return 'error';
  if (value.includes('fallback') || value.includes('warn') || value.includes('no_targets')) return 'warn';
  return '';
}

function renderIdleWatch(target, message) {
  target.innerHTML = `<div class="watch-card"><strong>Waiting</strong><p>${escapeHtml(message)}</p></div>`;
}

function setStatus(label, mode) {
  el.systemStatus.textContent = label;
  el.systemStatus.className = `status-pill ${mode}`;
}

function serializeForm(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function setLiveMode(label) {
  el.liveMode.textContent = label;
}

function setConnectionHint() {
  if (state.useProxy) {
    el.connectionHint.textContent = state.proxyBaseUrl
      ? `Website proxy is active for ${state.proxyBaseUrl}`
      : 'Website proxy is active.';
    el.connectionMode.textContent = 'Transport: same-origin proxy';
    setLiveMode('Live updates: streaming through the website server');
    return;
  }

  el.connectionHint.textContent = `Direct API target: ${state.baseUrl}`;
  el.connectionMode.textContent = 'Transport: direct n8n webhooks';
  setLiveMode('Live updates: polling the progress webhook');
}

async function loadRuntimeConfig() {
  try {
    const response = await fetch('/app-config', {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response.ok) return;
    const config = await response.json();
    state.proxyEnabled = Boolean(config.proxyEnabled && config.n8nBaseUrl);
    state.proxyBaseUrl = String(config.n8nBaseUrl || '').replace(/\/$/, '');
  } catch {
    state.proxyEnabled = false;
    state.proxyBaseUrl = '';
  }
}

function loadBaseUrl() {
  const saved = window.localStorage.getItem('shramSaathiBaseUrl') || '';

  if (!saved && state.proxyEnabled) {
    state.useProxy = true;
    state.baseUrl = state.proxyBaseUrl;
    el.baseUrl.value = '';
  } else {
    state.useProxy = false;
    state.baseUrl = saved || window.location.origin;
    el.baseUrl.value = saved;
  }

  setConnectionHint();
}

function saveBaseUrl() {
  const value = (el.baseUrl.value || '').trim().replace(/\/$/, '');

  if (!value && state.proxyEnabled) {
    state.useProxy = true;
    state.baseUrl = state.proxyBaseUrl;
    window.localStorage.setItem('shramSaathiBaseUrl', '');
  } else {
    state.useProxy = false;
    state.baseUrl = value || window.location.origin;
    window.localStorage.setItem('shramSaathiBaseUrl', value);
  }

  setConnectionHint();
}

function apiUrl(path) {
  if (state.useProxy) {
    return `/api/${path}`;
  }
  const base = (state.baseUrl || window.location.origin).replace(/\/$/, '');
  return `${base}/webhook/${path}`;
}

function streamUrl(mobile) {
  return `/api/progress-stream?mobile=${encodeURIComponent(mobile)}`;
}

function setButtonBusy(button, busy, busyLabel) {
  if (!button) return;
  if (!button.dataset.defaultLabel) {
    button.dataset.defaultLabel = button.textContent;
  }
  button.disabled = busy;
  button.textContent = busy ? busyLabel : button.dataset.defaultLabel;
}

function extractErrorMessage(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;
  return (
    payload.response_message ||
    payload.message ||
    payload.error ||
    fallback
  );
}

async function parseResponse(response, fallbackMessage) {
  const raw = await response.text();
  const parsed = safeJsonParse(raw, null);
  const payload = parsed ?? { response_message: raw || fallbackMessage };
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, `Request failed with ${response.status}`));
  }
  return payload;
}

async function postJson(path, payload) {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseResponse(response, 'The workflow returned an empty response.');
}

async function getJson(path) {
  const response = await fetch(path, {
    headers: {
      Accept: 'application/json',
    },
  });
  return parseResponse(response, 'The workflow returned an empty response.');
}

function renderResults(results, message, needsRefinement) {
  state.latestResults = asArray(results);

  const prefix = message || 'Ranked official results are ready.';
  el.resultsSummary.textContent = needsRefinement
    ? `${prefix} Add more profile detail if you want tighter ranking.`
    : prefix;

  if (!state.latestResults.length) {
    el.resultsCards.innerHTML = '<div class="empty-state">No ranked results are available yet. Let the search continue or try refining the intake details.</div>';
    return;
  }

  el.resultsCards.innerHTML = state.latestResults
    .map((result) => {
      const fillNeeds = asArray(result.form_fill_requirements).length
        ? asArray(result.form_fill_requirements).join(', ')
        : 'Confirm on the official page';
      const requiredDocs = asArray(result.required_docs).length
        ? asArray(result.required_docs).join(', ')
        : 'Not explicitly confirmed on the source page yet';
      const sourceStatus = result.source_status || 'source_linked';
      const sourceLabel = `${result.source_name || 'Official source'}${sourceStatus ? ` [${sourceStatus}]` : ''}`;

      return `
        <article class="result-card">
          <div class="result-head">
            <div>
              <span class="chip">Option ${escapeHtml(result.option_number)}</span>
              <h3>${escapeHtml(result.result_name)}</h3>
            </div>
            <div class="result-meta">
              <strong>${escapeHtml(sourceLabel)}</strong>
              <span>Score: ${escapeHtml(result.score ?? '')}</span>
            </div>
          </div>
          <div class="result-copy">
            <p><strong>Why it matches:</strong> ${escapeHtml(result.reason_for_match || '')}</p>
            <p><strong>Window:</strong> ${escapeHtml(formatWindow(result))}</p>
            <p><strong>Form:</strong> ${escapeHtml(result.form_name || 'Check official page')}</p>
            <p><strong>Needed to fill:</strong> ${escapeHtml(fillNeeds)}</p>
            <p><strong>Required documents:</strong> ${escapeHtml(requiredDocs)}</p>
            <p><strong>Eligibility:</strong> ${escapeHtml(result.eligibility_summary || '')}</p>
          </div>
          <div class="result-actions">
            <button class="button button-primary choose-result" type="button" data-option="${escapeHtml(result.option_number)}">Choose this option</button>
            <a class="button button-secondary" href="${escapeHtml(result.apply_link || result.source_url || '#')}" target="_blank" rel="noreferrer">Open official link</a>
          </div>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.choose-result').forEach((button) => {
    button.addEventListener('click', () => {
      el.selectionType.value = 'Option Number';
      el.selectionValue.value = button.dataset.option || '';
      if (state.activeMobile && !el.selectionMobile.value) {
        el.selectionMobile.value = state.activeMobile;
      }
      el.selectionForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
}

function renderSimplePacket(message) {
  state.packetReady = false;
  el.packetState.innerHTML = `
    <div class="packet-box">
      <h3 class="packet-title">Workflow response</h3>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

function renderPacket(data) {
  if (!data.result_name && !data.packet_json) {
    state.packetReady = false;
    renderSimplePacket(data.response_message || 'No saved selection packet was returned yet.');
    return;
  }

  state.packetReady = true;
  const packet = safeJsonParse(data.packet_json, data.packet_json || {}) || {};
  const lists = (items) =>
    asArray(items).length
      ? `<ul class="packet-list">${asArray(items).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '<p class="tiny-note">No explicit items recorded.</p>';

  el.packetState.innerHTML = `
    <div class="packet-grid">
      <div class="packet-box">
        <h3 class="packet-title">Workflow response</h3>
        <p>${escapeHtml(data.response_message || 'Selection completed.')}</p>
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Opportunity snapshot</h3>
        <p><strong>${escapeHtml(data.result_name || '')}</strong></p>
        <p><strong>Source:</strong> ${escapeHtml(data.source_name || '')}</p>
        <p><strong>Form:</strong> ${escapeHtml(data.form_name || 'Check official page')}</p>
        <p><strong>Window:</strong> ${escapeHtml(data.application_window_text || formatWindow(data))}</p>
        <p><strong>Apply link:</strong> <a href="${escapeHtml(data.apply_link || data.source_url || '#')}" target="_blank" rel="noreferrer">${escapeHtml(data.apply_link || data.source_url || '')}</a></p>
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Form fill requirements</h3>
        ${lists(packet.form_fill_requirements)}
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Required documents</h3>
        ${lists(packet.required_documents)}
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Available documents</h3>
        ${lists(packet.available_documents)}
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Missing documents</h3>
        ${lists(packet.missing_documents)}
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Recommended next steps</h3>
        ${lists(packet.recommended_next_steps)}
      </div>
      <div class="packet-box">
        <h3 class="packet-title">Reminder created</h3>
        <p>${escapeHtml(data.reminder_text || 'No reminder text returned.')}</p>
      </div>
    </div>
  `;
}

function deriveStageItems(rows, results, latestStatus) {
  const agentRows = rows.filter((row) => row.row_type === 'agent');
  const sourceRows = rows.filter((row) => row.row_type === 'source');
  const eventRows = rows.filter((row) => row.row_type === 'event');
  const hasIntake = Boolean(state.activeMobile);
  const hasPlanner = agentRows.length > 0;
  const hasSources = sourceRows.length > 0;
  const hasRanking = results.length > 0;
  const hasPacket = state.packetReady || ['packet', 'selection', 'reminder', 'shortlisted'].some((token) => latestStatus.includes(token));

  const items = [
    {
      label: 'Intake accepted',
      done: hasIntake,
      note: hasIntake ? `Tracking mobile ${state.activeMobile}.` : 'Waiting for a user intake submission.',
    },
    {
      label: 'Planner agents',
      done: hasPlanner,
      note: hasPlanner ? truncateText(agentRows[0].title || agentRows[0].details || 'Planner activity recorded.') : 'The planner decides what to search and how to rank it.',
    },
    {
      label: 'Official source search',
      done: hasSources,
      note: hasSources ? truncateText(sourceRows[0].title || sourceRows[0].details || 'Source activity recorded.') : 'myScheme, e-Shram, UMANG, NCS, and scholarship sources will appear here.',
    },
    {
      label: 'Ranking and shortlist',
      done: hasRanking,
      note: hasRanking ? `${results.length} ranked result${results.length > 1 ? 's are' : ' is'} visible for the user.` : 'The shortlist appears after official-source evidence is collected.',
    },
    {
      label: 'Packet and follow-up',
      done: hasPacket,
      note: hasPacket ? 'Checklist, packet, and reminder are ready after selection.' : 'After the user chooses an option, the app builds packet, reminder, and review paths.',
    },
  ];

  let runningAssigned = false;
  return items.map((item, index) => {
    let status = 'waiting';
    if (item.done) {
      status = 'done';
    } else if (!runningAssigned && hasIntake && (index === 0 || items.slice(0, index).every((prev) => prev.done))) {
      status = 'running';
      runningAssigned = true;
    }
    return { ...item, status, eventRows };
  });
}

function renderStageTracker(rows, results, latestStatus) {
  const items = deriveStageItems(rows, results, latestStatus);
  const runningStage = items.find((item) => item.status === 'running');
  const completedStage = items.filter((item) => item.status === 'done').slice(-1)[0];
  el.currentPhase.textContent = runningStage
    ? runningStage.label
    : completedStage
      ? completedStage.label
      : 'Waiting for intake';

  el.stageTracker.innerHTML = items
    .map((item) => `
      <div class="stage-card ${escapeHtml(item.status)}">
        <strong>
          <span>${escapeHtml(item.label)}</span>
          <span class="stage-state">${escapeHtml(item.status)}</span>
        </strong>
        <p>${escapeHtml(item.note)}</p>
      </div>
    `)
    .join('');
}

function renderAgentWatch(rows) {
  const items = uniqueLatestRows(rows, 'agent');
  if (!items.length) {
    renderIdleWatch(el.agentWatch, 'Planner, extractor, and matching agents will show up here while the search is running.');
    return;
  }

  el.agentWatch.innerHTML = items
    .map((row) => `
      <div class="watch-card">
        <div class="watch-card-meta">
          <span class="watch-chip">agent</span>
        </div>
        <strong>${escapeHtml(row.title || 'Agent activity')}</strong>
        <p>${escapeHtml(truncateText(row.details || 'Working on the current eligibility search.', 180))}</p>
      </div>
    `)
    .join('');
}

function renderSourceWatch(rows) {
  const items = uniqueLatestRows(rows, 'source');
  if (!items.length) {
    renderIdleWatch(el.sourceWatch, 'Official source fetches will appear here with their current state.');
    return;
  }

  el.sourceWatch.innerHTML = items
    .map((row) => {
      const chipClass = getWatchChipClass(row.title || '');
      const link = row.source_url
        ? `<a class="tiny-note" href="${escapeHtml(row.source_url)}" target="_blank" rel="noreferrer">Open source</a>`
        : '';
      return `
        <div class="watch-card">
          <div class="watch-card-meta">
            <span class="watch-chip source ${escapeHtml(chipClass)}">${escapeHtml(row.row_type || 'source')}</span>
          </div>
          <strong>${escapeHtml(row.title || 'Official source')}</strong>
          <p>${escapeHtml(truncateText(row.details || 'No extra fetch detail recorded.', 180))}</p>
          ${link}
        </div>
      `;
    })
    .join('');
}

function renderLiveStats(rows, results) {
  el.agentCount.textContent = String(rows.filter((row) => row.row_type === 'agent').length);
  el.sourceCount.textContent = String(rows.filter((row) => row.row_type === 'source').length);
  el.lastUpdated.textContent = rows.length || results.length || state.activeMobile ? formatClock() : 'Not yet';

  if (!results.length && !rows.length && !state.activeMobile) {
    el.currentPhase.textContent = 'Waiting for intake';
  }
}

function renderLiveExperience(data, rows, results, latestStatus) {
  renderLiveStats(rows, results);
  renderStageTracker(rows, results, latestStatus);
  renderAgentWatch(rows);
  renderSourceWatch(rows);
}

function renderIdleRealtime() {
  renderLiveExperience({}, [], [], '');
}

function renderProgress(data) {
  const rows = asArray(data.progress_rows);
  const results = asArray(data.top_results);
  const latestStatus = (data.latest_status || '').toLowerCase();

  el.liveSummary.textContent = data.latest_search_summary || data.response_message || 'Waiting for workflow activity.';
  renderLiveExperience(data, rows, results, latestStatus);
  el.progressFeed.innerHTML = rows.length
    ? rows.slice(0, 12).map((row) => {
        const sourceLink = row.source_url
          ? `<a class="tiny-note" href="${escapeHtml(row.source_url)}" target="_blank" rel="noreferrer">Open source</a>`
          : '';
        return `
          <div class="progress-item ${escapeHtml(row.row_type || 'event')}">
            <span class="progress-type">${escapeHtml(row.row_type || 'event')}</span>
            <strong>${escapeHtml(row.title || '')}</strong>
            <span>${escapeHtml(row.details || '')}</span>
            ${sourceLink}
          </div>
        `;
      }).join('')
    : '<div class="empty-state">No progress events yet.</div>';

  el.topResultsPreview.innerHTML = results.length
    ? `<strong>Top results so far</strong><ul class="packet-list">${results.map((row) => `<li>${escapeHtml(row.result_name)} <span class="tiny-note">(${escapeHtml(row.source_name)})</span></li>`).join('')}</ul>`
    : '<strong>Top results so far</strong><p class="tiny-note">No ranked results yet.</p>';

  if (latestStatus.includes('ready') || latestStatus.includes('saved')) {
    setStatus('Ready', 'success');
  } else if (latestStatus.includes('not_found')) {
    setStatus('Waiting', 'warning');
  } else if (latestStatus) {
    setStatus('Running', 'running');
  }
}

function closeProgressTracking() {
  if (state.pollingTimer) {
    window.clearInterval(state.pollingTimer);
    state.pollingTimer = null;
  }
  if (state.eventSource) {
    state.eventSource.close();
    state.eventSource = null;
  }
}

async function fetchProgressOnce() {
  if (!state.activeMobile) return;
  try {
    const data = await getJson(`${apiUrl('public-search-progress')}?mobile=${encodeURIComponent(state.activeMobile)}`);
    renderProgress(data);
  } catch (error) {
    setStatus('Progress issue', 'error');
    el.liveSummary.textContent = `Progress polling hit a problem: ${error.message}. Check the server proxy or the n8n webhook URL.`;
  }
}

function startProgressTracking(mobile) {
  const normalizedMobile = normalizeMobileNumber(mobile);
  state.activeMobile = normalizedMobile;
  el.activeMobile.textContent = normalizedMobile ? `Tracking: ${normalizedMobile}` : 'No active mobile number';
  closeProgressTracking();
  renderLiveExperience({}, [], [], '');

  if (!normalizedMobile) return;

  if (state.useProxy) {
    try {
      state.eventSource = new EventSource(streamUrl(normalizedMobile));
      setLiveMode('Live updates: streaming through the website server');
      state.eventSource.onmessage = (event) => {
        const data = safeJsonParse(event.data, null);
        if (data) renderProgress(data);
      };
      state.eventSource.onerror = () => {
        closeProgressTracking();
        setLiveMode('Live updates: stream interrupted, switched to polling');
        fetchProgressOnce();
        state.pollingTimer = window.setInterval(fetchProgressOnce, 2500);
      };
      return;
    } catch {
      setLiveMode('Live updates: stream setup failed, switched to polling');
    }
  }

  setLiveMode('Live updates: polling the progress webhook');
  fetchProgressOnce();
  state.pollingTimer = window.setInterval(fetchProgressOnce, 2500);
}

function normalizeEligibilityPayload(payload) {
  return {
    ...payload,
    fullName: String(payload.fullName || '').trim(),
    mobileNumber: normalizeMobileNumber(payload.mobileNumber),
    district: String(payload.district || '').trim(),
    domicileState: String(payload.domicileState || '').trim(),
    institutionName: String(payload.institutionName || '').trim(),
    currentClassOrCourse: String(payload.currentClassOrCourse || '').trim(),
    currentYearOrSemester: String(payload.currentYearOrSemester || '').trim(),
    marksPercentage: String(payload.marksPercentage || '').trim(),
    employmentSector: String(payload.employmentSector || '').trim(),
    skillsKeywords: String(payload.skillsKeywords || '').trim(),
    supportNeedDetails: String(payload.supportNeedDetails || '').trim(),
    annualFamilyIncome: String(payload.annualFamilyIncome || '').trim(),
    monthlyIncome: String(payload.monthlyIncome || '').trim(),
  };
}

function validateEligibilityPayload(payload) {
  if (!payload.fullName || payload.fullName.length < 2) {
    return 'Enter the applicant full name.';
  }
  if (payload.mobileNumber.length !== 10) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!payload.state) {
    return 'Select the applicant state or union territory.';
  }
  if (!payload.district) {
    return 'Enter the district.';
  }
  const age = Number(payload.age || 0);
  if (!Number.isFinite(age) || age <= 0 || age > 120) {
    return 'Enter a valid age.';
  }
  const income = Number(payload.annualFamilyIncome || 0);
  if (!Number.isFinite(income) || income < 0) {
    return 'Enter a valid annual family income.';
  }
  return '';
}

function normalizeSelectionPayload(payload) {
  return {
    ...payload,
    mobileNumber: normalizeMobileNumber(payload.mobileNumber),
    selectionValue: String(payload.selectionValue || '').trim(),
  };
}

function validateSelectionPayload(payload) {
  if (payload.mobileNumber.length !== 10) {
    return 'Enter the same 10-digit mobile number used for the search.';
  }
  if (!payload.selectionValue) {
    return 'Enter an option number or exact result name.';
  }
  return '';
}

el.saveBaseUrl.addEventListener('click', saveBaseUrl);

el.eligibilityForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.eligibilityBusy) return;

  saveBaseUrl();
  const submitButton = el.eligibilityForm.querySelector('button[type="submit"]');
  const payload = normalizeEligibilityPayload(serializeForm(el.eligibilityForm));
  const validationError = validateEligibilityPayload(payload);

  if (validationError) {
    setStatus('Needs input', 'warning');
    el.resultsSummary.textContent = validationError;
    el.resultsCards.innerHTML = '<div class="empty-state">Fix the highlighted input issue and submit the form again.</div>';
    return;
  }

  state.eligibilityBusy = true;
  state.packetReady = false;
  setButtonBusy(submitButton, true, 'Searching official sources...');
  startProgressTracking(payload.mobileNumber);
  el.selectionMobile.value = payload.mobileNumber || '';
  el.packetState.innerHTML = '<div class="empty-state">Search is running. Watch the live automation rail for updates.</div>';
  setStatus('Running', 'running');
  el.liveSummary.textContent = 'Submitting intake and starting official-source automation.';

  try {
    const data = await postJson('public-eligibility-search', payload);
    renderResults(data.top_5_results, data.response_message, Boolean(data.needs_refinement));
    setStatus('Results ready', 'success');
  } catch (error) {
    setStatus('Search failed', 'error');
    el.resultsSummary.textContent = `Search request failed: ${error.message}`;
    el.resultsCards.innerHTML = '<div class="empty-state">The automation request failed. Check the website proxy, webhook activation, and n8n logs.</div>';
  } finally {
    state.eligibilityBusy = false;
    setButtonBusy(submitButton, false);
  }
});

el.selectionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.selectionBusy) return;

  saveBaseUrl();
  const submitButton = el.selectionForm.querySelector('button[type="submit"]');
  const payload = normalizeSelectionPayload(serializeForm(el.selectionForm));
  const validationError = validateSelectionPayload(payload);

  if (validationError) {
    setStatus('Needs input', 'warning');
    el.packetState.innerHTML = `<div class="empty-state">${escapeHtml(validationError)}</div>`;
    return;
  }

  state.selectionBusy = true;
  setButtonBusy(submitButton, true, 'Saving selection...');
  startProgressTracking(payload.mobileNumber);
  setStatus('Saving selection', 'running');

  try {
    const data = await postJson('public-opportunity-selection', payload);
    renderPacket(data);
    if (data.result_name || data.packet_json) {
      setStatus('Packet ready', 'success');
    } else {
      setStatus('Selection pending', 'warning');
    }
    fetchProgressOnce();
  } catch (error) {
    setStatus('Selection failed', 'error');
    el.packetState.innerHTML = `<div class="empty-state">Selection request failed: ${escapeHtml(error.message)}</div>`;
  } finally {
    state.selectionBusy = false;
    setButtonBusy(submitButton, false);
  }
});

el.requestReview.addEventListener('click', async () => {
  const mobileNumber = normalizeMobileNumber(el.selectionMobile.value || state.activeMobile);
  if (!mobileNumber) {
    el.packetState.innerHTML = '<div class="empty-state">Enter a mobile number or run a search first before flagging a case for review.</div>';
    return;
  }

  const reason = window.prompt(
    'Why should this case be flagged for admin review?',
    'User requested admin review from public website.',
  );
  if (!reason) return;

  saveBaseUrl();
  setButtonBusy(el.requestReview, true, 'Flagging review...');
  setStatus('Flagging review', 'running');

  try {
    const data = await postJson('public-human-review', {
      mobileNumber,
      reason: reason.trim(),
    });
    renderSimplePacket(data.response || data.response_message || 'Case flagged for admin review.');
    setStatus('Review flagged', 'success');
    fetchProgressOnce();
  } catch (error) {
    setStatus('Review failed', 'error');
    el.packetState.innerHTML = `<div class="empty-state">Could not flag the case for review: ${escapeHtml(error.message)}</div>`;
  } finally {
    setButtonBusy(el.requestReview, false);
  }
});

el.refreshProgress.addEventListener('click', fetchProgressOnce);

async function init() {
  await loadRuntimeConfig();
  loadBaseUrl();
  renderIdleRealtime();
  renderResults([], 'Submit the intake form to load ranked source-backed results here.');
  renderSimplePacket('No packet yet. Save a selection to generate one.');
}

init();
