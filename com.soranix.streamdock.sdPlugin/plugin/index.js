/* __SRX_NODE20_WS_POLYFILL__ */
if (typeof globalThis.WebSocket !== 'function') {
  const _http = require('http');
  const _crypto = require('crypto');
  const _EventEmitter = require('events');

  function _encodeFrame(data, opcode) {
    const payload = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
    const mask = _crypto.randomBytes(4);
    let header;
    if (payload.length < 126) {
      header = Buffer.alloc(2);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | payload.length;
    } else if (payload.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(payload.length), 2);
    }
    const masked = Buffer.alloc(payload.length);
    for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i & 3];
    return Buffer.concat([header, mask, masked]);
  }

  class MiniWebSocket extends _EventEmitter {
    constructor(url) {
      super();
      this.readyState = 0;
      const u = new URL(url);
      const key = _crypto.randomBytes(16).toString('base64');
      const req = _http.request({
        hostname: u.hostname,
        port: u.port || 80,
        path: u.pathname + u.search,
        headers: {
          Connection: 'Upgrade',
          Upgrade: 'websocket',
          'Sec-WebSocket-Key': key,
          'Sec-WebSocket-Version': '13'
        }
      });
      req.on('upgrade', (res, socket, head) => {
        this._socket = socket;
        this.readyState = 1;
        let buf = head && head.length ? Buffer.from(head) : Buffer.alloc(0);
        let frag = [];
        socket.on('data', chunk => {
          buf = Buffer.concat([buf, chunk]);
          while (buf.length >= 2) {
            const b0 = buf[0];
            const b1 = buf[1];
            const fin = (b0 & 0x80) !== 0;
            const op = b0 & 0x0f;
            const isMasked = (b1 & 0x80) !== 0;
            let len = b1 & 0x7f;
            let off = 2;
            if (len === 126) {
              if (buf.length < 4) return;
              len = buf.readUInt16BE(2);
              off = 4;
            } else if (len === 127) {
              if (buf.length < 10) return;
              len = Number(buf.readBigUInt64BE(2));
              off = 10;
            }
            const maskLen = isMasked ? 4 : 0;
            if (buf.length < off + maskLen + len) return;
            const payload = Buffer.from(buf.subarray(off + maskLen, off + maskLen + len));
            if (isMasked) {
              const m = buf.subarray(off, off + 4);
              for (let i = 0; i < payload.length; i++) payload[i] ^= m[i & 3];
            }
            buf = buf.subarray(off + maskLen + len);
            if (op === 8) { this.close(); return; }
            if (op === 9) {
              if (this.readyState === 1) socket.write(_encodeFrame(payload, 10));
              continue;
            }
            if (op === 1 || op === 2 || op === 0) {
              frag.push(payload);
              if (fin) {
                const full = Buffer.concat(frag).toString('utf8');
                frag = [];
                const ev = { data: full };
                if (typeof this.onmessage === 'function') this.onmessage(ev);
                this.emit('message', ev);
              }
            }
          }
        });
        socket.on('close', () => {
          if (this.readyState === 3) return;
          this.readyState = 3;
          if (typeof this.onclose === 'function') this.onclose({});
          this.emit('close', {});
        });
        socket.on('error', err => {
          if (typeof this.onerror === 'function') this.onerror(err);
          this.emit('error', err);
        });
        if (typeof this.onopen === 'function') this.onopen({});
        this.emit('open', {});
      });
      req.on('error', err => {
        this.readyState = 3;
        if (typeof this.onerror === 'function') this.onerror(err);
        this.emit('error', err);
      });
      req.end();
    }
    send(data) {
      if (this.readyState === 1 && this._socket && !this._socket.destroyed) {
        this._socket.write(_encodeFrame(data, 1));
      }
    }
    close() {
      if (this.readyState === 3) return;
      this.readyState = 3;
      if (this._socket && !this._socket.destroyed) {
        try { this._socket.write(_encodeFrame(Buffer.alloc(0), 8)); } catch {}
        this._socket.end();
      }
      if (typeof this.onclose === 'function') this.onclose({});
      this.emit('close', {});
    }
  }
  MiniWebSocket.prototype.addEventListener = function (type, fn) {
    if (typeof fn === 'function') this.on(type, fn);
  };
  MiniWebSocket.prototype.removeEventListener = function (type, fn) {
    if (typeof fn === 'function') this.removeListener(type, fn);
  };
  MiniWebSocket.CONNECTING = 0;
  MiniWebSocket.OPEN = 1;
  MiniWebSocket.CLOSING = 2;
  MiniWebSocket.CLOSED = 3;
  globalThis.WebSocket = MiniWebSocket;
}
const themeMod = require('./theme');
const coverMod = require('./cover');
const volumeMod = require('./volume');
const modesMod = require('./modes');
const likedMod = require('./liked');
const seekMod = require('./seek');
const net = require('net');
const http = require('http');
const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const lockServer = net.createServer();
lockServer.on('error', () => process.exit(0));
lockServer.listen(18999, '127.0.0.1');

