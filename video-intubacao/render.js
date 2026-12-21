// Renders index.html frame by frame and encodes to MP4 (H.264) with ffmpeg.
// Usage:
//   node render.js info                      -> duration and SRT
//   node render.js preview <outdir> t1 t2... -> PNG frames at given seconds
//   node render.js video <out.mp4> [fps] [workers]   (AUDIO=trilha.wav para incluir narração)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const SRC = process.env.SRC || 'index.html';
const HTML = 'file://' + path.join(__dirname, SRC);

async function open(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(HTML);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const srtTime = s => {
  const ms = Math.round(s * 1000);
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

async function segment(browser, out, fps, f0, f1) {
  const page = await open(browser);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = f0; i < f1; i++) {
    await page.evaluate(t => window.render(t), i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((i - f0) % 300 === 0) console.log(`${path.basename(out)}: ${i - f0}/${f1 - f0}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await page.close();
}

(async () => {
  const [mode, ...args] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await open(browser);
  const total = await page.evaluate(() => window.TOTAL);
  const caps = await page.evaluate(() => window.CAPS);

  if (mode === 'info') {
    console.log('duration', total.toFixed(1), 's');
    fs.writeFileSync(path.join(__dirname, SRC.replace(/\.html$/, '') === 'index' ? 'intubacao-narrado-1min.srt' : 'versao-completa.srt'),
      caps.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join('\n'));
  } else if (mode === 'preview') {
    const [dir, ...times] = args;
    fs.mkdirSync(dir, { recursive: true });
    for (const t of times) {
      await page.evaluate(t => window.render(t), +t);
      await page.screenshot({ path: path.join(dir, `f_${String(t).padStart(6, '0')}.png`) });
    }
  } else if (mode === 'video') {
    const out = path.resolve(args[0]);
    const fps = +(args[1] || 30), workers = +(args[2] || 4);
    const n = Math.ceil(total * fps), per = Math.ceil(n / workers);
    const tmp = out + '.parts'; fs.mkdirSync(tmp, { recursive: true });
    const parts = [];
    await Promise.all(Array.from({ length: workers }, (_, w) => {
      const p = path.join(tmp, `part${w}.mp4`); parts.push(p);
      return segment(browser, p, fps, w * per, Math.min(n, (w + 1) * per));
    }));
    fs.writeFileSync(path.join(tmp, 'list.txt'), parts.map(p => `file '${p}'`).join('\n'));
    await new Promise(r => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'),
      ...(process.env.AUDIO
        ? ['-i', path.resolve(process.env.AUDIO), '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,apad', '-ac', '2']
        : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']),
      '-shortest', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', r));
    fs.rmSync(tmp, { recursive: true });
    console.log('done', out);
  }
  await browser.close();
})();
