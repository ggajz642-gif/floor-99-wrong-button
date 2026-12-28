import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium, type Page } from 'playwright';

const DIST_DIR = join(process.cwd(), 'dist');
const VERIFY_DIR = join(process.cwd(), '.verify');
const MAX_DIST_BYTES = 5 * 1024 * 1024;
const CONTACT_FRAME_COUNT = 12;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
};

function measureDirectoryBytes(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      total += measureDirectoryBytes(fullPath);
    } else {
      total += stats.size;
    }
  }
  return total;
}

function startStaticServer(): Promise<{ url: string; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = createServer((req: IncomingMessage, res: ServerResponse) => {
      const rawUrl = (req.url ?? '/').split('?')[0] ?? '/';
      const relPath = rawUrl === '/' ? 'index.html' : rawUrl.replace(/^\/+/, '');
      const safePath = normalize(join(DIST_DIR, relPath));

      if (
        !safePath.startsWith(DIST_DIR) ||
        !existsSync(safePath) ||
        statSync(safePath).isDirectory()
      ) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }

      const ext = extname(safePath).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
      res.end(readFileSync(safePath));
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        reject(new Error('Failed to bind local verification server.'));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${address.port}/`,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            server.close((err) => (err ? closeReject(err) : closeResolve()));
          }),
      });
    });
  });
}

function resolveExecutablePath(): string | undefined {
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) {
    return undefined;
  }
  const systemCandidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const candidate of systemCandidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

async function waitForReadyCanvas(page: Page): Promise<void> {
  await page.waitForSelector('#game-canvas', { state: 'visible', timeout: 10000 });
  await page.waitForFunction(
    () => {
      const canvas = document.getElementById('game-canvas');
      if (!(canvas instanceof HTMLCanvasElement) || canvas.width === 0 || canvas.height === 0) {
        return false;
      }
      const hasSplash = Array.from(document.body.children).some(
        (el) =>
          el.id !== 'app' && el.tagName !== 'SCRIPT' && el.getAttribute('data-game-ui') !== '1',
      );
      return !hasSplash;
    },
    undefined,
    { timeout: 10000 },
  );
  await page.waitForTimeout(300);
}

async function buildContactSheet(page: Page, frames: string[]): Promise<Buffer> {
  const dataUrl = await page.evaluate(async (encodedFrames: string[]) => {
    const cols = 4;
    const rows = 3;
    const cellW = 320;
    const cellH = 180;
    const pad = 8;
    const sheet = document.createElement('canvas');
    sheet.width = cols * cellW + (cols + 1) * pad;
    sheet.height = rows * cellH + (rows + 1) * pad;
    const ctx = sheet.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to create contact sheet 2D context.');
    }

    ctx.fillStyle = '#141c20';
    ctx.fillRect(0, 0, sheet.width, sheet.height);

    for (let i = 0; i < encodedFrames.length; i += 1) {
      const b64 = encodedFrames[i];
      if (!b64) {
        continue;
      }
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error(`Failed to load contact frame ${i}`));
      });
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = pad + col * (cellW + pad);
      const y = pad + row * (cellH + pad);
      ctx.drawImage(img, x, y, cellW, cellH);
      ctx.fillStyle = 'rgba(20, 28, 32, 0.78)';
      ctx.fillRect(x + 6, y + 6, 46, 20);
      ctx.fillStyle = '#f8e6a0';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`F${String(i + 1).padStart(2, '0')}`, x + 14, y + 20);
    }

    return sheet.toDataURL('image/png');
  }, frames);

  const prefix = 'data:image/png;base64,';
  if (!dataUrl.startsWith(prefix)) {
    throw new Error('Unexpected contact sheet data URL format.');
  }
  return Buffer.from(dataUrl.slice(prefix.length), 'base64');
}

async function main(): Promise<void> {
  if (!existsSync(DIST_DIR)) {
    throw new Error('dist/ does not exist. Run npm run build first.');
  }

  for (const required of ['index.html', 'playgama-bridge.js', 'playgama-bridge-config.json']) {
    if (!existsSync(join(DIST_DIR, required))) {
      throw new Error(`Missing required Playgama file in dist/: ${required}`);
    }
  }

  const distBytes = measureDirectoryBytes(DIST_DIR);
  const distMb = (distBytes / (1024 * 1024)).toFixed(2);
  console.log(`Bundle size: ${distBytes} bytes (${distMb} MB / 5.00 MB max)`);
  if (distBytes >= MAX_DIST_BYTES) {
    throw new Error(`dist/ exceeds 5 MB limit: ${distBytes} bytes`);
  }

  mkdirSync(VERIFY_DIR, { recursive: true });
  const server = await startStaticServer();
  const executablePath = resolveExecutablePath();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const errors: string[] = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().endsWith('favicon.ico')) {
        errors.push(`http ${res.status()}: ${res.url()}`);
      }
    });
    page.on('request', (req) => {
      const reqUrl = req.url();
      if (
        !reqUrl.startsWith(server.url) &&
        !reqUrl.startsWith('data:') &&
        !reqUrl.startsWith('blob:')
      ) {
        errors.push(`external request blocked: ${reqUrl}`);
      }
    });

    await page.goto(server.url, { waitUntil: 'networkidle' });
    await waitForReadyCanvas(page);
    await page.screenshot({ path: join(VERIFY_DIR, 'desktop.png') });

    const contactFrames: string[] = [];
    for (let i = 0; i < CONTACT_FRAME_COUNT; i += 1) {
      const buf = await page.screenshot();
      contactFrames.push(buf.toString('base64'));
      await page.waitForTimeout(280);
    }

    const sheetBuf = await buildContactSheet(page, contactFrames);
    const { writeFileSync } = await import('node:fs');
    writeFileSync(join(VERIFY_DIR, 'contact-sheet.png'), sheetBuf);

    const checkHudOverlaps = async (label: string): Promise<void> => {
      const overlap = await page.evaluate(() => {
        const items = Array.from(document.querySelectorAll('[data-hud-item]'))
          .filter((el) => {
            const style = window.getComputedStyle(el);
            return style.display !== 'none' && style.visibility !== 'hidden';
          })
          .map((el) => ({
            name: el.getAttribute('data-hud-item') ?? 'item',
            rect: el.getBoundingClientRect(),
          }));
        for (let i = 0; i < items.length; i += 1) {
          for (let j = i + 1; j < items.length; j += 1) {
            const a = items[i];
            const b = items[j];
            if (!a || !b) continue;
            const overlapsX = a.rect.left < b.rect.right && a.rect.right > b.rect.left;
            const overlapsY = a.rect.top < b.rect.bottom && a.rect.bottom > b.rect.top;
            if (overlapsX && overlapsY) {
              return `${a.name} overlaps ${b.name}`;
            }
          }
        }
        return null;
      });
      if (overlap) {
        errors.push(`HUD overlap (${label}): ${overlap}`);
      }
    };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await checkHudOverlaps('mobile-portrait');
    await page.screenshot({ path: join(VERIFY_DIR, 'mobile-portrait.png') });

    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(250);
    await checkHudOverlaps('mobile-landscape');
    await page.screenshot({ path: join(VERIFY_DIR, 'mobile-landscape.png') });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${server.url}?shorts=1&debug=1`, { waitUntil: 'networkidle' });
    await waitForReadyCanvas(page);
    const shortsCheck = await page.evaluate(() => {
      const canvas = document.getElementById('game-canvas');
      if (!(canvas instanceof HTMLCanvasElement)) return 'missing canvas';
      const rect = canvas.getBoundingClientRect();
      const ratio = rect.width / Math.max(1, rect.height);
      const expected = 9 / 16;
      if (Math.abs(ratio - expected) > 0.04) {
        return `unexpected shorts aspect ratio ${ratio.toFixed(3)}`;
      }
      const mute = document.querySelector('[data-hud-item="mute"]');
      const skins = document.querySelector('[data-hud-item="skins"]');
      if (mute && window.getComputedStyle(mute).display !== 'none') return 'mute visible in shorts';
      if (skins && window.getComputedStyle(skins).display !== 'none') {
        return 'skins visible in shorts';
      }
      return null;
    });
    if (shortsCheck) {
      errors.push(`shorts mode check failed: ${shortsCheck}`);
    }
    await page.screenshot({ path: join(VERIFY_DIR, 'shorts-9x16.png') });

    await context.close();
  } finally {
    await browser.close();
    await server.close();
  }

  if (errors.length > 0) {
    console.error(`Visual QA failed with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('Visual QA passed: 0 errors, bundle < 5 MB, 4 screenshots saved in .verify/.');
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
