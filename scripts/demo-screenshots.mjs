import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const ROOT = join(process.cwd(), 'dist-demo-web');
const PORT = 8974;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const OUT = join(process.cwd(), 'scripts', 'shots');
await mkdir(OUT, { recursive: true });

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

const server = await startServer();
const browser = await chromium.launch();

async function shot(name, { width, dark, page: pageName, action }) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__li && window.__li.getState().ready);
  if (dark) await page.evaluate(() => window.__li.getState().setSettings({ mode: 'dark' }));
  if (pageName) await page.evaluate((p) => { location.hash = p; }, pageName);
  await page.waitForTimeout(300);
  if (action) await action(page);
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: false });
  await page.close();
}

await shot('dashboard-light-1440', { width: 1440, dark: false, page: 'dashboard' });
await shot('dashboard-dark-1440', { width: 1440, dark: true, page: 'dashboard' });
await shot('dashboard-light-390', { width: 390, dark: false, page: 'dashboard' });
await shot('work-light-1440', { width: 1440, dark: false, page: 'work' });
await shot('grades-light-1440', { width: 1440, dark: false, page: 'grades' });
await shot('grades-dark-1440', { width: 1440, dark: true, page: 'grades' });
await shot('settings-light-1440', { width: 1440, dark: false, page: 'dashboard', action: async (page) => { await page.evaluate(() => window.__lu.getState().setSettings(true)); await page.waitForTimeout(200); } });
await shot('readonly-toast-light-1440', { width: 1440, dark: false, page: 'tasks', action: async (page) => {
  await page.evaluate(() => window.__li.getState().upsert('tasks', { title: 'x', date: '', courseId: '', priority: 'normal', done: false }));
  await page.waitForTimeout(200);
} });

await browser.close();
server.close();
console.log('screenshots written to scripts/shots');
