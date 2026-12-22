// vocal.js — очищення вокалу (CPU, ffmpeg). Працює з Buffer, віддає Buffer (mp3).
// ENV: VOCAL_CLEAN=light|medium (увімкнути для всіх треків; без нього лише за ?clean=light|medium)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
let FF = 'ffmpeg'; try { FF = require('ffmpeg-static') || 'ffmpeg'; } catch (e) {}

const PRESETS = {
  light:  { hp: 80, nr: 10, nf: -40, ds: 0.4, lp: 18000, eq: -2 },
  medium: { hp: 90, nr: 16, nf: -45, ds: 0.6, lp: 16000, eq: -3 },
};
const mode = v => { v = String(v || '').toLowerCase(); return v === 'medium' ? 'medium' : (v === 'light' || v === '1' || v === 'on') ? 'light' : ''; };

function run(buf, preset) {
  const p = PRESETS[preset], id = crypto.randomBytes(8).toString('hex');
  const fi = path.join(os.tmpdir(), 'vc-' + id + '-in'), fo = path.join(os.tmpdir(), 'vc-' + id + '-out.mp3');
  const af = [`highpass=f=${p.hp}`, `afftdn=nr=${p.nr}:nf=${p.nf}:tn=1`, `deesser=i=${p.ds}:m=0.5:f=0.5`,
    `equalizer=f=6500:t=q:w=2:g=${p.eq}`, `lowpass=f=${p.lp}`, 'acompressor=threshold=-20dB:ratio=2:attack=10:release=120',
    'loudnorm=I=-16:TP=-1.5:LRA=11'].join(',');
  const rm = () => { fs.unlink(fi, () => {}); fs.unlink(fo, () => {}); };
  return new Promise((res, rej) => {
    fs.writeFile(fi, buf, e => {
      if (e) return rej(e);
      const ff = spawn(FF, ['-y', '-i', fi, '-vn', '-map_metadata', '-1', '-af', af, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', fo]);
      let err = ''; const tm = setTimeout(() => ff.kill('SIGKILL'), 120000);
      ff.stderr.on('data', d => { err = (err + d).slice(-400); });
      ff.on('error', x => { clearTimeout(tm); rm(); rej(x); });
      ff.on('close', code => { clearTimeout(tm);
        if (code !== 0) { rm(); return rej(new Error('ffmpeg ' + code + ' ' + err.slice(-200))); }
        fs.readFile(fo, (e2, out) => { rm(); e2 ? rej(e2) : res(out); }); });
    });
  });
}

const cache = new Map(), pend = new Map(), bad = new Map(); let chain = Promise.resolve();
function get(fid, buf, preset) {
  const k = fid + ':' + preset;
  if (cache.has(k)) { const b = cache.get(k); cache.delete(k); cache.set(k, b); return Promise.resolve(b); }
  if (bad.has(k) && Date.now() - bad.get(k) < 300000) return Promise.resolve(null);   // не мучимо ffmpeg повторно 5 хв
  if (pend.has(k)) return pend.get(k);
  const job = chain.then(() => run(buf, preset)).then(out => {
    cache.set(k, out); while (cache.size > 4) cache.delete(cache.keys().next().value); return out;
  }).catch(e => { bad.set(k, Date.now()); throw e; }).finally(() => pend.delete(k));
  chain = job.catch(() => {});      // одна обробка за раз — не вбиваємо CPU на Render
  pend.set(k, job); return job;
}
function clean(buf, preset) { const job = chain.then(() => run(buf, preset)); chain = job.catch(() => {}); return job; }
module.exports = { get, mode, clean };
