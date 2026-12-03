// Verifies the dist-demo-web build cannot have its seed data changed, by UI clicks or by calling
// the store API directly (window.__li / window.__lu, exposed in store.ts for debugging).
// Usage: npm run build:demo-web && node scripts/demo-readonly-check.mjs
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const ROOT = join(process.cwd(), 'dist-demo-web');
const PORT = 8973;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

// settings a buyer may legitimately change while browsing (appearance only) — excluded from the data-integrity diff
const ALLOWED_SETTINGS_DRIFT = ['mode', 'theme', 'lang', 'showWeekend'];
const DATA_COLLECTIONS = ['courses', 'work', 'tasks', 'exams', 'focus', 'slots'];
const PAGES = ['dashboard', 'courses', 'work', 'tasks', 'calendar', 'timetable', 'exams', 'focus', 'grades'];

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      let path = join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
      const body = await readFile(path);
      res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      const body = await readFile(join(ROOT, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(body);
    }
  });
  return new Promise((resolve) => server.listen(PORT, () => resolve(server)));
}

/** Snapshot of everything that must never change: the 6 data collections, plus settings minus the ones a buyer may adjust. Timer is excluded — the focus timer is allowed to run. */
async function snapshot(page) {
  return page.evaluate(({ allowed, colls }) => {
    const d = window.__li.getState();
    const out = {};
    for (const c of colls) out[c] = JSON.parse(JSON.stringify(d[c]));
    out.settings = Object.fromEntries(Object.entries(d.settings).filter(([k]) => !allowed.includes(k)));
    return out;
  }, { allowed: ALLOWED_SETTINGS_DRIFT, colls: DATA_COLLECTIONS });
}

function deepEqual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

async function clickEverythingOnPage(page) {
  // Buttons, links and role=checkbox elements that are visible and enabled — excluding the demo banner's
  // external "get the full app" link/dismiss, which are expected to work and aren't data controls.
  const handles = await page.$$('button:visible, [role="checkbox"]:visible, a[href]:visible:not([target="_blank"])');
  for (const h of handles) {
    try {
      const text = (await h.innerText().catch(() => '')) || '';
      if (/get the full app/i.test(text)) continue;
      await h.click({ timeout: 800, trial: false }).catch(() => {});
    } catch { /* overlay, detached, etc — fine, keep going */ }
  }
  // Try Enter in every visible text/number/date input (quick-add bars use Enter-to-submit)
  const inputs = await page.$$('input[type="text"]:visible, input:not([type]):visible, input[type="number"]:visible, input[type="date"]:visible');
  for (const inp of inputs) {
    try { await inp.fill('readonly-check-probe', { timeout: 500 }); await inp.press('Enter', { timeout: 500 }); } catch { /* ignore */ }
  }
  // Common keyboard shortcuts
  await page.keyboard.press('Control+k').catch(() => {});
  await page.keyboard.press('Escape').catch(() => {});
}

async function tryDirectApiAbuse(page) {
  return page.evaluate(() => {
    const s = window.__li.getState();
    const before = JSON.stringify({ courses: s.courses, work: s.work, tasks: s.tasks, exams: s.exams, focus: s.focus, slots: s.slots });
    s.upsert('tasks', { title: 'HACKED', date: '', courseId: '', priority: 'high', done: false });
    s.upsert('courses', { name: 'HACKED', code: 'X', credits: 1, hue: 0, instructor: '', room: '', target: 100 });
    if (s.courses[0]) s.remove('courses', s.courses[0].id);
    s.resetAll();
    s.replaceAll({ v: 1, courses: [], work: [], tasks: [], exams: [], focus: [], slots: [], settings: s.settings, timer: s.timer, welcomed: true });
    s.setSettings({ name: 'HACKED', maxHours: 99 });
    const after = JSON.stringify({ courses: window.__li.getState().courses, work: window.__li.getState().work, tasks: window.__li.getState().tasks, exams: window.__li.getState().exams, focus: window.__li.getState().focus, slots: window.__li.getState().slots });
    return { before, after, nameAfter: window.__li.getState().settings.name, maxHoursAfter: window.__li.getState().settings.maxHours };
  });
}

async function main() {
  const server = await startServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const failures = [];

  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__li && window.__li.getState().ready, { timeout: 10000 });

  const seed = await snapshot(page);

  // 1) Direct store API abuse — the strongest test of the store guard itself.
  const abuse = await tryDirectApiAbuse(page);
  if (abuse.before !== abuse.after) failures.push('Direct store API calls (upsert/remove/resetAll/replaceAll) changed data collections.');
  if (abuse.nameAfter === 'HACKED') failures.push('setSettings() let a disallowed field (name) through in read-only mode.');
  if (abuse.maxHoursAfter === 99) failures.push('setSettings() let a disallowed field (maxHours) through in read-only mode.');

  // 2) UI walk — click everything clickable on every page, try quick-add Enter, try shortcuts.
  for (const p of PAGES) {
    await page.evaluate((page_) => { location.hash = page_; }, p);
    await page.waitForTimeout(150);
    await clickEverythingOnPage(page);
  }

  const after = await snapshot(page);
  if (!deepEqual(seed, after)) {
    failures.push('Seed data snapshot changed after the UI walk.');
    console.error('--- seed ---\n', JSON.stringify(seed, null, 2).slice(0, 2000));
    console.error('--- after ---\n', JSON.stringify(after, null, 2).slice(0, 2000));
  }

  await browser.close();
  server.close();

  if (failures.length) {
    console.error('FAIL: demo-readonly-check\n' + failures.map((f) => ' - ' + f).join('\n'));
    process.exit(1);
  }
  console.log('PASS: demo-readonly-check — seed data untouched across every page, by UI and by direct store calls.');
}

main().catch((e) => { console.error(e); process.exit(1); });
