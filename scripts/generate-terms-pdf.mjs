#!/usr/bin/env node
/**
 * Generates public/docs/TKD_Lovers_Terms_of_Service.pdf by printing the live
 * /terms-of-service page with headless Chrome. The page's print stylesheet
 * (app/globals.css, ".tos-doc") supplies the letterhead, A4 margins and page
 * numbers, so the PDF always matches the published page word for word.
 *
 * Usage (from the frontend folder):
 *   npm run build && npx next start -p 3000      # in one terminal
 *   node scripts/generate-terms-pdf.mjs [pageUrl]
 *
 * pageUrl defaults to http://localhost:3000/terms-of-service.
 * Set CHROME_PATH if Chrome/Edge is not in a standard location.
 *
 * Links to other pages of the site are written into the PDF as
 * https://www.tkdloverspak.com/... (SITE_URL) rather than the local server.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_URL = (process.env.SITE_URL || 'https://www.tkdloverspak.com').replace(/\/$/, '');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = process.argv[2] || 'http://localhost:3000/terms-of-service';
const outDir = path.join(root, 'public', 'docs');
const outFile = path.join(outDir, 'TKD_Lovers_Terms_of_Service.pdf');
const PORT = 9333;

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const chromePath = candidates.find((p) => existsSync(p));
if (!chromePath) fail('Chrome or Edge not found. Set CHROME_PATH to the browser executable.');

const res = await fetch(url).catch(() => null);
if (!res || !res.ok) fail(`Could not load ${url}. Start the site first (npx next start).`);

const profile = mkdtempSync(path.join(os.tmpdir(), 'tos-pdf-'));
const chrome = spawn(
  chromePath,
  ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' }
);

try {
  const wsUrl = await waitForTarget();
  const cdp = await connect(wsUrl);
  await cdp.send('Page.enable');
  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.navigate', { url });
  await loaded;

  // Wait for fonts/images, then point internal links at the public site.
  await cdp.send('Runtime.evaluate', {
    awaitPromise: true,
    expression: `(async () => {
      await document.fonts.ready;
      const imgs = [...document.images];
      imgs.forEach((img) => { img.loading = 'eager'; });
      const settled = Promise.all(imgs.map((img) => img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
      await Promise.race([settled, new Promise((r) => setTimeout(r, 8000))]);
      const origin = location.origin;
      for (const a of document.querySelectorAll('a[href]')) {
        if (a.getAttribute('href').startsWith('#')) continue;
        if (a.href.startsWith(origin)) a.setAttribute('href', ${JSON.stringify(SITE_URL)} + a.href.slice(origin.length));
      }
    })()`,
  });

  const { data } = await cdp.send('Page.printToPDF', {
    preferCSSPageSize: true,
    printBackground: false,
    displayHeaderFooter: false,
    generateDocumentOutline: true,
    generateTaggedPDF: true,
  });
  mkdirSync(outDir, { recursive: true });
  const buf = Buffer.from(data, 'base64');
  writeFileSync(outFile, buf);
  console.log(`Wrote ${path.relative(root, outFile)} (${Math.round(buf.length / 1024)} KB) from ${url}`);
  cdp.close();
} finally {
  chrome.kill();
  setTimeout(() => rmSync(profile, { recursive: true, force: true, maxRetries: 5 }), 500);
}

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

async function waitForTarget() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* browser still starting */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome did not start.');
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();
    const waiters = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res: ok, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else ok(msg.result);
      } else if (msg.method && waiters.has(msg.method)) {
        waiters.get(msg.method)(msg.params);
        waiters.delete(msg.method);
      }
    };
    ws.onerror = reject;
    ws.onopen = () =>
      resolve({
        send: (method, params = {}) =>
          new Promise((res, rej) => {
            pending.set(++id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          }),
        once: (method) => new Promise((r) => waiters.set(method, r)),
        close: () => ws.close(),
      });
  });
}
