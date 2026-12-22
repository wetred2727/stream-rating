// vocal.js — очищення вокалу.
//  режими light/medium  : фільтри на весь трек (CPU, ffmpeg)
//  режими vlight/vmedium: ТІЛЬКИ ГОЛОС — Demucs на Replicate (GPU) відділяє вокал,
//                         чиститься лише він, і зводиться назад з незайманою музикою.
//                         Потрібен ENV REPLICATE_API_TOKEN (~$0.013 за трек).
// ENV: VOCAL_CLEAN=light|medium|vlight|vmedium (авто для всіх треків із Telegram)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
let FF = 'ffmpeg'; try { FF = require('ffmpeg-static') || 'ffmpeg'; } catch (e) {}
const TOK = () => process.env.REPLICATE_API_TOKEN || '';
const VER = '25a173108cff36ef9f80f854c162d01df9e6528be175794b81158fa03836d953'; // cjwbw/demucs
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PRESETS = {
  light:  { hp: 80, nr: 10, nf: -40, ds: 0.4, lp: 18000, eq: -2 },
  medium: { hp: 90, nr: 16, nf: -45, ds: 0.6, lp: 16000, eq: -3 },
};
const mode = v => { v = String(v || '').toLowerCase();
  return v === 'medium' ? 'medium' : v === 'vmedium' ? 'vmedium' : (v === 'vlight' || v === 'voice') ? 'vlight'
    : v === 'vnat' ? 'vnat' : v === 'vfull' ? 'vfull' : v === 'afull' ? 'afull' : v === 'aplus' ? 'aplus' : v === 'asoft' ? 'asoft'
    : (v === 'light' || v === '1' || v === 'on') ? 'light' : ''; };
const chainOf = p => [`highpass=f=${p.hp}`, `afftdn=nr=${p.nr}:nf=${p.nf}:tn=1`, `deesser=i=${p.ds}:m=0.5:f=0.5`,
  `equalizer=f=6500:t=q:w=2:g=${p.eq}`, `lowpass=f=${p.lp}`, 'acompressor=threshold=-20dB:ratio=2:attack=10:release=120'].join(',');
const LOUD = 'loudnorm=I=-16:TP=-1.5:LRA=11';

function ff(args, ms = 120000) {
  return new Promise((res, rej) => {
    const c = spawn(FF, args); let err = ''; const t = setTimeout(() => c.kill('SIGKILL'), ms);
    c.stderr.on('data', d => { err = (err + d).slice(-400); });
    c.on('error', x => { clearTimeout(t); rej(x); });
    c.on('close', code => { clearTimeout(t); code === 0 ? res() : rej(new Error('ffmpeg ' + code + ' ' + err.slice(-200))); });
  });
}
const OUT = ['-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k'];
async function withTmp(files, fn) {   // files: {name: Buffer}; повертає fn(paths, outPath) -> Buffer mp3
  const id = crypto.randomBytes(8).toString('hex'), paths = {}, out = path.join(os.tmpdir(), 'vc-' + id + '-out.mp3');
  try {
    for (const k in files) { paths[k] = path.join(os.tmpdir(), 'vc-' + id + '-' + k); await fs.promises.writeFile(paths[k], files[k]); }
    await fn(paths, out); return await fs.promises.readFile(out);
  } finally { Object.values(paths).concat(out).forEach(f => fs.unlink(f, () => {})); }
}

// --- режим по всьому треку
const runAll = (buf, preset) => withTmp({ in: buf }, (p, out) =>
  ff(['-y', '-i', p.in, '-vn', '-map_metadata', '-1', '-af', chainOf(PRESETS[preset]) + ',' + LOUD, ...OUT, out]));

