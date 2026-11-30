import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '../capture/tools/node_modules/playwright/index.mjs';

const asset = name => fileURLToPath(new URL('../public/brand/' + name, import.meta.url));
const brave = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
const executablePath = process.env.TACIVORA_RENDER_BROWSER || (existsSync(brave) ? brave : undefined);
const fps = 30;
const duration = 15;
const mobile = process.argv.includes('--mobile');
const suffix = mobile ? '-mobile' : '';
const browser = await chromium.launch({ executablePath, headless: true });
let encoder;

try {
  const page = await browser.newPage({ viewport: { width: mobile ? 560 : 768, height: 640 }, deviceScaleFactor: 1.5 });
  await page.goto(new URL('./handover.html', import.meta.url).href);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.seek(3.08));
  const still = await page.screenshot({ type: 'jpeg', quality: 90 });
  const poster = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-i', 'pipe:0', '-frames:v', '1', '-quality', '88', asset('handover-poster' + suffix + '.webp')], {
    stdio: ['pipe', 'ignore', 'inherit']
  });
  const posterComplete = once(poster, 'close');
  poster.stdin.end(still);
  if ((await posterComplete)[0] !== 0) throw new Error('Could not encode the poster.');

  encoder = spawn('ffmpeg', [
    '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'mjpeg', '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    asset('handover-walkthrough' + suffix + '.mp4')
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  const complete = once(encoder, 'close');
  for (let frame = 0; frame < duration * fps; frame++) {
    await page.evaluate(time => window.seek(time), frame / fps);
    const jpeg = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!encoder.stdin.write(jpeg)) await once(encoder.stdin, 'drain');
  }
  encoder.stdin.end();
  if ((await complete)[0] !== 0) throw new Error('Could not encode the walkthrough.');
  console.log('Rendered a 15-second MP4 and a poster.');
} finally {
  if (encoder?.exitCode === null) encoder.kill();
  await browser.close();
}
