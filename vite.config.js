import { defineConfig } from 'vite';
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { canSpeak, makeSampleAsync, writeLengths, wavSeconds, MAX_WORDS, sampleUsage, deleteSamples, keepTemp, sweepTemp, readTemp, realVoiceAsync, SPEAKERS, speaks } from './tools/voice-sample.mjs';

// Campioni personalizzati: ogni cartella in public/samples/ diventa un suono (voce/01.wav → s("voce").n(0)),
// ogni file sciolto diventa un suono col suo nome. L'elenco per Strudel si genera da solo.
const SAMPLES_DIR = join(process.cwd(), 'public', 'samples');
const AUDIO = /\.(wav|mp3|ogg|flac|m4a|aac)$/i;
const clean = n => n.replace(/[^\w-]/g, '_');
function samplesManifest() {
  const out = { _base: '/samples/' };
  if (!existsSync(SAMPLES_DIR)) return out;
  for (const name of readdirSync(SAMPLES_DIR).sort()) {
    const p = join(SAMPLES_DIR, name);
    if (statSync(p).isDirectory()) {
      const files = readdirSync(p).filter(f => AUDIO.test(f)).sort();
      if (files.length) out[clean(name)] = files.map(f => encodeURI(`${name}/${f}`));
    } else if (AUDIO.test(name)) out[clean(name.replace(AUDIO, ''))] = [encodeURI(name)];
  }
  return out;
}
const customSamples = () => ({
  name: 'coding-misk-samples',
  configureServer(server) {
    server.middlewares.use('/samples/strudel.json', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(samplesManifest()));
    });
    // every audio file under /samples/ straight from disk, a missing one a 404 (#82): Vite's own public files are a list
    // updated by its watcher, and a sample the voice helper has just written answered with the page (index.html, 200)
    // for a while, which the sampler failed to decode and kept failing for the whole session
    server.middlewares.use('/samples', (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      let rel = '';
      try { rel = decodeURIComponent((req.url || '').split('?')[0]); } catch (e) { return next(); }
      if (!AUDIO.test(rel)) return next();
      const file = join(SAMPLES_DIR, rel);
      if (!file.startsWith(SAMPLES_DIR + sep)) { res.statusCode = 403; return res.end(); }
      let st = null;
      try { st = statSync(file); } catch (e) { /* missing */ }
      if (!st || !st.isFile()) { res.statusCode = 404; res.setHeader('Content-Type', 'text/plain'); return res.end('sample not found'); }
      const ext = rel.split('.').pop().toLowerCase();
      res.setHeader('Content-Type', { wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac' }[ext] || 'application/octet-stream');
      res.setHeader('Content-Length', st.size);
      res.setHeader('Cache-Control', 'no-cache');
      if (req.method === 'HEAD') return res.end();
      res.end(readFileSync(file));
    });
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'samples/strudel.json', source: JSON.stringify(samplesManifest()) });
  },
});