const args = process.argv.slice(2);
const params = {};
for (let i = 0; i < args.length; i += 2) params[args[i].replace(/^-+/, '')] = args[i + 1];

const sdPort = params.port, pluginUUID = params.pluginUUID, registerEvent = params.registerEvent;

const SORANIX_PATH_FILE = path.join(__dirname, '..', 'soranix-path.json');
function loadUserPath() {
  try {
    const data = JSON.parse(fs.readFileSync(SORANIX_PATH_FILE, 'utf8'));
    if (data && data.path) {
      if (fs.existsSync(data.path)) return data.path;
      try { fs.unlinkSync(SORANIX_PATH_FILE); } catch (_) {}
    }
  } catch (_) {}
  return null;
}
function saveUserPath(p) {
  try { fs.writeFileSync(SORANIX_PATH_FILE, JSON.stringify({ path: p }, null, 2), 'utf8'); } catch (_) {}
}
function pickSoranixExe() {
  return new Promise((resolve) => {
    const ps = "Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.OpenFileDialog; $d.Filter = 'Soranix.exe|Soranix.exe|Все файлы|*.*'; $d.Title = 'Укажите Soranix.exe'; if ($d.ShowDialog() -eq 'OK') { Write-Output $d.FileName }";
    const { spawn } = require('child_process');
    const child = spawn('powershell.exe', ['-NoProfile', '-STA', '-Command', ps], { stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    child.stdout.on('data', d => out += d.toString());
    child.on('close', () => resolve(out.trim() || null));
  });
}

let soranixPathFromSettings = '';

function findSoranixExe() {
  if (soranixPathFromSettings && fs.existsSync(soranixPathFromSettings)) return soranixPathFromSettings;
  return loadUserPath();
}


let sdWs = null, cdpWs = null, cdpMsgId = 1, marqueeOffset = 0, polling = false, launching = false;
const cdpPending = new Map();
const contexts = new Map();

let state = {
  connected: false,
  playing: false,
  trackText: 'Soranix',
  coverUrl: '',
  coverDataUrl: '',
  curSec: 0,
  durSec: 0,
  vol: null,
  shuffle: false,
  repeat: 0,
  liked: false,
  provider: 'spotify'
};

function connectStreamDock() {
  if (!sdPort) return;
  sdWs = new WebSocket('ws://127.0.0.1:' + sdPort);
  sdWs.addEventListener('open', () => {
    sdWs.send(JSON.stringify({ event: registerEvent, uuid: pluginUUID }));
  });
  sdWs.addEventListener('message', (ev) => {
    try {
      const msg = JSON.parse(ev.data);
      if (msg.event === 'willAppear') {
        contexts.set(msg.context, { action: msg.action, lastHash: '' });
        updateAllButtons(true);
      } else if (msg.event === 'willDisappear') {
        contexts.delete(msg.context);
      } else if (msg.event === 'keyDown') {
        handleKeyDown(msg.action);
      } else if (msg.event === 'didReceiveSettings') {
        const s = (msg.payload && msg.payload.settings) || {};
        if (s.soranixPath) soranixPathFromSettings = s.soranixPath;
      } else if (msg.event === 'sendToPlugin' && msg.payload && msg.payload.pickSoranix) {
        pickSoranixExe().then((p) => {
          if (p && sdWs && sdWs.readyState === WebSocket.OPEN) {
            sdWs.send(JSON.stringify({ event: 'sendToPropertyInspector', context: msg.context, payload: { soranixPath: p } }));
            soranixPathFromSettings = p;
            saveUserPath(p);
          }
        });
      }
    } catch {}
  });
}

function findCdpTarget() {
  return new Promise((resolve) => {
    const req = http.get({ hostname: '127.0.0.1', port: 9222, path: '/json', timeout: 600 }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const targets = JSON.parse(data);
          const page = targets.find(t => t.type === 'page' && t.url.includes('127.0.0.1:8888'));
          resolve(page ? page.webSocketDebuggerUrl : null);
        } catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

async function connectSoranix() {
  if (cdpWs && cdpWs.readyState === WebSocket.OPEN) return;
  const wsUrl = await findCdpTarget();
  if (!wsUrl) { state.connected = false; return; }
  cdpWs = new WebSocket(wsUrl);
  cdpWs.addEventListener('open', () => { state.connected = true; launching = false; pollState(); });
  cdpWs.addEventListener('close', () => { state.connected = false; cdpWs = null; });
  cdpWs.addEventListener('error', () => { state.connected = false; cdpWs = null; });
  cdpWs.addEventListener('message', (ev) => {
    try {
      const msg = JSON.parse(ev.data);
      if (msg.id && cdpPending.has(msg.id)) {
        const { resolve } = cdpPending.get(msg.id);
        cdpPending.delete(msg.id);
        resolve(msg.result?.result?.value ?? null);
      }
    } catch {}
  });
}

function evalInSoranix(expression, awaitPromise = false) {
  return new Promise((resolve) => {
    if (!cdpWs || cdpWs.readyState !== WebSocket.OPEN) return resolve(null);
    const id = cdpMsgId++;
    cdpPending.set(id, { resolve });
    cdpWs.send(JSON.stringify({
      id,
      method: 'Runtime.evaluate',
      params: { expression, returnByValue: true, replMode: !awaitPromise, awaitPromise }
    }));
    setTimeout(() => { if (cdpPending.has(id)) { cdpPending.delete(id); resolve(null); } }, 3000);
  });
}

function focusSoranixWindow() {
  if (cdpWs && cdpWs.readyState === WebSocket.OPEN) {
    cdpWs.send(JSON.stringify({ id: cdpMsgId++, method: 'Page.bringToFront', params: {} }));
  }
  const psFile = path.join(__dirname, 'restore.ps1');
  execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', psFile], { windowsHide: true });
}

async function handleKeyDown(action) {
  if (action.endsWith('.launch') || action.endsWith('.open') || action.endsWith('.app') || action.endsWith('.start')) {
    if (state.connected) {
      focusSoranixWindow();
      return;
    }
    if (launching) return;
    (async () => {
      let exe = findSoranixExe();
      if (!exe) {
        exe = await pickSoranixExe();
        if (!exe) return;
        saveUserPath(exe);
      }
      launching = true;
      setTimeout(() => { launching = false; }, 5000);
      spawn(exe, ['--remote-debugging-port=9222', '--remote-allow-origins=*'], { detached: true, stdio: 'ignore' }).unref();
    })();
    return;
  }
  if (!state.connected) return;
  const likedExpr = likedMod.getLikedExpr(action);
  if (likedExpr) { evalInSoranix(likedExpr, true); setTimeout(pollState, 350); return; }
  const seekExpr = seekMod.getSeekExpr(action);
  if (seekExpr) { await evalInSoranix(seekExpr); setTimeout(pollState, 120); return; }

  const cmds = {
    'com.soranix.streamdock.playpause': '(() => { const isPlay = !S.paused && !S.stopped; if (isPlay) document.querySelector("#b-pause")?.click(); else document.querySelector("#b-play")?.click(); })()',
    'com.soranix.streamdock.next': 'document.querySelector("#b-next")?.click()',
    'com.soranix.streamdock.prev': 'document.querySelector("#b-prev")?.click()',
    'com.soranix.streamdock.shuffle': 'document.querySelector("#tog-shuf")?.click()',
    'com.soranix.streamdock.repeat': 'document.querySelector("#tog-rep")?.click()',
    'com.soranix.streamdock.like': '(() => { if (!S?.track) return; const key = S.track.uri || String(S.track.id || ""); const nextVal = !window.__sdLikedState; window.__sdLikedKey = key; window.__sdLikedState = nextVal; const isWeb = typeof YT !== "undefined" && YT.on; if (isWeb) { const btn = document.querySelector("#ym-main-heart"); if (btn && btn.classList.contains("visible")) btn.click(); else if (typeof webLike === "function") webLike([S.track], nextVal); } else if (typeof setLiked === "function") { setLiked([S.track], nextVal); } })()',
    'com.soranix.streamdock.volup': 'setVol(Math.min(100, S.vol + 5))',
    'com.soranix.streamdock.voldown': 'setVol(Math.max(0, S.vol - 5))',
    'com.soranix.streamdock.mute': 'toggleMute()',
    'com.soranix.streamdock.provider': '(() => { const cur = (typeof YT !== "undefined" && YT.on) ? YT.svc : "spotify"; const shown = (typeof svcShown === "function" ? svcShown() : []).filter(Boolean); const list = shown.includes(cur) ? shown : [cur, ...shown]; if (list.length > 1) { const next = list[(list.indexOf(cur) + 1) % list.length]; showMsg("SWITCHING TO " + next.toUpperCase() + "...", 2000); switchService(next); } })()'
  };

  if (cmds[action]) {
    await evalInSoranix(cmds[action]);
    setTimeout(pollState, 120);
  }
}

async function fetchCoverAsDataUrl(url) {
  if (!url) return '';
  if (url.startsWith('data:image/')) return url;
  const safeUrl = JSON.stringify(url);
  const res = await evalInSoranix('(async () => { try { const r = await fetch(' + safeUrl + '); if (!r.ok) return ""; const ct = r.headers.get("content-type") || "image/jpeg"; const buf = await r.arrayBuffer(); const bytes = new Uint8Array(buf); let bin = ""; for (let i = 0; i < bytes.byteLength; i += 8192) { bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); } return "data:" + ct + ";base64," + btoa(bin); } catch { return ""; } })()', true);
  return String(res || '');
}

async function pollState() {
  if (polling) return;
  polling = true;
  try {
    if (!state.connected) {
      await connectSoranix();
      if (!state.connected) { updateAllButtons(); return; }
    }

    // Синхронный мгновенный опрос + фоновое обновление кэша лайка без блокировки интерфейса
    const rawJson = await evalInSoranix('JSON.stringify((() => { const mEl = document.querySelector("#marqtext"); const sTrack = (typeof S !== "undefined" && S.track) ? (((S.track.artists || []).map(a => a.name).join(", ") || S.track.artist || "") + " - " + (S.track.name || "")).replace(/^ - /, "") : ""; const msMeta = navigator.mediaSession?.metadata; const msTrack = (msMeta && (msMeta.artist || msMeta.title)) ? ((msMeta.artist || "") + " - " + (msMeta.title || "")).replace(/^ - | - $/g, "") : ""; const base = msTrack || sTrack || mEl?.dataset?.base || mEl?.textContent || document.querySelector("#mini-text")?.textContent || ""; const msArt = navigator.mediaSession?.metadata?.artwork || []; const smallMs = (msArt.find(a => a.sizes === "300x300") || msArt.find(a => a.sizes === "64x64") || msArt[0])?.src || ""; const sImgs = (typeof S !== "undefined" && S.track?.album?.images) || []; const smallS = (sImgs.find(i => i.width === 300) || sImgs.find(i => i.width === 64) || sImgs[0])?.url || S?.track?.img || ""; const npCover = document.querySelector("#np-img")?.src || ""; const cover = smallMs || smallS || ((npCover.startsWith("http") || npCover.startsWith("data:")) ? npCover : ""); const tKey = S?.track ? (S.track.uri || String(S.track.id || "")) : ""; if (tKey && window.__sdLikedKey !== tKey && !window.__sdLikedBusy) { window.__sdLikedBusy = true; window.__sdLikedState = false; (async () => { try { const isWeb = typeof YT !== "undefined" && YT.on; if (isWeb) { const h = document.querySelector("#ym-main-heart"); if (h && (h.classList.contains("on") || h.classList.contains("liked"))) { window.__sdLikedState = true; } else if (typeof DB !== "undefined" && S?.track?.id) { const wl = await DB.get(YT.svc + ":liked"); window.__sdLikedState = !!(wl?.rows && wl.rows.some(r => String(r.id) === String(S.track.id))); } } else if (S?.track?.uri) { if (typeof isLiked === "function") { window.__sdLikedState = !!(await isLiked([S.track.uri])); } } } catch {} finally { window.__sdLikedKey = tKey; window.__sdLikedBusy = false; } })(); } const hEl = document.querySelector("#ym-main-heart"); const domLiked = !!(hEl && (hEl.classList.contains("on") || hEl.classList.contains("liked"))); return { base, cover, provider: (typeof YT !== "undefined" && YT.on && YT.svc) ? YT.svc : "spotify", vol: typeof S !== "undefined" && typeof S.vol === "number" ? Math.round(S.vol) : null, playing: typeof S !== "undefined" ? (!S.paused && !S.stopped && !!S.track) : false, pos: typeof curPos === "function" ? curPos() : (typeof S !== "undefined" ? S.pos : 0), dur: typeof S !== "undefined" ? S.dur : 0, shuffle: !!document.querySelector("#tog-shuf")?.classList?.contains("on") || (typeof S !== "undefined" && !!S.shuffle), repeat: typeof S !== "undefined" ? (S.repeat || 0) : 0, liked: domLiked || !!window.__sdLikedState }; })())');

    if (!rawJson) return;
    const data = JSON.parse(rawJson);
    if (!data) return;

    let cleanTrack = (data.base || '').split('***')[0].trim();
    let durSec = Math.floor((data.dur || 0) / 1000);
    const openIdx = cleanTrack.lastIndexOf('(');
    const closeIdx = cleanTrack.lastIndexOf(')');
    if (openIdx > 0 && closeIdx > openIdx) {
      const inside = cleanTrack.slice(openIdx + 1, closeIdx);
      if (inside.includes(':')) {
        const parts = inside.split(':').map(Number);
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          if (!durSec) durSec = parts[0] * 60 + parts[1];
          cleanTrack = cleanTrack.slice(0, openIdx).trim();
        }
      }
    }
    const dotIdx = cleanTrack.indexOf('. ');
    if (dotIdx > 0 && dotIdx <= 3 && !isNaN(Number(cleanTrack.slice(0, dotIdx)))) {
      cleanTrack = cleanTrack.slice(dotIdx + 2).trim();
    }

    const cover = (data.cover && (data.cover.startsWith('http') || data.cover.startsWith('data:'))) ? data.cover : '';
    if (cover !== state.coverUrl || (cover && !state.coverDataUrl)) {
      state.coverUrl = cover;
      const fetched = cover ? await fetchCoverAsDataUrl(cover) : '';
      state.coverDataUrl = fetched.startsWith('data:image/') ? fetched : '';
    }
    if (cleanTrack && cleanTrack !== state.trackText) {
      marqueeOffset = 0;
    }

    state.playing = !!data.playing;
    state.trackText = cleanTrack || 'Soranix';
    state.curSec = Math.floor((data.pos || 0) / 1000);
    state.durSec = durSec;
    state.vol = data.vol;
    state.shuffle = !!data.shuffle;
    state.repeat = data.repeat || 0;
    state.liked = !!data.liked;
    state.provider = data.provider || 'spotify';

    updateAllButtons();
  } catch {} finally {
    polling = false;
  }
}

const svgToDataUrl = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const fmtSec = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const escapeXml = (s) => String(s || '').replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

function getActionHash(action) {
  switch (action) {
    case 'com.soranix.streamdock.playpause': return state.connected + ':' + state.playing;
    case 'com.soranix.streamdock.like': return state.connected + ':' + state.liked;
    case 'com.soranix.streamdock.shuffle': return state.connected + ':' + state.shuffle;
    case 'com.soranix.streamdock.repeat': return state.connected + ':' + state.repeat;
    case 'com.soranix.streamdock.volup':
    case 'com.soranix.streamdock.voldown':
    case 'com.soranix.streamdock.mute': return state.connected + ':' + String(state.vol);
    case 'com.soranix.streamdock.cover':
    case 'com.soranix.streamdock.coverprog': return state.coverDataUrl ? (state.coverUrl + ':' + state.coverDataUrl.length) : 'empty';
    case 'com.soranix.streamdock.title': return state.trackText + ':' + marqueeOffset;
    case 'com.soranix.streamdock.time': return state.curSec + '/' + state.durSec;
    case 'com.soranix.streamdock.launch': return state.connected ? 'data:image/jpeg;base64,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' : 'data:image/jpeg;base64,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';
    case 'com.soranix.streamdock.provider': return state.connected + ':' + state.provider;
    default: return 'static';
  }
}

function renderProviderSvg(ns, bg, connected, svc) {
  if (!connected) {
    return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><circle cx="29" cy="36" r="12" fill="#555562"/><polygon points="46,21 48.5,29 55,25 51,32 58,35 50.5,37 53,45 46,39 42,50 43,38 34,42 41,34 33,31 42,30" fill="#43434E"/></svg>';
  }
  switch (svc) {
    case 'spotify':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><circle cx="36" cy="36" r="22" fill="#1DB954"/><path d="M25.5 31c6.8-2 14.8-1.6 20.6 2" fill="none" stroke="#121216" stroke-width="3.3" stroke-linecap="round"/><path d="M27.2 37.2c5.5-1.6 12-1.3 16.8 1.6" fill="none" stroke="#121216" stroke-width="2.8" stroke-linecap="round"/><path d="M28.8 43c4.3-1.3 9.4-1 13.2 1.3" fill="none" stroke="#121216" stroke-width="2.4" stroke-linecap="round"/></svg>';
    case 'ym':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><polygon points="40.3,12 45.2,24 50.8,15.5 50.2,26.8 57.6,22.4 53.3,31 61.3,31.9 54.4,35.6 62,38.9 53.5,38.8 57.6,47.3 49.4,41.6 49.5,51.2 44.3,42.3 37.9,60 39.2,41.5 20.5,54.4 35.8,37.8 14,35.6 35.8,33.8 20.7,21.5 38.4,30 30.8,13.6 41.3,26.9" fill="#FFD426"/></svg>';
    case 'ytm':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><circle cx="36" cy="36" r="22" fill="#FF0033"/><circle cx="36" cy="36" r="13.5" fill="none" stroke="#FFFFFF" stroke-width="2.2"/><polygon points="33,30 43.5,36 33,42" fill="#FFFFFF"/></svg>';
    case 'sc':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><path d="M35.5 46h15.5a6.5 6.5 0 0 0 .9-12.9A9.5 9.5 0 0 0 34 30v16h1.5z" fill="#FF5500"/><rect x="29" y="32" width="2.6" height="14" rx="1.3" fill="#FF5500"/><rect x="24.2" y="35" width="2.6" height="11" rx="1.3" fill="#FF5500"/><rect x="19.4" y="38" width="2.6" height="8" rx="1.3" fill="#FF5500"/></svg>';
    case 'lf':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><rect x="17" y="23" width="38" height="26" rx="4" fill="none" stroke="#38BDF8" stroke-width="3"/><path d="M33 42V30l10-2.2V40" fill="none" stroke="#38BDF8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30.2" cy="42" r="2.8" fill="#38BDF8"/><circle cx="40.2" cy="40" r="2.8" fill="#38BDF8"/></svg>';
    case 'px':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><polygon points="27,19 37,19 48,36 37,53 27,53 38,36" fill="#E5A00D"/></svg>';
    case 'nd':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><circle cx="36" cy="36" r="20" fill="none" stroke="#3B82F6" stroke-width="4"/><circle cx="36" cy="36" r="6" fill="#3B82F6"/></svg>';
    case 'pd':
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><path d="M26 19h11.5c6.8 0 11.5 4.2 11.5 10.5S44.3 40 37.5 40H33v13h-7V19zm7 6v9h4c2.9 0 4.8-1.7 4.8-4.5S39.9 25 37 25h-4z" fill="#3668FF"/></svg>';
    case 'rb':
    case 'ti': {
      const col = svc === 'ti' ? '#14D8CC' : '#A855F7';
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><circle cx="36" cy="36" r="4.5" fill="' + col + '"/><path d="M27 27a13 13 0 0 0 0 18M45 27a13 13 0 0 1 0 18M21 21a21 21 0 0 0 0 30M51 21a21 21 0 0 1 0 30" fill="none" stroke="' + col + '" stroke-width="2.8" stroke-linecap="round"/></svg>';
    }
    default: {
      const label = String(svc || 'SVC').toUpperCase().slice(0, 8);
      return '<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><text x="36" y="41" font-family="Arial" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">' + escapeXml(label) + '</text></svg>';
    }
  }
}

function renderIcon(action) {
  const themedIcon = themeMod.renderThemedIcon(action, state, marqueeOffset, svgToDataUrl);
  if (themedIcon) return themedIcon;
  const coverPh = coverMod.renderCoverPlaceholder(action, state, svgToDataUrl);
  if (coverPh) return coverPh;
  const volIcon = volumeMod.renderVolumeIcon(action, state, svgToDataUrl);
  if (volIcon) return volIcon;
  const modeIcon = modesMod.renderModeIcon(action, state, svgToDataUrl);
  if (modeIcon) return modeIcon;
  const likedIcon = likedMod.renderLikedIcon(action, state.connected, svgToDataUrl);
  if (likedIcon) return likedIcon;
  const seekIcon = seekMod.renderSeekIcon(action, state.connected, svgToDataUrl);
  if (seekIcon) return seekIcon;
  const bg = '#121216', accent = '#1DB954', activeColor = state.connected ? accent : '#555555';
  const ns = 'http://' + 'www.w3.org/2000/svg';
  switch (action) {
    case 'com.soranix.streamdock.playpause':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/>' + (state.playing ? '<rect x="22" y="20" width="9" height="32" rx="2" fill="' + activeColor + '"/><rect x="41" y="20" width="9" height="32" rx="2" fill="' + activeColor + '"/>' : '<polygon points="25,18 54,36 25,54" fill="' + activeColor + '"/>') + '</svg>');
    case 'com.soranix.streamdock.next':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><polygon points="18,20 42,36 18,52" fill="#fff"/><rect x="46" y="20" width="7" height="32" rx="2" fill="#fff"/></svg>');
    case 'com.soranix.streamdock.prev':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><rect x="19" y="20" width="7" height="32" rx="2" fill="#fff"/><polygon points="54,20 30,36 54,52" fill="#fff"/></svg>');
    case 'com.soranix.streamdock.like':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><path d="M36 54s-18-11.4-18-24a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 12.6-18 24-18 24z" fill="' + (state.liked ? accent : 'none') + '" stroke="' + (state.liked ? accent : '#fff') + '" stroke-width="4"/></svg>');
    case 'com.soranix.streamdock.shuffle':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><text x="36" y="42" font-family="Arial" font-size="16" font-weight="bold" fill="' + (state.shuffle ? accent : '#888') + '" text-anchor="middle">SHUF</text>' + (state.shuffle ? '<circle cx="36" cy="54" r="3" fill="' + accent + '"/>' : '') + '</svg>');
    case 'com.soranix.streamdock.repeat':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><text x="36" y="42" font-family="Arial" font-size="16" font-weight="bold" fill="' + (state.repeat > 0 ? accent : '#888') + '" text-anchor="middle">' + (state.repeat === 2 ? 'REP 1' : 'REP') + '</text>' + (state.repeat > 0 ? '<circle cx="36" cy="54" r="3" fill="' + accent + '"/>' : '') + '</svg>');
    case 'com.soranix.streamdock.volup':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/>' + (typeof state.vol === 'number' ? '<text x="36" y="36" font-family="Arial" font-size="22" font-weight="bold" fill="#fff" text-anchor="middle">VOL +</text><text x="36" y="56" font-family="Arial" font-size="13" fill="' + accent + '" text-anchor="middle">' + state.vol + '%</text>' : '<text x="36" y="43" font-family="Arial" font-size="22" font-weight="bold" fill="#fff" text-anchor="middle">VOL +</text>') + '</svg>');
    case 'com.soranix.streamdock.voldown':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/>' + (typeof state.vol === 'number' ? '<text x="36" y="36" font-family="Arial" font-size="22" font-weight="bold" fill="#fff" text-anchor="middle">VOL −</text><text x="36" y="56" font-family="Arial" font-size="13" fill="' + accent + '" text-anchor="middle">' + state.vol + '%</text>' : '<text x="36" y="43" font-family="Arial" font-size="22" font-weight="bold" fill="#fff" text-anchor="middle">VOL −</text>') + '</svg>');
    case 'com.soranix.streamdock.mute':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="' + bg + '"/><text x="36" y="42" font-family="Arial" font-size="16" font-weight="bold" fill="' + (state.vol === 0 ? '#ff4444' : '#fff') + '" text-anchor="middle">' + (state.vol === 0 ? 'MUTED' : 'MUTE') + '</text></svg>');
    case 'com.soranix.streamdock.cover':
    case 'com.soranix.streamdock.coverprog':
      if (state.coverDataUrl) return state.coverDataUrl;
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="10" fill="' + bg + '"/><text x="36" y="41" font-family="Arial" font-size="12" fill="#777" text-anchor="middle">SORANIX</text></svg>');
    case 'com.soranix.streamdock.title': {
      const base = state.trackText || 'Soranix';
      const full = base + '   ***   ';
      const visible = base.length > 11 ? (full + full).slice(marqueeOffset % full.length, (marqueeOffset % full.length) + 11) : base;
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="10" fill="#080c08"/><text x="36" y="42" font-family="monospace" font-size="12" font-weight="bold" fill="#00e000" text-anchor="middle">' + escapeXml(visible) + '</text></svg>');
    }
    case 'com.soranix.streamdock.time':
      return svgToDataUrl('<svg xmlns="' + ns + '" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" rx="10" fill="#080c08"/><text x="36" y="33" font-family="monospace" font-size="15" font-weight="bold" fill="#00e000" text-anchor="middle">' + fmtSec(state.curSec) + '</text><text x="36" y="52" font-family="monospace" font-size="12" fill="#008800" text-anchor="middle">/ ' + fmtSec(state.durSec) + '</text></svg>');
    case 'com.soranix.streamdock.provider':
      return svgToDataUrl(renderProviderSvg(ns, bg, state.connected, state.provider));
    case 'com.soranix.streamdock.launch':
      return state.connected ? 'data:image/jpeg;base64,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' : 'data:image/jpeg;base64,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';
  }
  return '';
}

function updateAllButtons(force) {
  if (!sdWs || sdWs.readyState !== WebSocket.OPEN) return;
  for (const [context, info] of contexts.entries()) {
    const hash = (state.connected ? "1" : "0") + "|" + getActionHash(info.action);
    if (!force && hash === info.lastHash) continue;
    info.lastHash = hash;
    const img = renderIcon(info.action);
    if (img) sdWs.send(JSON.stringify({ event: 'setImage', context, payload: { image: img, target: 0 } }));
  }
}

connectStreamDock();
setInterval(pollState, 600);
setInterval(() => {
  if (state.connected && (state.trackText || '').length > 11) {
    marqueeOffset++;
    updateAllButtons();
  }
}, 400);
