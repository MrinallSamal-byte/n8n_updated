const http = require('http');
const fs = require('fs');
const path = require('path');

const port = Number(process.env.PORT || 8080);
const publicDir = path.join(__dirname, 'public');
const n8nBaseUrl = String(process.env.N8N_BASE_URL || '').trim().replace(/\/$/, '');
const progressPollMs = Number(process.env.PROGRESS_POLL_MS || 2200);
const requestTimeoutMs = Number(process.env.REQUEST_TIMEOUT_MS || 90000);
const maxBodyBytes = 1024 * 1024;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function sendText(res, statusCode, text, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache',
    ...extraHeaders,
  });
  res.end(text);
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendText(res, 404, 'Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
}

function safeJsonParse(text) {
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return null;
  }
}

function normalizeMobile(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.slice(-10);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBodyBytes) {
        reject(new Error('Request body is too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      const parsed = safeJsonParse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(new Error('Request body must be valid JSON.'));
        return;
      }
      resolve(parsed);
    });

    req.on('error', reject);
  });
}

async function fetchFromN8n(webhookPath, options = {}) {
  if (!n8nBaseUrl) {
    throw new Error('N8N_BASE_URL is not configured on this website server.');
  }
  if (typeof fetch !== 'function') {
    throw new Error('Global fetch is unavailable in this Node runtime.');
  }

  const url = new URL(`${n8nBaseUrl}/webhook/${webhookPath}`);
  if (options.query) {
    Object.entries(options.query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    const parsed = safeJsonParse(text);
    const payload = parsed ?? {
      response_message: text || 'n8n returned an empty response.',
    };

    return {
      ok: response.ok,
      status: response.status,
      payload,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function handleProxyJson(req, res, webhookPath) {
  try {
    const body = await readJsonBody(req);
    const result = await fetchFromN8n(webhookPath, {
      method: req.method,
      body,
    });

    sendJson(
      res,
      result.ok ? 200 : result.status,
      result.payload,
      result.ok ? {} : { 'X-ShramSaathi-Proxy': 'n8n-error' },
    );
  } catch (error) {
    sendJson(res, 502, {
      response_message: `Proxy request failed: ${error.message}`,
    });
  }
}

async function handleProxyProgress(req, res, url) {
  try {
    const mobile = normalizeMobile(url.searchParams.get('mobile') || '');
    if (!mobile) {
      sendJson(res, 400, {
        response_message: 'A valid 10-digit mobile number is required.',
      });
      return;
    }

    const result = await fetchFromN8n('public-search-progress', {
      method: 'GET',
      query: { mobile },
    });
    sendJson(res, result.ok ? 200 : result.status, result.payload);
  } catch (error) {
    sendJson(res, 502, {
      response_message: `Could not load live progress: ${error.message}`,
    });
  }
}

function writeSse(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function handleProgressStream(req, res, url) {
  if (!n8nBaseUrl) {
    sendJson(res, 503, {
      response_message: 'Streaming is unavailable because N8N_BASE_URL is not configured.',
    });
    return;
  }

  const mobile = normalizeMobile(url.searchParams.get('mobile') || '');
  if (!mobile) {
    sendJson(res, 400, {
      response_message: 'A valid 10-digit mobile number is required.',
    });
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });

  let closed = false;
  let isPolling = false;
  let lastSnapshot = '';
  let intervalId = null;

  const cleanup = () => {
    closed = true;
    clearInterval(intervalId);
  };

  req.on('close', cleanup);
  req.on('end', cleanup);
  req.on('error', cleanup);

  const poll = async () => {
    if (closed || isPolling) return;
    isPolling = true;
    try {
      const result = await fetchFromN8n('public-search-progress', {
        method: 'GET',
        query: { mobile },
      });
      const snapshot = JSON.stringify(result.payload);
      if (!closed && snapshot !== lastSnapshot) {
        writeSse(res, result.payload);
        lastSnapshot = snapshot;
      }
    } catch (error) {
      if (!closed) {
        writeSse(res, {
          latest_status: 'stream_error',
          latest_search_summary: `Progress stream hit a problem: ${error.message}`,
          progress_rows: [],
          top_results: [],
          response_message: `Progress stream hit a problem: ${error.message}`,
        });
      }
    } finally {
      isPolling = false;
    }
  };

  writeSse(res, {
    latest_status: 'stream_connected',
    latest_search_summary: 'Live automation stream connected.',
    progress_rows: [],
    top_results: [],
    response_message: 'Live automation stream connected.',
  });

  intervalId = setInterval(poll, progressPollMs);
  poll();
}

function handleAppConfig(res) {
  sendJson(res, 200, {
    proxyEnabled: Boolean(n8nBaseUrl),
    n8nBaseUrl,
    progressPollMs,
  });
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && url.pathname === '/app-config') {
      handleAppConfig(res);
      return;
    }

    if (url.pathname === '/api/status') {
      sendJson(res, 200, {
        website: 'ok',
        proxyEnabled: Boolean(n8nBaseUrl),
        n8nBaseUrlConfigured: Boolean(n8nBaseUrl),
      });
      return;
    }

    if (url.pathname === '/api/public-eligibility-search' && req.method === 'POST') {
      await handleProxyJson(req, res, 'public-eligibility-search');
      return;
    }

    if (url.pathname === '/api/public-opportunity-selection' && req.method === 'POST') {
      await handleProxyJson(req, res, 'public-opportunity-selection');
      return;
    }

    if (url.pathname === '/api/public-human-review' && req.method === 'POST') {
      await handleProxyJson(req, res, 'public-human-review');
      return;
    }

    if (url.pathname === '/api/public-search-progress' && req.method === 'GET') {
      await handleProxyProgress(req, res, url);
      return;
    }

    if (url.pathname === '/api/progress-stream' && req.method === 'GET') {
      handleProgressStream(req, res, url);
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      sendJson(res, 404, {
        response_message: 'Unknown API route.',
      });
      return;
    }

    const decodedPath = decodeURIComponent(url.pathname);
    const safePath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(publicDir, safePath === '/' ? 'index.html' : safePath);

    if (!filePath.startsWith(publicDir)) {
      sendText(res, 403, 'Forbidden');
      return;
    }

    fs.stat(filePath, (error, stat) => {
      if (!error && stat.isFile()) {
        sendFile(res, filePath);
        return;
      }
      sendFile(res, path.join(publicDir, 'index.html'));
    });
  })
  .listen(port, () => {
    const proxyNote = n8nBaseUrl ? ` with proxy to ${n8nBaseUrl}` : '';
    console.log(`ShramSaathi website running on http://localhost:${port}${proxyNote}`);
  });
