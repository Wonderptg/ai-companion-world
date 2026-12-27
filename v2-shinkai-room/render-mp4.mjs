#!/usr/bin/env node
/**
 * Headless 1920x1080 30fps MP4 renderer + 9-frame QA still exporter for V2 Shinkai Room Film.
 * Streams raw PNG frames directly into ffmpeg H.264 + AAC 192k stereo with zero disk temp bloat.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire('/Users/wonder/Documents/ChatGPT/dsh学习/claw-learning-platform-prod-align/services/learning-backend/package.json');
const { chromium } = require('playwright');

const BRAIN = '/Users/wonder/.gemini/antigravity/brain/01c3f263-6faf-40e6-808b-dc6d513dcf86';
const BASE = path.join(BRAIN, 'scratch/shinkai-room-v2');
const OUT_MP4 = path.join(BRAIN, 'shinkai_room_v2_seated.mp4');
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const QA_ONLY = process.argv.includes('--qa-only');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wav': 'audio/wav',
  '.js': 'application/javascript',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      if (cleanUrl === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      const filePath = path.join(BASE, decodeURIComponent(cleanUrl === '/' ? '/film.html' : cleanUrl));
      if (!filePath.startsWith(BASE) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const stat = fs.statSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function main() {
  const timeline = JSON.parse(fs.readFileSync(path.join(BASE, 'timeline.json'), 'utf8'));
  const b = timeline.beats;
  const totalSec = timeline.totalSec;
  const fps = 30;
  const totalFrames = Math.ceil(totalSec * fps);

  const { server, port } = await startServer();
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-gpu-sandbox',
      '--use-gl=angle',
      '--use-angle=metal',
      '--enable-unsafe-swiftshader',
      '--window-size=1920,1080',
    ],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('[PAGEERROR]', e));
    page.on('console', (m) => { if (m.type() === 'error') console.error('[CONSOLE ERROR]', m.text()); });

    await page.goto(`http://127.0.0.1:${port}/film.html?render=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.__FILM_READY__ === true || window.__FILM_ERROR__, { timeout: 30000 });
    const err = await page.evaluate(() => window.__FILM_ERROR__ || null);
    if (err) throw new Error('Film init error: ' + err);

    // 1. Always capture 10 keyframe QA stills spanning every beat!
    const mid = (pair, frac = 0.5) => pair[0] + (pair[1] - pair[0]) * frac;
    const qaPoints = [
      ['qa_01_read_greet', b.greet[0] + 0.9],
      ['qa_02_sip_tea', mid(b.sipTea, 0.5)],
      ['qa_03_lean_in', b.leanIn[0] + 1.8],
      ['qa_04_standup_mid', mid(b.standUp, 0.52)],
      ['qa_05_walk_away', mid(b.walkAway, 0.52)],
      ['qa_06_door_peek', b.doorPeek[0] + 1.4],
      ['qa_07_enter_noren', b.enterDoor[0] + 0.55],
      ['qa_08_reveal_twirl', b.reveal[0] + 1.2],
      ['qa_09_sitdown_mid', mid(b.sitDown, 0.52)],
      ['qa_10_seated_B_finale', b.endingSeated[0] + 2.4],
    ];

    for (const [name, sec] of qaPoints) {
      await page.evaluate((t) => window.renderAt(t), sec);
      const outPath = path.join(BASE, `${name}.png`);
      await page.screenshot({ path: outPath, type: 'png' });
      console.log(`Captured ${name}.png @ t=${sec.toFixed(2)}s`);
    }

    if (QA_ONLY) {
      console.log('QA-only mode done.');
      return;
    }

    // 2. Render full 1920x1080 30fps H.264 MP4 with master_audio.wav
    const ff = spawn(FFMPEG, [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(fps),
      '-i', 'pipe:0',
      '-i', path.join(BASE, 'master_audio.wav'),
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-ac', '2',
      '-movflags', '+faststart',
      '-shortest',
      OUT_MP4,
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    const t0 = Date.now();
    for (let f = 0; f < totalFrames; f++) {
      const sec = f / fps;
      await page.evaluate((t) => window.renderAt(t), sec);
      const buf = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }
      if (f % 150 === 0 || f === totalFrames - 1) {
        const el = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`Rendered frame ${f + 1}/${totalFrames} (${((f + 1) / totalFrames * 100).toFixed(1)}%) in ${el}s`);
      }
    }
    ff.stdin.end();

    const code = await new Promise((resolve) => ff.on('close', resolve));
    if (code !== 0) {
      throw new Error(`ffmpeg exited ${code}:\n${ffErr.slice(-1000)}`);
    }
    console.log(`SUCCESS! Saved ${OUT_MP4} (${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
