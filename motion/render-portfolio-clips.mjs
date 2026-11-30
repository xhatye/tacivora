import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from '../capture/tools/node_modules/playwright/index.mjs';

const asset = (clip, extension) => fileURLToPath(new URL('../public/brand/portfolio-'+clip+extension, import.meta.url));
const brave = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
const executablePath = process.env.TACIVORA_RENDER_BROWSER || (existsSync(brave) ? brave : undefined);
const fps = 24;
const duration = 8;
const browser = await chromium.launch({executablePath,headless:true});

async function encode(args, writeFrames) {
  const encoder = spawn('ffmpeg', ['-loglevel','error','-y',...args], {stdio:['pipe','ignore','inherit']});
  const finished = once(encoder,'close');
  encoder.stdin.on('error', () => {});
  try {
    await writeFrames(async frame => {
      if (!encoder.stdin.write(frame)) {
        await Promise.race([
          once(encoder.stdin,'drain'),
          finished.then(([code]) => {throw new Error('FFmpeg stopped during recording ('+code+').');}),
        ]);
      }
    });
    encoder.stdin.end();
    if ((await finished)[0] !== 0) throw new Error('FFmpeg could not encode this clip.');
  } finally {
    if (encoder.exitCode === null) encoder.kill();
  }
}

async function render(clip) {
  const page = await browser.newPage({viewport:{width:480,height:300},deviceScaleFactor:1.5});
  try {
    await page.goto(new URL('./portfolio-clips.html', import.meta.url).href);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(name => window.setup(name), clip);

    await page.evaluate(() => window.seek(7, true));
    const still = await page.screenshot({type:'png'});
    await encode(['-i','pipe:0','-frames:v','1','-c:v','libwebp','-quality','88',asset(clip,'.webp')],
      write => write(still));

    await encode([
      '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an',
      '-threads','2','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',asset(clip,'.mp4'),
    ], async write => {
      for (let frame = 0; frame < duration * fps; frame++) {
        await page.evaluate(time => window.seek(time), frame / fps);
        await write(await page.screenshot({type:'jpeg',quality:94}));
      }
    });
    console.log('Rendered '+clip+' (8 s, 720×450) and WebP poster.');
  } finally {
    await page.close();
  }
}

try {
  await Promise.all(['import','readiness','cover'].map(render));
} finally {
  await browser.close();
}