// --- режим «тільки голос»
async function upload(buf) {
  try {
    const fd = new FormData(); fd.append('content', new Blob([buf], { type: 'audio/mpeg' }), 'track.mp3');
    const r = await fetch('https://api.replicate.com/v1/files', { method: 'POST', headers: { authorization: 'Bearer ' + TOK() }, body: fd, signal: AbortSignal.timeout(60000) });
    const j = await r.json().catch(() => ({})), u = j && j.urls && j.urls.get;
    if (r.ok && u) return u;
  } catch (e) {}
  return 'data:application/octet-stream;base64,' + buf.toString('base64');   // запасний варіант
}
const dl = async u => Buffer.from(await (await fetch(u, { signal: AbortSignal.timeout(90000) })).arrayBuffer());
async function predict(version, input) {
  if (!TOK()) { const e = new Error('NOTOKEN'); e.code = 'NOTOKEN'; throw e; }
  const H = { authorization: 'Bearer ' + TOK() };
  let r = await fetch('https://api.replicate.com/v1/predictions', { method: 'POST', signal: AbortSignal.timeout(90000),
    headers: { ...H, 'content-type': 'application/json', Prefer: 'wait=60' }, body: JSON.stringify({ version, input }) });
  let j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('replicate ' + r.status + ' ' + JSON.stringify(j).slice(0, 150));
  const t0 = Date.now();
  while (j.status !== 'succeeded') {
    if (j.status === 'failed' || j.status === 'canceled') throw new Error('replicate ' + j.status + ' ' + String(j.error || '').slice(0, 100));
    if (Date.now() - t0 > 300000 || !(j.urls && j.urls.get)) throw new Error('replicate timeout');
    await sleep(2500); j = await (await fetch(j.urls.get, { headers: H, signal: AbortSignal.timeout(30000) })).json();
  }
  return j.output;
}
async function separate(buf) {
  const audio = await upload(buf);
  const o = (await predict(VER, { audio, model_name: 'htdemucs', output_format: 'mp3', mp3_bitrate: 320 })) || {}, get = dl;
  if (typeof o.vocals !== 'string') throw new Error('replicate: немає вокалу у відповіді');
  const rest = []; for (const k of ['drums', 'bass', 'other', 'guitar', 'piano']) if (typeof o[k] === 'string') rest.push(await get(o[k]));
  return { vocals: await get(o.vocals), rest };
}
// resemble-enhance (нейро-відновлення голосу). Навчений на мовленні, тому в режимі vnat підмішуємо оригінал.
const ENH = '93266a7e7f5805fb79bcf213b1a4e0ef2e45aff3c06eefd96c59e850c87fd6a2'; // resemble-ai/resemble-enhance
// Apollo (відновлення музики/вокалу від артефактів кодеків) через безкоштовний Space на Hugging Face (ZeroGPU).
// ENV (необов'язково): HF_TOKEN — більша черга/квота; APOLLO_URL — свій Space; APOLLO_MODEL=apollo_vocal|apollo_vocal2|apollo_uni; ENHANCER=resemble — повернути resemble-enhance (для мовлення)
async function apollo(vocals, mdl) {
  const base = (process.env.APOLLO_URL || 'https://patriotyk-apollo.hf.space').replace(/\/$/, ''), model = mdl || process.env.APOLLO_MODEL || 'apollo_vocal';
  const H = process.env.HF_TOKEN ? { authorization: 'Bearer ' + process.env.HF_TOKEN } : {};
  const fd = new FormData(); fd.append('files', new Blob([vocals], { type: 'audio/mpeg' }), 'vocals.mp3');
  const up = await fetch(base + '/gradio_api/upload', { method: 'POST', headers: H, body: fd, signal: AbortSignal.timeout(90000) });
  const upj = await up.json().catch(() => null);
  if (!up.ok || !Array.isArray(upj) || !upj[0]) throw new Error('apollo upload ' + up.status);
  const cr = await fetch(base + '/gradio_api/call/predict', { method: 'POST', signal: AbortSignal.timeout(60000),
    headers: { ...H, 'content-type': 'application/json' },
    body: JSON.stringify({ data: [model, { path: upj[0], meta: { _type: 'gradio.FileData' } }] }) });
  const cj = await cr.json().catch(() => ({}));
  if (!cr.ok || !cj.event_id) throw new Error('apollo call ' + cr.status);
  const txt = await (await fetch(base + '/gradio_api/call/predict/' + cj.event_id, { headers: H, signal: AbortSignal.timeout(300000) })).text();
  const m = /event: complete\s*\ndata: (.*)/.exec(txt);
  if (!m) throw new Error('apollo: ' + (/event: error\s*\ndata: (.*)/.exec(txt) || [, 'немає результату'])[1].slice(0, 120));
  const f = (JSON.parse(m[1]) || [])[0];
  if (!f || !(f.url || f.path)) throw new Error('apollo: порожня відповідь');
  return dl(f.url || base + '/gradio_api/file=' + f.path);
}
async function enhance(vocals) {
  const out = await predict(ENH, { input_audio: await upload(vocals), denoise_flag: true, solver: 'Midpoint', number_function_evaluations: 64, prior_temperature: 0.5 });
  const list = (Array.isArray(out) ? out : [out]).filter(x => typeof x === 'string');
  if (!list.length) throw new Error('enhance: порожня відповідь');
  return dl(list[list.length - 1]);
}
const VCHAIN = 'highpass=f=80,deesser=i=0.4:m=0.5:f=0.5,acompressor=threshold=-20dB:ratio=2:attack=10:release=120';
async function mixVoice(st, preset) {
  const nat = preset === 'vnat' || preset === 'vfull', p = PRESETS[preset === 'vmedium' ? 'medium' : 'light'];
  const bufs = [st.vocals]; if (nat) bufs.push(st.enh); st.rest.forEach(b => bufs.push(b));
  const files = {}, args = ['-y']; bufs.forEach((b, i) => { files['i' + i] = b; args.push('-i', '@i' + i); });
  const nv = nat ? 2 : 1, n = bufs.length - nv; let fc = '';
  if (nat) fc += preset === 'vfull' ? `[1:a]${VCHAIN}[v];` : `[0:a][1:a]amix=inputs=2:weights='0.3 0.7':normalize=0:duration=longest,${VCHAIN}[v];`;
  else fc += `[0:a]${chainOf(p)}[v];`;
  if (n === 0) fc += `[v]${LOUD}`;
  else {
    fc += (n === 1 ? `[${nv}:a]anull[m];` : Array.from({ length: n }, (_, i) => `[${nv + i}:a]`).join('') + `amix=inputs=${n}:normalize=0:duration=longest[m];`);
    fc += `[v][m]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95,${LOUD}`;
  }
  return withTmp(files, (paths, out) => ff([...args.map(a => a[0] === '@' ? paths[a.slice(1)] : a), '-filter_complex', fc, '-vn', '-map_metadata', '-1', ...OUT, out]));
}

