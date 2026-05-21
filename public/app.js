// DOM Elements
const statusDot = document.getElementById('statusDot');
const statusLabel = document.getElementById('statusLabel');
const authModeSelect = document.getElementById('authModeSelect');
const authBtn = document.getElementById('authBtn');

const ruleForm = document.getElementById('ruleForm');
const patternInput = document.getElementById('pattern');
const destinationSelect = document.getElementById('destination');
const priorityInput = document.getElementById('priority');
const rulesList = document.getElementById('rulesList');

const ingestForm = document.getElementById('ingestForm');
const senderInput = document.getElementById('sender');
const recipientInput = document.getElementById('recipient');
const subjectInput = document.getElementById('subject');
const bodyInput = document.getElementById('body');
const triggerBatchBtn = document.getElementById('triggerBatchBtn');

const clearQueueBtn = document.getElementById('clearQueueBtn');
const pendingCount = document.getElementById('pendingCount');
const processingCount = document.getElementById('processingCount');
const completedCount = document.getElementById('completedCount');
const failedCount = document.getElementById('failedCount');
const queueList = document.getElementById('queueList');

// App State
let oauthStatus = {
  accessToken: null,
  refreshToken: null,
  expiryDate: null,
  email: null,
  mode: 'mock'
};

// Initialize App
async function init() {
  await fetchOAuthStatus();
  await fetchRules();
  await fetchQueueJobs();
  
  // Set up polling for real-time queue visual updates
  setInterval(fetchQueueJobs, 1000);
}

// OAuth Operations
async function fetchOAuthStatus() {
  try {
    const res = await fetch('/api/oauth/status');
    oauthStatus = await res.json();
    updateOAuthUI();
  } catch (err) {
    console.error('Error fetching OAuth status:', err);
  }
}

function updateOAuthUI() {
  authModeSelect.value = oauthStatus.mode;
  
  const isAuthenticated = oauthStatus.accessToken !== null;
  if (isAuthenticated) {
    statusDot.className = 'indicator-dot connected';
    statusLabel.innerHTML = `Connected: <strong>${oauthStatus.email}</strong> (${oauthStatus.mode.toUpperCase()})`;
    authBtn.textContent = 'Disconnect';
    authBtn.className = 'btn btn-secondary';
  } else {
    statusDot.className = 'indicator-dot disconnected';
    statusLabel.innerHTML = `Not Connected (${oauthStatus.mode.toUpperCase()})`;
    authBtn.textContent = 'Connect Account';
    authBtn.className = 'btn btn-primary';
  }
}

authBtn.addEventListener('click', async () => {
  const isAuthenticated = oauthStatus.accessToken !== null;
  
  if (isAuthenticated) {
    // Log out
    try {
      await fetch('/api/oauth/logout', { method: 'POST' });
      await fetchOAuthStatus();
    } catch (err) {
      alert('Failed to log out.');
    }
  } else {
    // Initiate connection
    try {
      const res = await fetch('/api/oauth/url');
      const data = await res.json();
      window.location.href = data.url;
    } catch (err) {
      alert('Failed to retrieve OAuth URL.');
    }
  }
});

authModeSelect.addEventListener('change', async (e) => {
  const targetMode = e.target.value;
  try {
    const res = await fetch('/api/oauth/toggle-mode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: targetMode })
    });
    
    if (res.ok) {
      await fetchOAuthStatus();
    } else {
      const errData = await res.json();
      alert(errData.error || 'Failed to switch mode.');
      authModeSelect.value = oauthStatus.mode; // Reset UI choice
    }
  } catch (err) {
    alert('Error changing authentication mode.');
    authModeSelect.value = oauthStatus.mode;
  }
});

// Routing Rules Operations
async function fetchRules() {
  try {
    const res = await fetch('/api/routes');
    const rules = await res.json();
    renderRules(rules);
  } catch (err) {
    console.error('Error fetching routing rules:', err);
  }
}

function renderRules(rules) {
  if (rules.length === 0) {
    rulesList.innerHTML = '<div class="empty-state-mini">No rules found.</div>';
    return;
  }
  
  rulesList.innerHTML = rules.map(rule => `
    <div class="rule-item" id="rule-${rule.id}">
      <div class="rule-details">
        <span class="rule-pattern">${escapeHTML(rule.pattern)}</span>
        <span>➔</span>
        <span class="rule-dest-badge">${escapeHTML(rule.destination)}</span>
      </div>
      <div class="rule-actions">
        <span class="rule-priority" style="margin-right: 12px">P:${rule.priority}</span>
        ${rule.pattern !== '*' ? `
          <button class="btn-delete" onclick="deleteRule('${rule.id}')" title="Delete Rule">
            🗑
          </button>
        ` : ''}
      </div>
    </div>
  `).join('');
}

ruleForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const pattern = patternInput.value.trim();
  const destination = destinationSelect.value;
  const priority = parseInt(priorityInput.value);
  
  if (!pattern) return;
  
  try {
    const res = await fetch('/api/routes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pattern, destination, priority })
    });
    
    if (res.ok) {
      patternInput.value = '';
      priorityInput.value = '5';
      await fetchRules();
    } else {
      const errorMsg = await res.text();
      alert(`Error adding rule: ${errorMsg}`);
    }
  } catch (err) {
    alert('Failed to save routing rule.');
  }
});

async function deleteRule(id) {
  if (!confirm('Are you sure you want to delete this routing rule?')) return;
  try {
    const res = await fetch(`/api/routes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchRules();
    } else {
      alert('Could not delete rule.');
    }
  } catch (err) {
    alert('Error occurred while deleting rule.');
  }
}

// Ingestion Operations
ingestForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const payload = {
    sender: senderInput.value.trim(),
    recipient: recipientInput.value.trim(),
    subject: subjectInput.value.trim(),
    body: bodyInput.value.trim()
  };
  
  try {
    const res = await fetch('/api/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (res.ok) {
      subjectInput.value = '';
      bodyInput.value = '';
      await fetchQueueJobs();
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to ingest email.');
    }
  } catch (err) {
    alert('Network error while injecting email.');
  }
});

triggerBatchBtn.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/ingest/mock-batch', { method: 'POST' });
    if (res.ok) {
      await fetchQueueJobs();
    } else {
      alert('Failed to trigger mock batch.');
    }
  } catch (err) {
    alert('Network error while sending mock batch.');
  }
});

// Queue Logger Operations
async function fetchQueueJobs() {
  try {
    const res = await fetch('/api/jobs');
    const jobs = await res.json();
    updateQueueSummary(jobs);
    renderQueueJobs(jobs);
  } catch (err) {
    console.error('Error fetching queue jobs:', err);
  }
}

function updateQueueSummary(jobs) {
  let pending = 0;
  let processing = 0;
  let completed = 0;
  let failed = 0;
  
  jobs.forEach(job => {
    if (job.status === 'pending') pending++;
    else if (job.status === 'processing') processing++;
    else if (job.status === 'completed') completed++;
    else if (job.status === 'failed') failed++;
  });
  
  pendingCount.textContent = pending;
  processingCount.textContent = processing;
  completedCount.textContent = completed;
  failedCount.textContent = failed;
}

function renderQueueJobs(jobs) {
  if (jobs.length === 0) {
    queueList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <p>Queue is empty. Trigger mock emails or submit a webhook to see routing in action.</p>
      </div>
    `;
    return;
  }
  
  // Display latest jobs at the top
  const sortedJobs = [...jobs].reverse();
  
  queueList.innerHTML = sortedJobs.map(job => {
    let outcomeText = '';
    if (job.status === 'completed') {
      outcomeText = `
        <div class="job-outcome">
          <span>Routed to: <span class="outcome-dest">${escapeHTML(job.routedDestination)}</span></span>
          <span class="outcome-attempts">Attempts: ${job.attempts}/${job.maxAttempts}</span>
        </div>
      `;
    } else if (job.status === 'failed') {
      outcomeText = `
        <div class="job-outcome">
          <span class="outcome-error">Error: ${escapeHTML(job.error || 'Max attempts reached')}</span>
          <span class="outcome-attempts">Attempts: ${job.attempts}/${job.maxAttempts}</span>
        </div>
      `;
    } else if (job.status === 'processing') {
      outcomeText = `
        <div class="job-outcome">
          <span style="color: var(--color-processing); font-style: italic;">Evaluating domain rules...</span>
          <span class="outcome-attempts">Attempt #${job.attempts}</span>
        </div>
      `;
    } else {
      outcomeText = `
        <div class="job-outcome">
          <span style="color: var(--color-pending);">Waiting in queue...</span>
          <span class="outcome-attempts">Priority Ingestion</span>
        </div>
      `;
    }

    return `
      <div class="queue-item status-${job.status}">
        <div class="job-header">
          <span class="job-id">${job.id}</span>
          <span class="status-badge ${job.status}">${job.status}</span>
        </div>
        
        <div class="job-meta">
          <div class="job-meta-row">
            <span class="meta-label">From:</span>
            <span class="meta-val" title="${escapeHTML(job.email.sender)}">${escapeHTML(job.email.sender)}</span>
          </div>
          <div class="job-meta-row">
            <span class="meta-label">To:</span>
            <span class="meta-val" title="${escapeHTML(job.email.recipient)}">${escapeHTML(job.email.recipient)}</span>
          </div>
        </div>
        
        <div class="job-subject">${escapeHTML(job.email.subject)}</div>
        <div class="job-body-preview">${escapeHTML(job.email.body)}</div>
        
        ${outcomeText}
      </div>
    `;
  }).join('');
}

clearQueueBtn.addEventListener('click', async () => {
  if (!confirm('Clear all processing history and jobs?')) return;
  try {
    const res = await fetch('/api/jobs/clear', { method: 'POST' });
    if (res.ok) {
      await fetchQueueJobs();
    }
  } catch (err) {
    alert('Failed to clear queue.');
  }
});

// Utility
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Start
init();