// The voice helper (voice-full-controls D8), dev server only: the sample of a new or edited line, made on request with
// the same per-line function as `npm run voices` (tools/voice-sample.mjs). GET /voice/status says whether it works
// here (macOS `say` and ffmpeg); POST /voice/say { text, lang, speaker } makes public/samples/say_<lang>[_<speaker>]/
// <slug>.wav, adds its length to say_lengths.json and answers { bank, n, seconds }. One request at a time (a queue);
// at most 12 words; only from this machine. The samples folder is not a module, so a new file reloads no page.
// The speakers come from the table in tools/voice-sample.mjs (real-voices D2): a speaker asked for in a language it does
// not speak gets the default voice's sample (say_<lang>); a speaker that speaks like the default voice is not installed.
const SPEAKER_IDS = ['', ...SPEAKERS];
const voiceHelper = () => ({
  name: 'coding-misk-voice',
  apply: 'serve',
  configureServer(server) {
    let ok = null, queue = Promise.resolve();
    const local = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    const send = (res, code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
    // my-phrases (D6, D8): sample housekeeping. GET /voice/usage: every say_* bank with its files and sizes, and the
    // temporary samples; POST /voice/delete { files, protect }: deletes the named samples, never a protected language and
    // slug; POST /voice/keep { playing, add, files, protect }: the songs playing now (their temporary samples are not
    // swept), new temporary samples, samples saved later or protected (they leave the ledger). The sweep of expired
    // temporary samples runs at start and every hour; `sweep` in /voice/status counts the sweeps that deleted something,
    // so the page reads the manifest again. Every change goes through the same queue as /voice/say.
    let sweeps = 0;
    const playing = new Map();
    const playingNow = () => { const now = Date.now(); return [...playing].filter(([, at]) => now - at < 10 * 60 * 1000).map(([k]) => k); };
    const sweep = () => { queue = queue.then(() => { try { if (sweepTemp(SAMPLES_DIR, playingNow()).length) sweeps++; } catch (e) { /* the next sweep tries again */ } }); };
    sweep();
    const hourly = setInterval(sweep, 60 * 60 * 1000);
    if (server.httpServer) server.httpServer.on('close', () => clearInterval(hourly));
    const body = (req, res, fn) => {
      if (!local(req)) return send(res, 403, { error: 'local only' });
      if (req.method !== 'POST') return send(res, 405, { error: 'POST' });
      let raw = '';
      req.on('data', c => { raw += c; if (raw.length > 2e6) req.destroy(); });
      req.on('end', () => { let b = null; try { b = JSON.parse(raw); } catch (e) { return send(res, 400, { error: 'json' }); } fn(b || {}); });
    };
    const list = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
    server.middlewares.use('/voice/usage', (req, res) => {
      if (!local(req)) return send(res, 403, { error: 'local only' });
      // (voices: the system voice of each speaker per language, null where it is not installed; a speaker that does not
      // speak the language is left out of that language)
      (async () => {
        if (ok === null) ok = canSpeak();
        const voices = ok ? Object.fromEntries(await Promise.all(['it', 'en'].map(async l => [l, Object.fromEntries(await Promise.all(SPEAKER_IDS.filter(sp => !sp || speaks(l, sp)).map(async sp => [sp, await realVoiceAsync(l, sp)])))]))) : null;
        send(res, 200, { banks: sampleUsage(SAMPLES_DIR), temp: readTemp(SAMPLES_DIR), playing: playingNow(), voices });
      })().catch(e => send(res, 500, { error: String(e && e.message || e).slice(0, 200) }));
    });
    server.middlewares.use('/voice/delete', (req, res) => body(req, res, b => {
      queue = queue.then(() => { try { send(res, 200, deleteSamples(SAMPLES_DIR, list(b.files), list(b.protect))); } catch (e) { send(res, 500, { error: String(e && e.message || e).slice(0, 200) }); } });
    }));
    server.middlewares.use('/voice/keep', (req, res) => body(req, res, b => {
      const now = Date.now();
      for (const k of list(b.playing)) playing.set(k.slice(0, 80), now);
      queue = queue.then(() => {
        try { const t = keepTemp(SAMPLES_DIR, { add: Array.isArray(b.add) ? b.add : [], files: list(b.files), protect: list(b.protect) }); send(res, 200, { temp: t }); } catch (e) { send(res, 500, { error: String(e && e.message || e).slice(0, 200) }); }
      });
    }));
    server.middlewares.use('/voice/status', (req, res) => { if (!local(req)) return send(res, 403, { ok: false }); if (ok === null) ok = canSpeak(); send(res, 200, { ok, sweep: sweeps }); });
    server.middlewares.use('/voice/say', (req, res) => {
      if (!local(req)) return send(res, 403, { error: 'local only' });
      if (req.method !== 'POST') return send(res, 405, { error: 'POST' });
      let raw = '';
      req.on('data', c => { raw += c; if (raw.length > 4000) req.destroy(); });
      req.on('end', () => {
        let b = null;
        try { b = JSON.parse(raw); } catch (e) { return send(res, 400, { error: 'json' }); }
        const text = typeof b.text === 'string' ? b.text.trim().replace(/\s+/g, ' ') : '', lang = b.lang, asked = typeof b.speaker === 'string' ? b.speaker : '';
        if (!text || text.length > 160 || text.split(' ').length > MAX_WORDS) return send(res, 400, { error: 'text' });
        if (!['en', 'it'].includes(lang) || !SPEAKER_IDS.includes(asked)) return send(res, 400, { error: 'voice' });
        const speaker = speaks(lang, asked) ? asked : '';
        if (ok === null) ok = canSpeak();
        if (!ok) return send(res, 503, { error: 'no generator' });
        const t0 = Date.now();
        queue = queue.then(async () => {
          try {
            const r = await makeSampleAsync(text, lang, speaker, { root: SAMPLES_DIR });
            if (!r || r.copy) return send(res, 404, { error: 'speaker not installed' });
            writeLengths(SAMPLES_DIR, [r.file]);
            const files = readdirSync(join(SAMPLES_DIR, r.bank)).filter(f => AUDIO.test(f)).sort();
            send(res, 200, { bank: r.bank, n: files.indexOf(r.file.split(sep).pop()), seconds: wavSeconds(r.file), made: r.made, ms: Date.now() - t0 });
          } catch (e) { send(res, 500, { error: String(e && e.message || e).slice(0, 200) }); }
        });
      });
    });
  },
});

// The growth hash (growth-in-background D6): a hash of the code a growth depends on, for the growths stored in the
// browser (src/live/growth-store.js). The page imports it from `virtual:growth-hash`; in dev, a change in one of
// these folders makes it again, so a code change never serves an old growth (the page reloads with the new hash).
const GROWTH_DIRS = ['src/song', 'src/live', 'src/endless', 'styles'];
function growthHash() {
  const h = createHash('sha256'), walk = d => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else { h.update(relative(process.cwd(), p).split(sep).join('/')); h.update('\0'); h.update(readFileSync(p)); h.update('\0'); }
    }
  };
  for (const d of GROWTH_DIRS) walk(join(process.cwd(), d));
  return h.digest('hex').slice(0, 16);
}
const growthHashModule = () => {
  const ID = 'virtual:growth-hash', RID = '\0' + ID;
  let hash = null;
  return {
    name: 'coding-misk-growth-hash',
    resolveId: id => (id === ID ? RID : null),
    load(id) { if (id !== RID) return null; if (!hash) hash = growthHash(); return `export default ${JSON.stringify(hash)};`; },
    configureServer(server) {
      const dirs = GROWTH_DIRS.map(d => join(process.cwd(), d) + sep);
      const onChange = file => {
        if (!dirs.some(d => file.startsWith(d))) return;
        hash = null;
        const mod = server.moduleGraph.getModuleById(RID);
        if (mod) server.moduleGraph.invalidateModule(mod);
      };
      server.watcher.on('change', onChange); server.watcher.on('add', onChange); server.watcher.on('unlink', onChange);
    },
  };
};