let chain = Promise.resolve();
const enqueue = fn => { const j = chain.then(fn); chain = j.catch(() => {}); return j; };   // ffmpeg по одному — не вбиваємо CPU
async function proc(buf, preset) {
  if (preset === 'aplus' || preset === 'asoft') {   // Apollo, потім фільтри
    const w = await apollo(buf, process.env.APOLLO_FULL_MODEL || 'apollo_uni');
    return enqueue(() => runAll(w, preset === 'aplus' ? 'medium' : 'light'));
  }
  if (preset === 'afull') {   // весь трек через Apollo, безкоштовно, без Demucs
    const w = await apollo(buf, process.env.APOLLO_FULL_MODEL || 'apollo_uni');
    return enqueue(() => withTmp({ in: w }, (p, out) => ff(['-y', '-i', p.in, '-vn', '-map_metadata', '-1', ...OUT, out])));
  }
  if (preset[0] === 'v') { const st = await separate(buf); if (preset === 'vnat' || preset === 'vfull') st.enh = await (process.env.ENHANCER === 'resemble' ? enhance : apollo)(st.vocals); return enqueue(() => mixVoice(st, preset)); }
  return enqueue(() => runAll(buf, preset));
}

const cache = new Map(), pend = new Map(), bad = new Map();
function get(fid, buf, preset) {
  const k = fid + ':' + preset;
  if (cache.has(k)) { const b = cache.get(k); cache.delete(k); cache.set(k, b); return Promise.resolve(b); }
  if (bad.has(k) && Date.now() - bad.get(k) < 300000) return Promise.resolve(null);
  if (pend.has(k)) return pend.get(k);
  const job = proc(buf, preset).then(out => { cache.set(k, out); while (cache.size > 4) cache.delete(cache.keys().next().value); return out; })
    .catch(e => { bad.set(k, Date.now()); throw e; }).finally(() => pend.delete(k));
  pend.set(k, job); return job;
}
const clean = (buf, preset) => proc(buf, mode(preset) || 'light');
module.exports = { get, mode, clean, _mixVoice: mixVoice };
