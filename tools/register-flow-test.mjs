import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9223;
const userDataDir = 'C:\\Users\\Lenovo\\Desktop\\Bnk\\.chrome-register-test';
mkdirSync(userDataDir, { recursive: true });

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getJson(url, attempts = 50) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch (error) {
      lastError = error;
    }
    await sleep(200);
  }
  throw lastError || new Error(`Unable to fetch ${url}`);
}

const chrome = spawn(chromePath, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank'
], { stdio: 'ignore' });

let ws;
let nextId = 1;
const pending = new Map();
const events = [];

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, method });
  });
}

function evaluate(expression, awaitPromise = false) {
  return send('Runtime.evaluate', {
    expression,
    awaitPromise,
    returnByValue: true
  });
}

try {
  await getJson(`http://127.0.0.1:${port}/json/version`);
  const newTargetResponse = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  if (!newTargetResponse.ok) {
    throw new Error(`Unable to create Chrome target: ${newTargetResponse.status}`);
  }
  const target = await newTargetResponse.json();
  ws = new WebSocket(target.webSocketDebuggerUrl);

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  ws.addEventListener('message', async event => {
    const raw = typeof event.data === 'string' ? event.data : await event.data.text();
    const message = JSON.parse(raw);
    if (message.id && pending.has(message.id)) {
      const item = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) item.reject(new Error(`${item.method}: ${message.error.message}`));
      else item.resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.consoleAPICalled') {
      events.push({
        type: 'console',
        level: message.params.type,
        text: message.params.args.map(arg => arg.value || arg.description || '').join(' ')
      });
    }
    if (message.method === 'Runtime.exceptionThrown') {
      events.push({
        type: 'exception',
        text: message.params.exceptionDetails.text
      });
    }
    if (message.method === 'Network.responseReceived') {
      const { response } = message.params;
      if (response.url.includes('/api/') || response.url.includes('/register.html')) {
        events.push({
          type: 'response',
          status: response.status,
          url: response.url
        });
      }
    }
  });

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:5000/register.html' });
  await sleep(1500);

  const suffix = Date.now();
  const cnic = `7${String(suffix).slice(-12).padStart(12, '0')}`;
  const username = `agentuser${suffix}`;
  const fillResult = await evaluate(`(async () => {
    const values = {
      full_name: 'Agent Register Test',
      father_name: 'Agent Father',
      cnic: '${cnic}',
      date_of_birth: '1997-03-04',
      gender: 'Male',
      email: 'agent${suffix}@example.com',
      phone: '03001234567',
      city: 'Islamabad',
      address: 'Agent Test Address',
      username: '${username}',
      password: 'Password123',
      confirm_password: 'Password123'
    };
    for (const [id, value] of Object.entries(values)) {
      const element = document.getElementById(id);
      if (!element) return { ok: false, missing: id };
      element.focus();
      element.value = value;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }
    document.querySelector('#registerForm button[type="submit"]').click();
    await new Promise(resolve => setTimeout(resolve, 2500));
    return {
      ok: true,
      username: '${username}',
      href: location.href,
      toast: document.querySelector('.toast-message')?.textContent || '',
      errors: [...document.querySelectorAll('.form-group.error .error-message')]
        .map(node => node.textContent),
      token: Boolean(localStorage.getItem('nbms_jwt_token')),
      user: localStorage.getItem('nbms_current_user')
    };
  })()`, true);

  console.log(JSON.stringify({
    result: fillResult.result.value,
    events
  }, null, 2));
} finally {
  if (ws) ws.close();
  chrome.kill();
}