// The Guide card of each tab, for its "?" button (lazy-load D3): `virtual:guide-help` is { tab: card id } of the first
// card of each tab in src/guide.js, read here in Node (the file has no imports), so the page loads the Guide's texts
// only when the Guide opens. In dev, a change of src/guide.js makes it again.
const guideHelpModule = () => {
  const ID = 'virtual:guide-help', RID = '\0' + ID, FILE = join(process.cwd(), 'src', 'guide.js');
  return {
    name: 'coding-misk-guide-help',
    resolveId: id => (id === ID ? RID : null),
    async load(id) {
      if (id !== RID) return null;
      this.addWatchFile(FILE);
      const { GUIDE } = await import(`${pathToFileURL(FILE).href}?t=${statSync(FILE).mtimeMs}`);
      const map = {};
      for (const c of GUIDE) if (c.tab && !(c.tab in map)) map[c.tab] = c.id;
      return `export default ${JSON.stringify(map)};`;
    },
    configureServer(server) {
      server.watcher.on('change', file => {
        if (file !== FILE) return;
        const mod = server.moduleGraph.getModuleById(RID);
        if (mod) server.moduleGraph.invalidateModule(mod);
      });
    },
  };
};

export default defineConfig({
  plugins: [customSamples(), growthHashModule(), guideHelpModule(), voiceHelper()],
  server: { port: 5173, open: true },
  // the fast export's hidden render page (#8); the live output's broadcast window and control room (#52)
  build: { rollupOptions: { input: { main: 'index.html', render: 'render.html', broadcast: 'broadcast.html', live: 'live.html' } } },
  // module workers keep their dynamic imports as chunks of their own (track-to-code D5: Essentia.js is downloaded only
  // when level B runs, not with the level A worker of the Decode tab)
  worker: { format: 'es' },
});
