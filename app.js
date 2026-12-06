/* J.A.R.V.I.S. ULTIMATE AI — Desenvolvido por Mr. Robot
   Frontend: HTML/JS puro + Supabase (Auth, Postgres com RLS, Storage, Realtime, Edge Functions). */
'use strict';
const SB_URL = 'https://areepqmumjpoxzpjzxcf.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFyZWVwcW11bWpwb3h6cGp6eGNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MzIzMjksImV4cCI6MjExMjEwODMyOX0.46EzzSOJC7Yv9QNIafgLPePn1yGf0AzpNhcO3oE6Wjw'; // chave pública (anon). Segurança garantida por RLS.
const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const D = window.J_DATA;

/* ================= UTIL ================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtT = ts => new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const fmtD = d => d ? d.split('-').reverse().join('/') : '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function show(id) { $$('.screen').forEach(s => s.classList.remove('on')); $('#' + id).classList.add('on'); }
function toast(t, w) { const d = document.createElement('div'); d.className = 'toast' + (w ? ' w' : ''); d.textContent = t; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 4500); }
function period() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
function downloadBlob(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
function toCSV(rows) { if (!rows.length) return ''; const k = Object.keys(rows[0]); const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'; return '﻿' + [k.join(';'), ...rows.map(r => k.map(x => q(typeof r[x] === 'object' && r[x] !== null ? JSON.stringify(r[x]) : r[x])).join(';'))].join('\n'); }
const toLocalInput = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 16); };

/* settings deste aparelho */
const LS = { get(k, d) { try { const v = localStorage.getItem('jarvis_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('jarvis_' + k, JSON.stringify(v)); } catch { } } };
let S = Object.assign({ mode: 'face', sens: 55, vid: 6, siren: true, voice: true, pinShot: true, tg: true, notif: false, auto: 5, tts: true, wake: false, cont: false, voiceName: '', vol: 1, theme: 'dark', armed: false }, LS.get('settings', {}));
const saveS = () => LS.set('settings', S);

/* estado */
let USER = null, PROFILE = { name: 'Mr. Robot', session_minutes: 30 }, unlocked = false, unlockedUntil = 0, aiReady = null, convId = null;

/* ================= ÁUDIO ================= */
let AC = null; const ac = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
function beep(f = 880, d = .08, type = 'sine', v = .07) { try { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(a.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.stop(a.currentTime + d); } catch { } }
let siren = null;
function sirenStart() { if (siren || !S.siren) return; try { const a = ac(), o = a.createOscillator(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 700; l.frequency.value = 2; lg.gain.value = 350; l.connect(lg); lg.connect(o.frequency); g.gain.value = .12; o.connect(g); g.connect(a.destination); o.start(); l.start(); siren = { o, l }; setTimeout(sirenStop, 12000); } catch { } }
function sirenStop() { if (!siren) return; try { siren.o.stop(); siren.l.stop(); } catch { } siren = null; }

/* ================= FUNDO ================= */
(function () { const c = $('#bgfx'), x = c.getContext('2d'); let W, H, P = [];
  const rs = () => { W = c.width = innerWidth; H = c.height = innerHeight; P = Array.from({ length: Math.min(80, W / 14) }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3 })); };
  rs(); addEventListener('resize', rs);
  (function f() { x.clearRect(0, 0, W, H); for (const p of P) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; x.fillStyle = 'rgba(0,229,255,.7)'; x.fillRect(p.x, p.y, 1.5, 1.5); }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 100) { x.strokeStyle = `rgba(0,229,255,${.1 * (1 - d / 100)})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }
    requestAnimationFrame(f); })(); })();

/* ================= NUVEM HOLOGRÁFICA ================= */
const CLOUD = { state: 'idle', level: 0 };
const STATE_TXT = { idle: 'EM ESPERA', listen: 'ESCUTANDO', think: 'PROCESSANDO', search: 'PESQUISANDO', speak: 'FALANDO', exec: 'EXECUTANDO', error: 'ERRO', offline: 'SEM CONEXÃO' };
const STATE_COL = { idle: [0, 229, 255], listen: [41, 255, 154], think: [120, 140, 255], search: [255, 204, 0], speak: [0, 229, 255], exec: [180, 120, 255], error: [255, 51, 85], offline: [120, 120, 120] };
function setCloud(s) { CLOUD.state = s; const el = $('#cloudState'); if (el) el.textContent = STATE_TXT[s] || s; }
(function () { const c = $('#cloud'), x = c.getContext('2d'); const N = 220; const pts = Array.from({ length: N }, (_, i) => ({ a: Math.random() * Math.PI * 2, r: .3 + Math.random() * .7, s: .002 + Math.random() * .01, z: Math.random() }));
  let t = 0; (function f() { t += 1; const W = c.width, H = c.height, cx = W / 2, cy = H / 2; x.clearRect(0, 0, W, H);
    const st = CLOUD.state, col = STATE_COL[st] || STATE_COL.idle;
    const energy = st === 'speak' ? .55 + .45 * Math.abs(Math.sin(t / 6)) : st === 'listen' ? .5 + CLOUD.level : st === 'think' || st === 'search' ? .6 : st === 'idle' ? .3 + .1 * Math.sin(t / 40) : .4;
    const R = 70 + energy * 50;
    const g = x.createRadialGradient(cx, cy, 5, cx, cy, R * 1.4); g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(.5, `rgba(${col},.15)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 1.4, 0, 7); x.fill();
    for (const p of pts) { p.a += p.s * (st === 'think' || st === 'search' ? 3 : 1); const rr = R * p.r * (1 + .15 * Math.sin(t / 15 + p.z * 10) * energy); const px = cx + Math.cos(p.a) * rr, py = cy + Math.sin(p.a) * rr * .85; x.fillStyle = `rgba(${col},${.35 + .6 * p.z})`; x.fillRect(px, py, 1.8, 1.8); }
    if (st === 'speak' || st === 'listen') { x.strokeStyle = `rgba(${col},.8)`; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 60; i++) { const xx = cx - 110 + i * (220 / 60); const yy = cy + R + 20 + Math.sin(i / 3 + t / 4) * 10 * energy * Math.sin(i / 60 * Math.PI); i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
    x.strokeStyle = `rgba(${col},.5)`; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, R + 8, t / 30, t / 30 + 4); x.stroke(); x.beginPath(); x.arc(cx, cy, R + 16, -t / 45, -t / 45 + 2.5); x.stroke();
    requestAnimationFrame(f); })(); })();

/* ================= VOZ ================= */
let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang)).concat(speechSynthesis.getVoices().filter(v => !/^pt/i.test(v.lang))); const sel = $('#voiceSel'); sel.innerHTML = voices.map(v => `<option ${v.name === S.voiceName ? 'selected' : ''}>${esc(v.name)} (${v.lang})</option>`).join(''); }
if ('speechSynthesis' in window) { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }
function say(text, lang) {
  if (!('speechSynthesis' in window) || !text) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/https?:\/\/\S+/g, '').slice(0, 1200));
    u.lang = lang || 'pt-BR'; const v = lang ? speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2))) : voices.find(v => v.name === S.voiceName) || voices[0]; if (v) u.voice = v;
    u.volume = S.vol; u.rate = 1.03; u.pitch = .9;
    u.onstart = () => setCloud('speak'); u.onend = () => { setCloud('idle'); if (S.cont && $('#v-chat').classList.contains('on')) setTimeout(() => startListen(), 400); };
    speechSynthesis.speak(u); } catch { }
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false, wakeRec = null, wakeActive = false;
function startListen(onText) {
  if (!SR) return toast('Reconhecimento de voz não suportado neste navegador. Use o Chrome.', 1);
  if (listening) { rec?.stop(); return; }
  stopWake(); rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true;
  rec.onstart = () => { listening = true; $('#voiceOrb').classList.add('listen'); setCloud('listen'); beep(1000, .06); };
  rec.onend = () => { listening = false; $('#voiceOrb').classList.remove('listen'); if (CLOUD.state === 'listen') setCloud('idle'); if (S.wake) setTimeout(startWake, 600); };
  rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Voz: ' + e.error, 1); };
  rec.onresult = e => { const r = e.results[e.results.length - 1]; CLOUD.level = .3; $('#chatIn').value = r[0].transcript; if (r.isFinal) { const t = r[0].transcript; $('#chatIn').value = ''; (onText || sendChat)(t); } };
  rec.start();
}
function startWake() {
  if (!SR || !S.wake || listening || wakeActive || !unlocked) return;
  try { wakeRec = new SR(); wakeRec.lang = 'pt-BR'; wakeRec.continuous = true; wakeRec.interimResults = false;
    wakeRec.onresult = e => { const t = e.results[e.results.length - 1][0].transcript.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const m = t.match(/(ei|hey|oi|ok)?\s*(jarvis|javis|jarves)[,!. ]*(.*)/); if (m) { beep(1200, .08); const rest = m[3].trim(); stopWake(); go('chat'); if (rest.length > 2) sendChat(rest); else startListen(); } };
    wakeRec.onend = () => { wakeActive = false; if (S.wake && !listening && unlocked) setTimeout(startWake, 800); };
    wakeRec.onerror = () => { };
    wakeRec.start(); wakeActive = true; } catch { }
}
function stopWake() { try { wakeRec && wakeRec.stop(); } catch { } wakeActive = false; }

/* ================= CÂMERA / DETECÇÃO ================= */
const Cam = { stream: null, cv: document.createElement('canvas'), prev: null, level: 0, faces: 0, running: false, lastTrig: 0, detector: null, detLoading: false,
  async start() {
    if (this.stream) return true;
    if (!navigator.mediaDevices?.getUserMedia) { toast('Câmera não suportada', 1); return false; }
    try { this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); }
    catch (e) { toast('Câmera negada: ' + e.name, 1); return false; }
    [$('#lockVideo'), $('#liveVideo')].forEach(v => { v.srcObject = this.stream; v.play().catch(() => { }); });
    this.running = true; this.loop(); if (S.mode !== 'motion') this.loadFace(); return true;
  },
  stop() { if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; this.running = false; this.prev = null; $('#motionMeter').style.width = '0'; },
  async loadFace() {
    if (this.detector || this.detLoading) return; this.detLoading = true;
    try { const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const { FilesetResolver, FaceDetector } = await import(V + '/vision_bundle.mjs');
      const fs = await FilesetResolver.forVisionTasks(V + '/wasm');
      this.detector = await FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' }, runningMode: 'VIDEO', minDetectionConfidence: .55 });
      toast('Detector de rosto carregado');
    } catch (e) { console.warn('face', e); toast('Detector de rosto indisponível: usando movimento', 1); S.mode = 'motion'; saveS(); }
    this.detLoading = false;
  },
  loop() {
    if (!this.running) return; const v = $('#liveVideo');
    if (v.readyState >= 2) {
      const w = 64, h = 48; this.cv.width = w; this.cv.height = h; const x = this.cv.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) g[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) | 0;
      let box = null;
      if (this.prev) { let ch = 0, minx = w, miny = h, maxx = 0, maxy = 0; const thr = 40 - (S.sens / 100) * 28;
        for (let i = 0; i < g.length; i++) if (Math.abs(g[i] - this.prev[i]) > thr) { ch++; const px = i % w, py = (i / w) | 0; if (px < minx) minx = px; if (px > maxx) maxx = px; if (py < miny) miny = py; if (py > maxy) maxy = py; }
        this.level = this.level * .6 + (ch / g.length * 100) * .4; $('#motionMeter').style.width = Math.min(100, this.level * 4) + '%';
        if (ch > 20) box = { x: minx / w, y: miny / h, w: (maxx - minx + 1) / w, h: (maxy - miny + 1) / h }; }
      this.prev = g;
      let faces = [];
      if (this.detector && S.mode !== 'motion') { try { const r = this.detector.detectForVideo(v, performance.now()); faces = (r.detections || []).map(dd => { const b = dd.boundingBox; return { x: b.originX / v.videoWidth, y: b.originY / v.videoHeight, w: b.width / v.videoWidth, h: b.height / v.videoHeight }; }); } catch { } }
      this.faces = faces.length; $('#faceInfo').textContent = 'Rostos: ' + (this.detector ? faces.length : '–');
      this.draw(faces, box);
      const motionTrig = this.level > Math.max(1.2, 9 - (S.sens / 100) * 8);
      const trig = S.mode === 'motion' ? motionTrig : S.mode === 'face' ? (this.detector ? faces.length > 0 : motionTrig) : (faces.length > 0 || motionTrig);
      if (trig && Date.now() - this.lastTrig > 8000 && this.onTrigger) { this.lastTrig = Date.now(); this.onTrigger(faces.length ? `Rosto detectado (${faces.length})` : `Movimento detectado (${this.level.toFixed(1)}%)`); }
    }
    setTimeout(() => this.loop(), 150);
  },
  draw(faces, box) { const c = $('#liveOverlay'), v = $('#liveVideo'); if (!v.videoWidth) return; c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.lineWidth = 3;
    if (box) { x.strokeStyle = 'rgba(255,204,0,.7)'; x.strokeRect(box.x * c.width, box.y * c.height, box.w * c.width, box.h * c.height); }
    x.strokeStyle = '#ff3355'; x.shadowColor = '#ff3355'; x.shadowBlur = 10; for (const f of faces) x.strokeRect(f.x * c.width, f.y * c.height, f.w * c.width, f.h * c.height); },
  snap() { const v = $('#liveVideo'); if (!this.stream || !v.videoWidth) return null; const c = document.createElement('canvas'); c.width = 640; c.height = 640 * v.videoHeight / v.videoWidth; const x = c.getContext('2d'); x.drawImage(v, 0, 0, c.width, c.height); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, c.height - 28, c.width, 28); x.fillStyle = '#ff3355'; x.font = 'bold 15px monospace'; x.fillText('JARVIS SENTINELA · ' + new Date().toLocaleString('pt-BR'), 10, c.height - 9); return c.toDataURL('image/jpeg', .75); },
  record(sec) { return new Promise(res => { if (!this.stream || !window.MediaRecorder || !sec) return res(null); try { const mt = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4'; const r = new MediaRecorder(this.stream, { mimeType: mt, videoBitsPerSecond: 600000 }); const ch = []; r.ondataavailable = e => e.data.size && ch.push(e.data); r.onstop = () => res(new Blob(ch, { type: mt.split(';')[0] })); r.start(); setTimeout(() => r.state !== 'inactive' && r.stop(), sec * 1000); } catch { res(null); } }); }
};

/* ================= SENTINELA ================= */
let alarmOn = false, recBusy = false;
async function dataURLtoBlob(u) { return (await fetch(u)).blob(); }
async function uploadEvidence(blob, ext) { if (!USER || !blob) return null; const path = `${USER.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`; const { error } = await sb.storage.from('evidence').upload(path, blob, { contentType: blob.type, upsert: false }); if (error) { console.warn(error); return null; } return path; }
async function logEvent(type, message, photo = null, video = null) { if (!USER) return; await sb.rpc('log_security_event', { p_type: type, p_message: message, p_photo: photo, p_video: video }); }
async function intrusion(reason) {
  const img = Cam.snap(); let photoPath = null;
  if (img) photoPath = await uploadEvidence(await dataURLtoBlob(img), 'jpg');
  await logEvent('alert', reason, photoPath);
  if (S.tg) { try { const { data: { session } } = await sb.auth.getSession(); fetch(SB_URL + '/functions/v1/jarvis-alert', { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token, apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: reason, photo: img }) }); } catch { } }
  if (!alarmOn) { alarmOn = true; $('#alarmFlash').classList.add('on'); $('#lockReactor').classList.add('alert'); const s = $('#sentStatus'); s.className = 'alarm'; s.textContent = '⚠ INTRUSO DETECTADO'; sirenStart();
    if (S.voice) setTimeout(() => say('Alerta. Presença não autorizada detectada. Você está sendo gravado.'), 300);
    if (S.notif && 'Notification' in window && Notification.permission === 'granted') new Notification('JARVIS SENTINELA', { body: reason }); }
  if (S.vid > 0 && !recBusy) { recBusy = true; const blob = await Cam.record(S.vid); if (blob) { const vp = await uploadEvidence(blob, blob.type.includes('mp4') ? 'mp4' : 'webm'); if (vp) await logEvent('alert', `Vídeo de ${S.vid}s gravado`, null, vp); } recBusy = false; }
}
function stopAlarm() { alarmOn = false; sirenStop(); $('#alarmFlash').classList.remove('on'); $('#lockReactor').classList.remove('alert'); }
function setArmUI() { const s = $('#sentStatus'); if (!alarmOn) { s.className = S.armed ? 'armed' : ''; s.textContent = S.armed ? '● SENTINELA ARMADA · VIGIANDO' : 'SENTINELA DESARMADA'; }
  $('#armBtn').textContent = S.armed ? '⏹ DESARMAR (exige PIN)' : '🛡 ARMAR SENTINELA'; $('#lockCam').style.display = S.armed && Cam.stream ? 'block' : 'none'; $('#hSent').className = 'dot ' + (S.armed ? '' : 'off'); }
async function arm() { if (!await Cam.start()) return false; S.armed = true; saveS(); Cam.lastTrig = Date.now() + 4000;
  Cam.onTrigger = r => { if (S.armed && !unlocked) intrusion(r); };
  await logEvent('info', 'Sentinela armada'); beep(520, .1); beep(880, .15); setArmUI(); if (S.voice) say('Protocolo sentinela ativado. Estou vigiando.'); return true; }

/* ================= AUTENTICAÇÃO ================= */
$('#auLogin').onclick = async () => { const e = $('#auEmail').value.trim(), p = $('#auPass').value; $('#auMsg').textContent = ''; if (!e || !p) return $('#auMsg').textContent = 'Preencha e-mail e senha.';
  const { error } = await sb.auth.signInWithPassword({ email: e, password: p }); if (error) return $('#auMsg').textContent = error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos. Ainda não tem conta? Preencha e clique em CRIAR CONTA.' : error.message === 'Email not confirmed' ? 'Confirme o e-mail pelo link enviado para sua caixa de entrada.' : error.message; };
$('#auSignup').onclick = async () => { const e = $('#auEmail').value.trim(), p = $('#auPass').value; if (!e || p.length < 8) return $('#auMsg').textContent = 'Use um e-mail válido e senha com 8+ caracteres.';
  const { data, error } = await sb.auth.signUp({ email: e, password: p, options: { emailRedirectTo: location.origin } }); if (error) return $('#auMsg').textContent = error.message;
  $('#auMsg').style.color = 'var(--ok)'; $('#auMsg').textContent = data.session ? 'Conta criada!' : 'Conta criada! Confirme pelo link do e-mail (ou peça ao administrador) e depois clique em ENTRAR.'; };
$('#auPass').onkeydown = e => { if (e.key === 'Enter') $('#auLogin').click(); };
sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' && session && (!USER || USER.id !== session.user.id)) { USER = session.user; afterAuth(); } if (ev === 'SIGNED_OUT') { USER = null; unlocked = false; show('auth'); } });

let authBusy = false;
async function afterAuth() {
  if (authBusy) return; authBusy = true; try { await afterAuthInner(); } finally { authBusy = false; }
}
async function afterAuthInner() {
  $('#hDB').className = 'dot';
  const { data: st, error } = await sb.rpc('lock_status');
  if (error || !st) { toast('Falha ao consultar o servidor: ' + (error?.message || ''), 1); $('#hDB').className = 'dot red'; return show('auth'); }
  PROFILE.name = st.name; PROFILE.session_minutes = st.session_minutes;
  if (!st.has_pin) return show('setup');
  if (st.unlocked) { unlocked = true; unlockedUntil = new Date(st.unlocked_until).getTime(); enterApp(false); }
  else lockScreen();
}

/* ================= PIN / LOCKDOWN ================= */
$('#setGo').onclick = async () => { const a = $('#setPin').value, b = $('#setPin2').value; if (!/^\d{4,8}$/.test(a)) return $('#setMsg').textContent = 'O PIN precisa ter de 4 a 8 dígitos.'; if (a !== b) return $('#setMsg').textContent = 'Os PINs não conferem.';
  const { error } = await sb.rpc('set_pin', { p_new: a }); if (error) return $('#setMsg').textContent = error.message; toast('PIN criado. Lockdown ativo.'); lockScreen(); };
let pin = '', lockoutUntil = 0;
function buildPad() { const p = $('#pad'); p.innerHTML = ''; ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].forEach(k => { const b = document.createElement('button'); b.textContent = k; b.onclick = () => pressKey(k); p.appendChild(b); }); renderDots(); }
function renderDots(err) { const d = $('#pinDots'); d.className = 'pindots' + (err ? ' err' : ''); d.innerHTML = ''; for (let i = 0; i < Math.max(4, pin.length); i++) { const e = document.createElement('i'); if (i < pin.length) e.className = 'f'; d.appendChild(e); } }
function pressKey(k) { if (Date.now() < lockoutUntil) { $('#lockMsg').textContent = 'Bloqueado. Aguarde ' + Math.ceil((lockoutUntil - Date.now()) / 1000) + 's'; return; }
  beep(1200, .04); if (k === '⌫') pin = pin.slice(0, -1); else if (k === '✓') tryUnlock(); else if (pin.length < 8) pin += k; renderDots(); }
addEventListener('keydown', e => { if (!$('#lock').classList.contains('on')) return; if (/^[0-9]$/.test(e.key)) pressKey(e.key); else if (e.key === 'Backspace') pressKey('⌫'); else if (e.key === 'Enter') pressKey('✓'); });
let failsLocal = 0;
async function tryUnlock() {
  const p = pin; pin = ''; renderDots(); $('#lockMsg').textContent = 'Verificando no servidor...';
  const { data, error } = await sb.rpc('unlock_with_pin', { p_pin: p });
  if (error) { $('#lockMsg').textContent = 'Erro: ' + error.message; return; }
  if (data.ok) { failsLocal = 0; stopAlarm(); beep(660, .08); beep(990, .15); unlocked = true; unlockedUntil = Date.now() + data.minutes * 60000; enterApp(true); return; }
  renderDots(true); beep(200, .3, 'square');
  if (data.reason === 'lockout' || data.wait > 0) { lockoutUntil = Date.now() + data.wait * 1000; $('#lockMsg').textContent = `Muitas tentativas. Bloqueado por ${data.wait}s`; if (S.voice) say('Acesso negado. Sistema bloqueado temporariamente.'); }
  else $('#lockMsg').textContent = `PIN incorreto (${data.attempts})`;
  if (S.pinShot && data.reason === 'wrong') { if (!Cam.stream) await Cam.start(); setTimeout(() => intrusion('PIN errado ' + data.attempts + 'x — foto de quem tentou'), 700); }
}
async function lockNow(reason) {
  unlocked = false; stopWake(); try { speechSynthesis.cancel(); } catch { }
  await sb.rpc('lock_now'); wipePrivateDOM(); lockScreen();
  if (reason) toast(reason);
}
function lockScreen() { pin = ''; buildPad(); show('lock'); $('#lockMsg').textContent = 'Digite o PIN para desbloquear'; if (S.armed) { arm(); } setArmUI(); }
function wipePrivateDOM() { ['#chatLog', '#taskList', '#noteList', '#memList', '#shots', '#evList', '#dEvents', '#remList', '#evList2', '#inspList', '#actList', '#adAudit', '#dRem'].forEach(s => { const e = $(s); if (e) e.innerHTML = ''; }); convId = null; }
function enterApp(fresh) {
  show('app'); if (S.armed) { S.armed = false; saveS(); logEvent('info', 'Sentinela desarmada ao desbloquear'); } setArmUI();
  const g = period() + ', ' + PROFILE.name + '.'; $('#greet').textContent = g;
  if (fresh && S.voice) say(g + ' Bem-vindo de volta. Todos os sistemas operacionais.');
  refreshAll(); resetIdle(); if (S.wake) startWake(); subscribeRealtime(); checkAI();
}
$('#armBtn').onclick = () => { if (S.armed) { $('#lockMsg').textContent = 'Para desarmar, desbloqueie com o PIN'; return; } arm(); };
$('#lockNow').onclick = () => lockNow();
$('#armFromPanel').onclick = async () => { if (await arm()) lockNow('Sentinela armada'); };
$('#fsBtn').onclick = () => { const el = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.())?.catch?.(() => { }); };
/* expiração da sessão e inatividade */
setInterval(() => { if (unlocked && unlockedUntil && Date.now() > unlockedUntil) lockNow('Sessão expirada. Desbloqueie novamente.');
  if (unlocked) { const m = Math.max(0, Math.round((unlockedUntil - Date.now()) / 60000)); $('#hSess').textContent = '⏱ ' + m + ' min'; } }, 5000);
let idleT = null; function resetIdle() { clearTimeout(idleT); if (unlocked && S.auto > 0) idleT = setTimeout(async () => { await arm(); lockNow('Bloqueio automático por inatividade'); }, S.auto * 60000); }
['mousemove', 'keydown', 'touchstart', 'click'].forEach(e => addEventListener(e, () => unlocked && resetIdle(), { passive: true }));

/* ================= RELÓGIOS / STATUS ================= */
function tick() { const n = new Date(), hm = n.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('#lockClock').textContent = hm; $('#lockDate').textContent = n.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }); $('#hClock').textContent = n.toLocaleTimeString('pt-BR'); $('#dClock').textContent = hm; $('#dDate').textContent = n.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  $('#dWorld').innerHTML = [['Brasília', 'America/Sao_Paulo'], ['Nova York', 'America/New_York'], ['Londres', 'Europe/London'], ['Lisboa', 'Europe/Lisbon'], ['Tóquio', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai']].map(([c, z]) => `${c}: <b>${n.toLocaleTimeString('pt-BR', { timeZone: z, hour: '2-digit', minute: '2-digit' })}</b>`).join('<br>'); }
setInterval(tick, 1000); tick();
function net() { const on = navigator.onLine; $('#hNet').className = 'dot' + (on ? '' : ' red'); $('#hNetT').textContent = on ? 'ONLINE' : 'OFFLINE'; if (!on) setCloud('offline'); else if (CLOUD.state === 'offline') setCloud('idle'); }
addEventListener('online', () => { net(); toast('Conexão restabelecida'); }); addEventListener('offline', () => { net(); toast('Sem internet', 1); }); net();
if (navigator.getBattery) navigator.getBattery().then(b => { const u = () => $('#hBat').textContent = '🔋 ' + Math.round(b.level * 100) + '%' + (b.charging ? '⚡' : ''); u(); b.onlevelchange = u; b.onchargingchange = u; });
function applyTheme() { document.body.classList.toggle('light', S.theme === 'light'); }
$('#themeBtn').onclick = () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; saveS(); applyTheme(); }; applyTheme();

/* ================= NAV ================= */
const VIEWS = { dash: refreshDash, tasks: renderTasks, agenda: renderAgenda, notes: renderNotes, memory: renderMem, log: renderLog, sst: renderSST, prompts: renderPrompts, catalog: renderCatalog, admin: renderAdmin, settings: renderSettings };
$$('#nav button').forEach(b => b.onclick = () => { if (!unlocked) return; $$('#nav button').forEach(x => x.classList.remove('act')); b.classList.add('act'); $$('section.view').forEach(v => v.classList.remove('on')); $('#v-' + b.dataset.v).classList.add('on'); beep(900, .03); VIEWS[b.dataset.v]?.(); });
function go(v) { $(`#nav button[data-v="${v}"]`)?.click(); }
function refreshAll() { refreshDash(); loadFinance(); loadWeather(true); }

/* ================= PAINEL ================= */
async function refreshDash() {
  if (!unlocked) return;
  const [t, a, r, ev] = await Promise.all([
    sb.from('tasks').select('title,priority').eq('done', false).eq('archived', false).order('priority', { ascending: false }),
    sb.from('security_events').select('created_at', { count: 'exact' }).eq('type', 'alert').order('created_at', { ascending: false }).limit(1),
    sb.from('reminders').select('text,remind_at').eq('sent', false).order('remind_at').limit(5),
    sb.from('security_events').select('type,message,created_at').order('created_at', { ascending: false }).limit(8)]);
  if (t.error) { $('#hDB').className = 'dot red'; return; } $('#hDB').className = 'dot';
  $('#dTasks').textContent = t.data.length; $('#dTasksNext').textContent = t.data[0] ? 'Próxima: ' + t.data[0].title : 'Tudo em dia';
  $('#dIntr').textContent = a.count ?? 0; $('#dIntrLast').textContent = a.data?.[0] ? 'Último: ' + fmtT(a.data[0].created_at) : 'Nenhum alerta';
  $('#dRem').innerHTML = (r.data || []).map(x => `<div class="item"><span class="t">${esc(x.text)}</span><small>${fmtT(x.remind_at)}</small></div>`).join('') || '<div class="mini">Nenhum</div>';
  $('#dEvents').innerHTML = (ev.data || []).map(e => `<div class="item"><i class="dot ${e.type === 'alert' || e.type === 'warn' ? 'red' : e.type === 'ok' ? '' : 'off'}"></i><span class="t">${esc(e.message)}</span><small>${fmtT(e.created_at)}</small></div>`).join('') || '<div class="mini">Sem eventos</div>';
  $('#greetSub').textContent = `${t.data.length} tarefa(s) pendente(s) · ${a.count ?? 0} alerta(s) · IA ${aiReady ? 'online' : aiReady === false ? 'aguardando configuração' : 'verificando'}`;
  $('#dSys').innerHTML = `Usuário: ${esc(USER?.email)}<br>Núcleos: ${navigator.hardwareConcurrency || '?'} · RAM: ${navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '?'}<br>Tela: ${screen.width}×${screen.height}<br>Banco: Supabase (sa-east-1)`;
}
let WX = null, FIN = null;
async function loadFinance() { try { const r = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL'); const j = await r.json(); FIN = j;
  const f = (k, n) => j[k] ? `${n}: <b>R$ ${(+j[k].bid).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b> <small style="color:${+j[k].pctChange >= 0 ? 'var(--ok)' : 'var(--w)'}">${(+j[k].pctChange).toFixed(2)}%</small>` : '';
  $('#dFin').innerHTML = [f('USDBRL', 'Dólar'), f('EURBRL', 'Euro'), f('BTCBRL', 'Bitcoin')].join('<br>'); $('#dFinUpd').textContent = 'Fonte: AwesomeAPI · ' + new Date().toLocaleTimeString('pt-BR'); }
  catch { $('#dFin').textContent = 'Provedor de cotações indisponível agora.'; } }
setInterval(() => unlocked && loadFinance(), 5 * 60000);
const WCODE = { 0: 'céu limpo', 1: 'poucas nuvens', 2: 'parcialmente nublado', 3: 'nublado', 45: 'neblina', 48: 'neblina', 51: 'garoa', 53: 'garoa', 55: 'garoa forte', 61: 'chuva fraca', 63: 'chuva', 65: 'chuva forte', 80: 'pancadas', 81: 'pancadas', 82: 'pancadas fortes', 95: 'trovoadas', 96: 'trovoadas com granizo', 99: 'trovoadas com granizo' };
function loadWeather(silent) { if (!navigator.geolocation) return; if (!silent) $('#dWeatherT').textContent = 'Localizando...';
  navigator.geolocation.getCurrentPosition(async p => { try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&forecast_days=2&timezone=auto`); WX = await r.json(); const c = WX.current, d = WX.daily;
    $('#dWeather').textContent = Math.round(c.temperature_2m) + '°C'; $('#dWeatherT').innerHTML = `${WCODE[c.weather_code] || ''} · Umidade ${c.relative_humidity_2m}% · Vento ${Math.round(c.wind_speed_10m)} km/h<br>Amanhã: ${Math.round(d.temperature_2m_min[1])}–${Math.round(d.temperature_2m_max[1])}°C, ${WCODE[d.weather_code[1]] || ''}, chuva ${d.precipitation_probability_max[1]}%<br><small>Open-Meteo · ${new Date().toLocaleTimeString('pt-BR')}</small>`; } catch { $('#dWeatherT').textContent = 'Provedor de clima indisponível'; } }, () => { if (!silent) $('#dWeatherT').textContent = 'Permissão de localização negada'; }, { timeout: 10000 }); }
$('#wBtn').onclick = () => loadWeather(false);
$('#dashBrief').onclick = async () => { const { data: t } = await sb.from('tasks').select('id').eq('done', false).eq('archived', false); const { count } = await sb.from('security_events').select('id', { count: 'exact', head: true }).eq('type', 'alert').gte('created_at', new Date(Date.now() - 86400e3).toISOString());
  let s = `${period()}, ${PROFILE.name}. São ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Você tem ${t?.length || 0} tarefas pendentes e ${count || 0} alertas de segurança nas últimas 24 horas.`;
  if (WX) s += ` Agora faz ${Math.round(WX.current.temperature_2m)} graus.`; if (FIN?.USDBRL) s += ` O dólar está em ${(+FIN.USDBRL.bid).toFixed(2).replace('.', ',')} reais.`; say(s); };

/* ================= JARVIS IA ================= */
async function checkAI() { // testa a função sem gastar tokens: mensagem vazia retorna 400 se a função está viva
  try { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(SB_URL + '/functions/v1/jarvis-ai', { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token, apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: '' }) });
    aiReady = null; $('#hAI').className = r.status === 400 ? 'dot yel' : 'dot red'; } catch { aiReady = false; $('#hAI').className = 'dot red'; } }
function addMsg(text, who, extra = {}) { const d = document.createElement('div'); d.className = 'msg ' + who + (extra.err ? ' err' : '');
  d.innerHTML = (who === 'j' ? '<b>JARVIS</b>' : '') + esc(text) + (extra.sources?.length ? `<div class="src">Fontes:${extra.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}${s.date ? ' · ' + esc(s.date) : ''}</a>`).join('')}</div>` : '');
  $('#chatLog').appendChild(d); $('#chatLog').scrollTop = 1e9; return d; }
let pendingDoc = null;
$('#docFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 300000) return toast('Arquivo muito grande (máx. 300 KB de texto)', 1); pendingDoc = { name: f.name, text: await f.text() }; $('#docTag').style.display = 'block'; $('#docTag').innerHTML = `📎 ${esc(f.name)} anexado <a href="#" id="docX" style="color:var(--w)">remover</a>`; $('#docX').onclick = ev => { ev.preventDefault(); pendingDoc = null; $('#docTag').style.display = 'none'; }; e.target.value = ''; };
async function callAI(message, document) {
  const { data: { session } } = await sb.auth.getSession(); if (!session) throw new Error('Sessão expirada');
  const r = await fetch(SB_URL + '/functions/v1/jarvis-ai', { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token, apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ message, document, conversation_id: convId }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.error || ('Erro ' + r.status)); e.code = j.code; e.status = r.status; throw e; } return j;
}
async function sendChat(raw) {
  const text = String(raw ?? $('#chatIn').value).trim(); if (!text) return; $('#chatIn').value = ''; addMsg(text + (pendingDoc ? `  📎${pendingDoc.name}` : ''), 'u');
  if (!$('#v-chat').classList.contains('on')) go('chat');
  setCloud(/pesquis|notici|cotac|hoje|atual/i.test(text) ? 'search' : 'think');
  const doc = pendingDoc?.text; pendingDoc = null; $('#docTag').style.display = 'none';
  try { const j = await callAI(text, doc); aiReady = true; $('#hAI').className = 'dot'; convId = j.conversation_id;
    addMsg(j.reply, 'j', { sources: j.sources }); setCloud('idle'); if (S.tts) say(j.reply);
    for (const a of j.actions || []) await clientAction(a); refreshDash();
  } catch (e) {
    if (e.code === 'no_key' || e.status === 503) { aiReady = false; $('#hAI').className = 'dot yel'; const local = await localBrain(text); addMsg(local + '\n\n(IA completa aguardando configuração da chave do Claude: modo offline.)', 'j'); setCloud('idle'); if (S.tts) say(local); }
    else if (e.status === 423) { addMsg('Sessão bloqueada pelo servidor.', 'j', { err: 1 }); lockNow(); }
    else { addMsg('Falha: ' + e.message, 'j', { err: 1 }); setCloud('error'); setTimeout(() => setCloud('idle'), 2500); }
  }
}
async function clientAction(a) {
  setCloud('exec');
  if (a.acao === 'bloquear') { if (confirm('O JARVIS quer bloquear o sistema agora. Confirmar?')) await lockNow(); }
  else if (a.acao === 'armar_sentinela') { if (confirm('Armar a sentinela e bloquear o sistema?')) { if (await arm()) lockNow(); } }
  else if (a.acao === 'abrir_modulo') { const map = { painel: 'dash', tarefas: 'tasks', agenda: 'agenda', notas: 'notes', memoria: 'memory', 'memória': 'memory', sst: 'sst', sentinela: 'sentinel', ocorrencias: 'log', 'ocorrências': 'log', prompts: 'prompts', tradutor: 'translate', admin: 'admin', configuracoes: 'settings', 'configurações': 'settings' }; const k = (a.alvo || '').toLowerCase(); const v = map[k] || Object.entries(map).find(([n]) => k.includes(n))?.[1]; if (v) go(v); }
  else if (a.acao === 'musica') { window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(a.alvo || 'música'), '_blank'); }
  else if (a.acao === 'recarregar_lembretes') { loadReminders(); }
  setTimeout(() => CLOUD.state === 'exec' && setCloud('idle'), 800);
}
/* cérebro local (offline / sem chave) */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(ok |ei |e ai )?(jarvis|javis)[, ]*/, '').trim();
async function localBrain(raw) { const q = norm(raw); let m;
  if (/^(oi|ola|bom dia|boa tarde|boa noite)/.test(q)) return period() + ', ' + PROFILE.name + '. Em que posso ajudar?';
  if (/horas/.test(q)) return 'Agora são ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '.';
  if (/(dia|data).*hoje/.test(q)) return 'Hoje é ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.';
  if (m = q.match(/(?:adicionar|adiciona|criar|cria|nova) tarefa (.+)/)) { await sb.from('tasks').insert({ title: m[1], priority: /urgente|critica/.test(m[1]) ? 3 : 1 }); return 'Tarefa adicionada: ' + m[1] + '.'; }
  if (/tarefas/.test(q)) { const { data } = await sb.from('tasks').select('title').eq('done', false).eq('archived', false); return data?.length ? `Você tem ${data.length} tarefa(s): ${data.map(x => x.title).join('; ')}.` : 'Nenhuma tarefa pendente.'; }
  if (m = q.match(/^(?:anotar|anota|nota) (?:que )?(.+)/)) { await sb.from('notes').insert({ title: 'Nota de voz', body: m[1] }); return 'Anotado.'; }
  if (/armar|sentinela|vigiar/.test(q)) { setTimeout(async () => { if (await arm()) lockNow(); }, 1200); return 'Ativando a sentinela e bloqueando.'; }
  if (/bloque/.test(q)) { setTimeout(() => lockNow(), 1000); return 'Bloqueando o sistema.'; }
  if (/dolar|cotac/.test(q) && FIN?.USDBRL) return `Dólar a R$ ${(+FIN.USDBRL.bid).toFixed(2).replace('.', ',')}.`;
  if (/clima|tempo|temperatura/.test(q) && WX) return `Agora faz ${Math.round(WX.current.temperature_2m)} graus. Amanhã, entre ${Math.round(WX.daily.temperature_2m_min[1])} e ${Math.round(WX.daily.temperature_2m_max[1])} graus.`;
  if (/alerta|invas|intrus/.test(q)) { const { data } = await sb.from('security_events').select('message,created_at').eq('type', 'alert').order('created_at', { ascending: false }).limit(1); return data?.[0] ? `Último alerta: ${data[0].message}, em ${fmtT(data[0].created_at)}.` : 'Nenhuma invasão registrada.'; }
  if (m = q.match(/(?:tocar|toque|musica) (.+)/)) { window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(m[1]), '_blank'); return 'Abrindo ' + m[1] + ' no YouTube.'; }
  return 'Sem a IA configurada eu só entendo comandos básicos: hora, data, tarefas, notas, clima, dólar, alertas, bloquear e armar a sentinela.'; }
$('#chatSend').onclick = () => sendChat(); $('#chatIn').onkeydown = e => { if (e.key === 'Enter') sendChat(); };
$('#voiceOrb').onclick = () => startListen();
$('#stopTalk').onclick = () => { speechSynthesis.cancel(); setCloud('idle'); };
$('#newConv').onclick = () => { convId = null; $('#chatLog').innerHTML = ''; addMsg('Nova conversa iniciada.', 'j'); };
$('#ttsOn').onchange = e => { S.tts = e.target.checked; saveS(); };
$('#wakeOn').onchange = e => { S.wake = e.target.checked; saveS(); S.wake ? startWake() : stopWake(); toast(S.wake ? 'Diga "Ei JARVIS" a qualquer momento (microfone ativo)' : 'Escuta desligada'); };
$('#contOn').onchange = e => { S.cont = e.target.checked; saveS(); };
$('#voiceSel').onchange = e => { S.voiceName = voices[e.target.selectedIndex]?.name || ''; saveS(); say('Voz selecionada.'); };
$('#volR').oninput = e => { S.vol = +e.target.value; saveS(); };

/* ================= LEMBRETES (aparelho aberto) ================= */
let remCache = [];
async function loadReminders() { if (!unlocked) return; const { data } = await sb.from('reminders').select('*').eq('sent', false).order('remind_at'); remCache = data || []; }
setInterval(async () => { if (!unlocked) return; const now = Date.now(); for (const r of remCache.filter(r => new Date(r.remind_at).getTime() <= now)) {
  await sb.from('reminders').update({ sent: true }).eq('id', r.id); beep(880, .25); beep(660, .3); toast('⏰ ' + r.text); say('Lembrete, ' + PROFILE.name + ': ' + r.text);
  if ('Notification' in window && Notification.permission === 'granted') new Notification('JARVIS · Lembrete', { body: r.text }); }
  remCache = remCache.filter(r => new Date(r.remind_at).getTime() > now); }, 20000);
setInterval(loadReminders, 120000);

/* ================= TAREFAS ================= */
async function renderTasks() {
  const f = $('#taskFilter').value; let q = sb.from('tasks').select('*').order('done').order('priority', { ascending: false }).order('created_at');
  if (f === 'open') q = q.eq('done', false).eq('archived', false); else if (f === 'done') q = q.eq('done', true).eq('archived', false); else if (f === 'arch') q = q.eq('archived', true); else q = q.eq('archived', false);
  const { data, error } = await q; if (error) return toast(error.message, 1);
  const s = $('#taskSearch').value.toLowerCase(); const col = { 1: 'var(--c)', 2: 'var(--y)', 3: 'var(--w)' };
  const list = data.filter(x => (x.title + (x.category || '')).toLowerCase().includes(s)); const roots = list.filter(x => !x.parent_id || !list.find(y => y.id === x.parent_id));
  const row = (x, sub) => `<div class="item ${x.done ? 'done' : ''}" style="${sub ? 'margin-left:26px' : ''}"><input type="checkbox" ${x.done ? 'checked' : ''} data-tg="${x.id}" style="width:auto"><i class="dot" style="background:${col[x.priority]};box-shadow:0 0 8px ${col[x.priority]}"></i><span class="t">${esc(x.title)}${x.category ? ` <span class="chip">${esc(x.category)}</span>` : ''}</span><small>${x.due_date ? '📅 ' + fmtD(x.due_date) : ''}</small>${sub ? '' : `<button class="x" data-sub="${x.id}" title="Subtarefa">＋</button>`}<button class="x" data-ar="${x.id}" title="Arquivar">${x.archived ? '↩' : '🗄'}</button><button class="x warn" data-dt="${x.id}">✕</button></div>`;
  $('#taskList').innerHTML = roots.map(x => row(x) + list.filter(y => y.parent_id === x.id).map(y => row(y, 1)).join('')).join('') || '<div class="mini">Nenhuma tarefa aqui.</div>';
  $$('[data-tg]').forEach(c => c.onchange = async () => { await sb.from('tasks').update({ done: c.checked }).eq('id', c.dataset.tg); renderTasks(); refreshDash(); });
  $$('[data-dt]').forEach(b => b.onclick = async () => { if (!confirm('Excluir esta tarefa?')) return; await sb.from('tasks').delete().eq('id', b.dataset.dt); renderTasks(); refreshDash(); });
  $$('[data-ar]').forEach(b => b.onclick = async () => { const t = data.find(x => x.id == b.dataset.ar); await sb.from('tasks').update({ archived: !t.archived }).eq('id', t.id); renderTasks(); });
  $$('[data-sub]').forEach(b => b.onclick = async () => { const t = prompt('Subtarefa:'); if (t) { await sb.from('tasks').insert({ title: t, parent_id: +b.dataset.sub }); renderTasks(); } });
}
$('#taskAdd').onclick = async () => { const t = $('#taskIn').value.trim(); if (!t) return; const { error } = await sb.from('tasks').insert({ title: t, priority: +$('#taskPri').value, category: $('#taskCat').value.trim() || null, due_date: $('#taskDue').value || null }); if (error) return toast(error.message, 1); $('#taskIn').value = ''; renderTasks(); refreshDash(); };
$('#taskIn').onkeydown = e => { if (e.key === 'Enter') $('#taskAdd').click(); }; $('#taskSearch').oninput = renderTasks; $('#taskFilter').onchange = renderTasks;

/* ================= AGENDA ================= */
let calMonth = new Date(); calMonth.setDate(1); let calSel = null;
async function renderAgenda() {
  await loadReminders();
  $('#remList').innerHTML = remCache.map(r => `<div class="item"><span class="t">⏰ ${esc(r.text)}</span><small>${fmtT(r.remind_at)}</small><button class="x warn" data-dr="${r.id}">✕</button></div>`).join('') || '<div class="mini">Nenhum lembrete futuro.</div>';
  $$('[data-dr]').forEach(b => b.onclick = async () => { await sb.from('reminders').delete().eq('id', b.dataset.dr); renderAgenda(); });
  const y = calMonth.getFullYear(), m = calMonth.getMonth(); const start = new Date(y, m, 1), end = new Date(y, m + 1, 1);
  const { data: evs } = await sb.from('events').select('*').gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString()).order('starts_at');
  const items = [...(evs || []).map(e => ({ d: new Date(e.starts_at), t: e.title + (e.location ? ' · ' + e.location : ''), id: e.id, k: 'ev' })), ...remCache.filter(r => { const d = new Date(r.remind_at); return d >= start && d < end; }).map(r => ({ d: new Date(r.remind_at), t: '⏰ ' + r.text, k: 'rem' }))];
  $('#calTitle').textContent = 'CALENDÁRIO · ' + start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase();
  const days = new Date(y, m + 1, 0).getDate(), off = start.getDay(), today = new Date();
  let h = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => `<div class="h">${d}</div>`).join('') + '<div style="border:0"></div>'.repeat(off);
  for (let d = 1; d <= days; d++) { const has = items.some(i => i.d.getDate() === d); const isT = today.getFullYear() === y && today.getMonth() === m && today.getDate() === d; h += `<div data-day="${d}" class="${isT ? 'today' : ''} ${has ? 'has' : ''} ${calSel === d ? 'sel' : ''}">${d}</div>`; }
  $('#cal').innerHTML = h; $$('#cal [data-day]').forEach(el => el.onclick = () => { calSel = +el.dataset.day; renderAgenda(); });
  const shown = items.filter(i => !calSel || i.d.getDate() === calSel).sort((a, b) => a.d - b.d);
  $('#evList2').innerHTML = shown.map(i => `<div class="item"><span class="t">${esc(i.t)}</span><small>${fmtT(i.d)}</small>${i.k === 'ev' ? `<button class="x warn" data-de="${i.id}">✕</button>` : ''}</div>`).join('') || '<div class="mini">Nada neste período.</div>';
  $$('[data-de]').forEach(b => b.onclick = async () => { await sb.from('events').delete().eq('id', b.dataset.de); renderAgenda(); });
}
$('#calPrev').onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); calSel = null; renderAgenda(); };
$('#calNext').onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); calSel = null; renderAgenda(); };
$('#remAt').value = toLocalInput(new Date(Date.now() + 3600e3));
$('#remAdd').onclick = async () => { const t = $('#remText').value.trim(), at = $('#remAt').value; if (!t || !at) return toast('Preencha o texto e a hora', 1); const { error } = await sb.from('reminders').insert({ text: t, remind_at: new Date(at).toISOString() }); if (error) return toast(error.message, 1); $('#remText').value = ''; toast('Lembrete criado'); if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); renderAgenda(); };
$('#evAdd').onclick = async () => { const t = $('#evTitle').value.trim(), s = $('#evStart').value; if (!t || !s) return toast('Título e início são obrigatórios', 1); const { error } = await sb.from('events').insert({ title: t, starts_at: new Date(s).toISOString(), ends_at: $('#evEnd').value ? new Date($('#evEnd').value).toISOString() : null, location: $('#evLoc').value.trim() || null }); if (error) return toast(error.message, 1); $('#evTitle').value = ''; toast('Compromisso salvo'); renderAgenda(); };

/* ================= NOTAS ================= */
async function renderNotes() { const { data } = await sb.from('notes').select('*').order('created_at', { ascending: false }); const q = $('#noteSearch').value.toLowerCase();
  $('#noteList').innerHTML = (data || []).filter(x => ((x.title || '') + x.body).toLowerCase().includes(q)).map(x => `<div class="item" style="flex-direction:column;align-items:stretch"><div class="row" style="justify-content:space-between"><b>${esc(x.title || 'Sem título')}</b><button class="x warn" data-dn="${x.id}">✕</button></div><div class="mini" style="white-space:pre-wrap">${esc(x.body)}</div><small>${fmtT(x.created_at)}</small></div>`).join('') || '<div class="mini">Nenhuma nota</div>';
  $$('[data-dn]').forEach(b => b.onclick = async () => { if (!confirm('Excluir esta nota?')) return; await sb.from('notes').delete().eq('id', b.dataset.dn); renderNotes(); }); }
$('#noteSave').onclick = async () => { const t = $('#noteTitle').value, b = $('#noteBody').value; if (!t && !b) return; const { error } = await sb.from('notes').insert({ title: t || null, body: b }); if (error) return toast(error.message, 1); $('#noteTitle').value = ''; $('#noteBody').value = ''; toast('Nota salva na nuvem'); renderNotes(); };
$('#noteSearch').oninput = renderNotes;

/* ================= MEMÓRIA ================= */
const CATN = { curto_prazo: 'Curto prazo', longo_prazo: 'Longo prazo', projetos: 'Projetos', profissional: 'Profissional', tarefas: 'Tarefas', contextual: 'Contextual', preferencias: 'Preferências' };
async function renderMem() { const { data } = await sb.from('memories').select('*').order('updated_at', { ascending: false }); const q = $('#memSearch').value.toLowerCase();
  $('#memList').innerHTML = (data || []).filter(x => x.content.toLowerCase().includes(q)).map(x => `<div class="item"><span class="chip">${CATN[x.category]}</span><span class="t">${esc(x.content)}</span><small>${fmtT(x.updated_at)}</small><button class="x" data-em="${x.id}">✎</button><button class="x warn" data-dm="${x.id}">✕</button></div>`).join('') || '<div class="mini">O JARVIS ainda não guardou nenhuma memória.</div>';
  $$('[data-dm]').forEach(b => b.onclick = async () => { await sb.from('memories').delete().eq('id', b.dataset.dm); renderMem(); });
  $$('[data-em]').forEach(b => b.onclick = async () => { const m = data.find(x => x.id == b.dataset.em); const t = prompt('Editar memória:', m.content); if (t !== null && t.trim()) { await sb.from('memories').update({ content: t.trim(), updated_at: new Date().toISOString() }).eq('id', m.id); renderMem(); } }); }
$('#memAdd').onclick = async () => { const t = $('#memIn').value.trim(); if (!t) return; const { error } = await sb.from('memories').insert({ content: t, category: $('#memCat').value }); if (error) return toast(error.message, 1); $('#memIn').value = ''; renderMem(); };
$('#memSearch').oninput = renderMem;

/* ================= OCORRÊNCIAS ================= */
async function renderLog() {
  const { data } = await sb.from('security_events').select('*').order('created_at', { ascending: false }).limit(200);
  const ev = data || []; const media = ev.filter(e => e.photo_path || e.video_path).slice(0, 40);
  const paths = media.map(e => e.photo_path || e.video_path); let urls = {};
  if (paths.length) { const { data: s } = await sb.storage.from('evidence').createSignedUrls(paths, 3600); (s || []).forEach(x => { if (x.signedUrl) urls[x.path] = x.signedUrl; }); }
  $('#shots').innerHTML = media.map(e => { const p = e.photo_path || e.video_path, u = urls[p]; return `<div class="shot">${e.video_path ? `<video src="${u || ''}" controls preload="metadata"></video>` : `<img src="${u || ''}" alt="evidência">`}<div>${esc(e.message)}<br><small>${fmtT(e.created_at)}</small><br>${u ? `<a href="${u}" download style="color:var(--c)">⬇ baixar</a> · ` : ''}<a href="#" data-dp="${e.id}" data-path="${esc(p)}" style="color:var(--w)">apagar</a></div></div>`; }).join('') || '<div class="card mini">Nenhuma evidência. Arme a sentinela e bloqueie a tela para testar.</div>';
  $('#evList').innerHTML = ev.map(e => `<div class="item"><i class="dot ${e.type === 'alert' || e.type === 'warn' ? 'red' : e.type === 'ok' ? '' : 'off'}"></i><span class="t">${esc(e.message)}</span><small>${fmtT(e.created_at)}</small></div>`).join('') || '<div class="mini">Sem eventos</div>';
  $$('[data-dp]').forEach(a => a.onclick = async ev2 => { ev2.preventDefault(); if (!confirm('Apagar esta evidência permanentemente?')) return; await sb.storage.from('evidence').remove([a.dataset.path]); await sb.from('security_events').delete().eq('id', a.dataset.dp); renderLog(); refreshDash(); });
}
$('#logCsv').onclick = async () => { const { data } = await sb.from('security_events').select('created_at,type,message,photo_path,video_path').order('created_at', { ascending: false }); downloadBlob('jarvis-ocorrencias.csv', toCSV(data || []), 'text/csv;charset=utf-8'); };
$('#logReport').onclick = () => { go('chat'); sendChat('Faça um relatório das ocorrências de segurança dos últimos dias, com totais, horários mais frequentes e recomendações.'); };

/* ================= SST ================= */
function buildChecklist() { const tpl = $('#inspTpl').value; $('#inspItems').innerHTML = (D.checklists[tpl] || []).map((it, i) => `<div class="ckrow"><span>${esc(it)}</span><select data-ck="${i}"><option value="C">Conforme</option><option value="NC">Não conforme</option><option value="NA">N/A</option></select></div>`).join('') + `<div class="ckrow"><input id="ckExtra" placeholder="+ item personalizado"><button class="x" id="ckAdd">＋</button></div>`;
  $('#ckAdd').onclick = () => { const v = $('#ckExtra').value.trim(); if (!v) return; D.checklists[tpl].push(v); buildChecklist(); }; }
$('#inspTpl').innerHTML = Object.keys(D.checklists).map(k => `<option>${esc(k)}</option>`).join(''); $('#inspTpl').onchange = buildChecklist; buildChecklist();
$('#inspSave').onclick = async () => { const tpl = $('#inspTpl').value; const items = (D.checklists[tpl] || []).map((it, i) => ({ item: it, status: $(`[data-ck="${i}"]`)?.value || 'C' })); const nc = items.filter(i => i.status === 'NC');
  const { data, error } = await sb.from('inspections').insert({ kind: tpl, sector: $('#inspSector').value.trim() || null, inspector: $('#inspBy').value.trim() || PROFILE.name, items, nonconformities: nc.length, notes: $('#inspNotes').value.trim() || null, status: nc.length ? 'aberta' : 'concluida' }).select('id').single();
  if (error) return toast(error.message, 1);
  if (nc.length) await sb.from('corrective_actions').insert(nc.map(n => ({ inspection_id: data.id, description: 'Corrigir: ' + n.item, due_date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10) })));
  toast(`Inspeção registrada${nc.length ? ` com ${nc.length} não conformidade(s) e plano de ação` : ''}`); $('#inspNotes').value = ''; buildChecklist(); renderSST(); };
async function renderSST() {
  const [ins, act, dds] = await Promise.all([sb.from('inspections').select('*').order('created_at', { ascending: false }).limit(100), sb.from('corrective_actions').select('*').eq('done', false).order('due_date'), sb.from('dds_records').select('*').order('created_at', { ascending: false }).limit(30)]);
  const I = ins.data || [], A = act.data || [], DD = dds.data || []; const ncTot = I.reduce((a, b) => a + b.nonconformities, 0); const late = A.filter(a => a.due_date && a.due_date < new Date().toISOString().slice(0, 10)).length;
  $('#sstKpi').innerHTML = `Inspeções registradas: <b>${I.length}</b><br>Não conformidades: <b>${ncTot}</b><br>Ações corretivas abertas: <b>${A.length}</b> (<span style="color:var(--w)">${late} atrasada(s)</span>)<br>DDS registrados: <b>${DD.length}</b><br>Índice de conformidade: <b>${I.length ? Math.round(100 * (1 - ncTot / Math.max(1, I.reduce((a, b) => a + (b.items?.length || 0), 0)))) : 100}%</b>`;
  $('#actList').innerHTML = A.map(a => `<div class="item"><input type="checkbox" data-ac="${a.id}" style="width:auto"><span class="t">${esc(a.description)}</span><small>${a.due_date ? '📅 ' + fmtD(a.due_date) : ''}</small></div>`).join('') || '<div class="mini">Nenhuma ação pendente 👍</div>';
  $$('[data-ac]').forEach(c => c.onchange = async () => { await sb.from('corrective_actions').update({ done: true }).eq('id', c.dataset.ac); renderSST(); });
  $('#inspList').innerHTML = [...I.map(i => ({ ts: i.created_at, h: `<div class="item"><span class="chip ${i.status === 'aberta' ? 'requer_config' : 'ativo'}">${i.status}</span><span class="t"><b>${esc(i.kind)}</b> · ${esc(i.sector || '-')} · ${esc(i.inspector || '')} · NC: ${i.nonconformities}</span><small>${fmtT(i.created_at)}</small></div>` })), ...DD.map(d => ({ ts: d.created_at, h: `<div class="item"><span class="chip">DDS</span><span class="t"><b>${esc(d.theme)}</b> · ${d.participants || 0} participantes</span><small>${fmtT(d.created_at)}</small></div>` }))].sort((a, b) => b.ts.localeCompare(a.ts)).map(x => x.h).join('') || '<div class="mini">Sem registros.</div>';
  await renderTrainInc();
}
$('#ddsGen').onclick = async () => { const t = $('#ddsTheme').value.trim(); if (!t) return toast('Informe o tema', 1); $('#ddsGen').disabled = true; $('#ddsBody').value = 'Gerando com IA...';
  try { const j = await callAI(`Escreva um DDS de 5 minutos sobre "${t}" para equipe de campo: abertura, 3 pontos-chave práticos, um exemplo de situação real, pergunta para a equipe e fechamento. Texto corrido, sem markdown. Não salve, só me devolva o texto.`); $('#ddsBody').value = j.reply; }
  catch (e) { $('#ddsBody').value = ''; toast(e.code === 'no_key' ? 'IA ainda não configurada (chave do Claude).' : e.message, 1); } $('#ddsGen').disabled = false; };
$('#ddsSave').onclick = async () => { const t = $('#ddsTheme').value.trim(), b = $('#ddsBody').value.trim(); if (!t || !b) return toast('Tema e conteúdo são obrigatórios', 1); const { error } = await sb.from('dds_records').insert({ theme: t, content: b, participants: +$('#ddsPart').value || 0 }); if (error) return toast(error.message, 1); toast('DDS salvo'); renderSST(); };
$('#sstCsv').onclick = async () => { const { data } = await sb.from('inspections').select('created_at,kind,sector,inspector,nonconformities,status,notes,items').order('created_at', { ascending: false }); downloadBlob('jarvis-inspecoes.csv', toCSV((data || []).map(r => ({ ...r, items: (r.items || []).map(i => `${i.item}: ${i.status}`).join(' | ') }))), 'text/csv;charset=utf-8'); };
$('#sstPdf').onclick = async () => { const { data } = await sb.from('inspections').select('*').order('created_at', { ascending: false }).limit(50); const div = document.createElement('div'); div.id = 'printArea'; div.style.padding = '20px';
  div.innerHTML = `<h2>Relatório de Inspeções de SST</h2><p>Gerado por JARVIS ULTIMATE AI em ${new Date().toLocaleString('pt-BR')} · ${esc(PROFILE.name)}</p>` + (data || []).map(i => `<h3>${esc(i.kind)} — ${esc(i.sector || '')} — ${fmtT(i.created_at)}</h3><p>Inspetor: ${esc(i.inspector || '')} · Status: ${i.status} · NC: ${i.nonconformities}</p><ul>${(i.items || []).map(x => `<li>${esc(x.item)}: <b>${x.status}</b></li>`).join('')}</ul>${i.notes ? `<p>Obs.: ${esc(i.notes)}</p>` : ''}`).join('') + '<p><small>Documento de apoio. Não substitui avaliação de profissional habilitado.</small></p>';
  document.body.appendChild(div); window.print(); setTimeout(() => div.remove(), 1000); };


/* SST: treinamentos e incidentes */
const SEV = { quase_acidente: 'Quase acidente', leve: 'Leve', moderado: 'Moderado', grave: 'Grave' };
async function renderTrainInc() {
  const today = new Date().toISOString().slice(0, 10), soon = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const [tr, inc] = await Promise.all([sb.from('training_records').select('*').order('valid_until', { nullsFirst: false }), sb.from('incidents').select('*').order('occurred_at', { ascending: false }).limit(50)]);
  $('#trList').innerHTML = (tr.data || []).map(t => { const st = !t.valid_until ? '' : t.valid_until < today ? '<span class="chip" style="color:var(--w)">VENCIDO</span>' : t.valid_until <= soon ? '<span class="chip requer_config">vence em breve</span>' : '<span class="chip ativo">válido</span>';
    return `<div class="item"><span class="t"><b>${esc(t.employee)}</b> · ${esc(t.training)} ${st}</span><small>${t.valid_until ? 'até ' + fmtD(t.valid_until) : fmtD(t.completed_on)}</small><button class="x warn" data-dtr="${t.id}">✕</button></div>`; }).join('') || '<div class="mini">Nenhum treinamento registrado.</div>';
  $$('[data-dtr]').forEach(b => b.onclick = async () => { if (!confirm('Excluir registro?')) return; await sb.from('training_records').delete().eq('id', b.dataset.dtr); renderTrainInc(); });
  $('#incList').innerHTML = (inc.data || []).map(i => `<div class="item" style="flex-direction:column;align-items:stretch"><div class="row" style="justify-content:space-between"><span><span class="chip ${i.severity === 'grave' ? '' : 'requer_config'}" style="${i.severity === 'grave' ? 'color:var(--w)' : ''}">${SEV[i.severity]}</span> <b>${esc(i.location || '')}</b> · <span class="chip">${i.status}</span></span><small>${fmtT(i.occurred_at)}</small></div><div class="mini">${esc(i.description)}</div>${i.root_cause ? `<div class="mini"><b>Causa raiz:</b> ${esc(i.root_cause)}</div>` : ''}<div class="row"><button class="x" data-inv="${i.id}">🧠 INVESTIGAR COM IA</button><button class="x" data-rc="${i.id}">✎ CAUSA RAIZ</button>${i.status !== 'encerrado' ? `<button class="x" data-cl="${i.id}">✔ ENCERRAR</button>` : ''}</div></div>`).join('') || '<div class="mini">Nenhum incidente registrado.</div>';
  const I = inc.data || [];
  $$('[data-inv]').forEach(b => b.onclick = () => { const i = I.find(x => x.id == b.dataset.inv); go('chat'); sendChat(`Me ajude a investigar este incidente usando a técnica dos 5 porquês e proponha ações corretivas (5W2H). Local: ${i.location || '-'}. Gravidade: ${SEV[i.severity]}. Descrição: ${i.description}`); });
  $$('[data-rc]').forEach(b => b.onclick = async () => { const i = I.find(x => x.id == b.dataset.rc); const t = prompt('Causa raiz identificada:', i.root_cause || ''); if (t !== null) { await sb.from('incidents').update({ root_cause: t, status: i.status === 'aberto' ? 'investigando' : i.status }).eq('id', i.id); renderTrainInc(); } });
  $$('[data-cl]').forEach(b => b.onclick = async () => { await sb.from('incidents').update({ status: 'encerrado' }).eq('id', b.dataset.cl); renderTrainInc(); });
  const venc = (tr.data || []).filter(t => t.valid_until && t.valid_until < today).length;
  $('#sstKpi').innerHTML += `<br>Treinamentos vencidos: <b style="color:${venc ? 'var(--w)' : 'var(--ok)'}">${venc}</b><br>Incidentes abertos: <b>${I.filter(i => i.status !== 'encerrado').length}</b>`;
}
$('#trDone').value = new Date().toISOString().slice(0, 10);
$('#trAdd').onclick = async () => { const e = $('#trEmp').value.trim(), n = $('#trName').value.trim(); if (!e || !n || !$('#trDone').value) return toast('Colaborador, treinamento e data são obrigatórios', 1);
  const { error } = await sb.from('training_records').insert({ employee: e, training: n, completed_on: $('#trDone').value, valid_until: $('#trValid').value || null }); if (error) return toast(error.message, 1); $('#trEmp').value = ''; $('#trName').value = ''; toast('Treinamento registrado'); renderSST(); };
$('#incAdd').onclick = async () => { const d = $('#incDesc').value.trim(); if (!d) return toast('Descreva o ocorrido', 1); const { error } = await sb.from('incidents').insert({ location: $('#incLoc').value.trim() || null, severity: $('#incSev').value, description: d }); if (error) return toast(error.message, 1); $('#incDesc').value = ''; $('#incLoc').value = ''; toast('Incidente registrado'); renderSST(); };

/* ================= TRADUTOR ================= */
$('#trGo').onclick = async () => { const t = $('#trIn').value.trim(); if (!t) return; const to = $('#trTo').value, mode = $('#trMode').value; $('#trOut').textContent = 'Processando...';
  const p = mode === 'traduzir' ? `Traduza para ${to}. Responda só com a tradução e, numa linha final, o idioma de origem detectado.\n\n${t}` : mode === 'corrigir' ? `Corrija a gramática e a ortografia deste texto, mantendo o idioma. Mostre o texto corrigido e liste as correções.\n\n${t}` : `Explique o significado e o uso desta expressão, com exemplos:\n\n${t}`;
  try { const j = await callAI(p); $('#trOut').textContent = j.reply; } catch (e) { $('#trOut').textContent = e.code === 'no_key' ? 'O tradutor usa a IA: falta configurar a chave do Claude.' : 'Falha: ' + e.message; } };
$('#trSpeak').onclick = () => { const L = { 'inglês': 'en-US', 'espanhol': 'es-ES', 'francês': 'fr-FR', 'alemão': 'de-DE', 'italiano': 'it-IT', 'português': 'pt-BR', 'japonês': 'ja-JP', 'chinês': 'zh-CN' }; const txt = $('#trOut').textContent.split('\n')[0]; say(txt, L[$('#trTo').value]); };
$('#trMic').onclick = () => startListen(t => { $('#trIn').value = t; $('#trGo').click(); });

/* ================= PROMPTS ================= */
let myPrompts = [];
async function renderPrompts() { const { data } = await sb.from('prompts').select('*').order('created_at', { ascending: false }); myPrompts = (data || []).map(p => ({ ...p, cat: p.category, mine: true }));
  const favs = LS.get('pfav', []); const all = [...myPrompts, ...D.prompts]; const cats = [...new Set(all.map(p => p.cat))].sort();
  const cur = $('#prCat').value; $('#prCat').innerHTML = '<option value="">Todas as categorias</option>' + cats.map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
  const q = $('#prSearch').value.toLowerCase(), c = $('#prCat').value, onlyFav = $('#prFav').checked;
  const list = all.filter(p => (!c || p.cat === c) && (p.title + p.body).toLowerCase().includes(q) && (!onlyFav || (p.mine ? p.favorite : favs.includes(p.id))));
  $('#prList').innerHTML = list.map(p => { const fav = p.mine ? p.favorite : favs.includes(p.id); return `<div class="item" style="align-items:flex-start"><button class="x" data-pf="${p.id}" data-mine="${p.mine ? 1 : ''}">${fav ? '★' : '☆'}</button><span class="t"><b>${esc(p.title)}</b> <span class="chip">${esc(p.cat)}</span>${p.mine ? ' <span class="chip ativo">meu</span>' : ''}<br><span class="mini">${esc(p.body)}</span></span><button class="x" data-pr="${p.id}" data-mine="${p.mine ? 1 : ''}">▶ USAR</button><button class="x" data-pc="${p.id}" data-mine="${p.mine ? 1 : ''}" title="Duplicar/editar">⧉</button>${p.mine ? `<button class="x warn" data-pd="${p.id}">✕</button>` : ''}</div>`; }).join('') || '<div class="mini">Nenhum prompt encontrado.</div>';
  const find = (id, mine) => (mine ? myPrompts : D.prompts).find(x => String(x.id) === id);
  $$('[data-pr]').forEach(b => b.onclick = () => { const p = find(b.dataset.pr, b.dataset.mine); let body = p.body; if (body.includes('{tema}')) { const t = prompt('Preencha o {tema}:'); if (t === null) return; body = body.replaceAll('{tema}', t); } go('chat'); sendChat(body); });
  $$('[data-pf]').forEach(b => b.onclick = async () => { if (b.dataset.mine) { const p = find(b.dataset.pf, 1); await sb.from('prompts').update({ favorite: !p.favorite }).eq('id', p.id); } else { const f = LS.get('pfav', []); const i = f.indexOf(b.dataset.pf); i >= 0 ? f.splice(i, 1) : f.push(b.dataset.pf); LS.set('pfav', f); } renderPrompts(); });
  $$('[data-pc]').forEach(b => b.onclick = () => { const p = find(b.dataset.pc, b.dataset.mine); $('#prNewCat').value = p.cat; $('#prNewTitle').value = p.title + ' (cópia)'; $('#prNewBody').value = p.body; $('#prNewBody').focus(); });
  $$('[data-pd]').forEach(b => b.onclick = async () => { await sb.from('prompts').delete().eq('id', b.dataset.pd); renderPrompts(); }); }
$('#prSearch').oninput = renderPrompts; $('#prCat').onchange = renderPrompts; $('#prFav').onchange = renderPrompts;
$('#prNewSave').onclick = async () => { const c = $('#prNewCat').value.trim() || 'Meus prompts', t = $('#prNewTitle').value.trim(), b = $('#prNewBody').value.trim(); if (!t || !b) return toast('Título e texto são obrigatórios', 1); const { error } = await sb.from('prompts').insert({ category: c, title: t, body: b }); if (error) return toast(error.message, 1); $('#prNewTitle').value = ''; $('#prNewBody').value = ''; toast('Prompt salvo'); renderPrompts(); };
$('#prExport').onclick = () => downloadBlob('jarvis-prompts.json', JSON.stringify(myPrompts.map(({ category, title, body }) => ({ category, title, body })), null, 1), 'application/json');
$('#prImport').onchange = async e => { try { const arr = JSON.parse(await e.target.files[0].text()); const rows = arr.filter(p => p.title && p.body).slice(0, 500).map(p => ({ category: String(p.category || 'Importados').slice(0, 60), title: String(p.title).slice(0, 200), body: String(p.body).slice(0, 5000) })); const { error } = await sb.from('prompts').insert(rows); if (error) throw error; toast(rows.length + ' prompts importados'); renderPrompts(); } catch (err) { toast('Arquivo inválido: ' + err.message, 1); } e.target.value = ''; };

/* ================= CATÁLOGO ================= */
function renderCatalog() { const st = { ativo: 'Ativo', requer_config: 'Requer configuração', planejado: 'Planejado' }; const q = $('#catSearch').value.toLowerCase(), f = $('#catFilter').value;
  const feats = D.features.map(x => x.status === 'requer_config' && ((x.tool.startsWith('jarvis-ai') && aiReady === true)) ? { ...x, status: 'ativo' } : x);
  const list = feats.filter(x => (!f || x.status === f) && (x.name + x.desc + x.cat + x.id).toLowerCase().includes(q));
  const c = s => feats.filter(x => x.status === s).length; $('#catCount').textContent = `${feats.length} itens · ${c('ativo')} ativos · ${c('requer_config')} requerem configuração · ${c('planejado')} planejados`;
  $('#catList').innerHTML = list.map(x => `<div class="item"><small>${x.id}</small><span class="t"><b>${esc(x.name)}</b> <span class="chip">${esc(x.cat)}</span><br><span class="mini">${esc(x.desc)} · ferramenta: <code>${esc(x.tool)}</code> · permissão: ${esc(x.perm)}</span></span><span class="chip ${x.status}">${st[x.status]}</span></div>`).join(''); }
$('#catSearch').oninput = renderCatalog; $('#catFilter').onchange = renderCatalog;

/* ================= ADMIN ================= */
async function renderAdmin() {
  const day = new Date(Date.now() - 864e5).toISOString();
  const [u, au, ...counts] = await Promise.all([sb.from('api_usage').select('input_tokens,output_tokens').gte('created_at', day), sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ...['tasks', 'notes', 'memories', 'reminders', 'events', 'security_events', 'inspections', 'messages', 'prompts'].map(t => sb.from(t).select('id', { count: 'exact', head: true }))]);
  const tin = (u.data || []).reduce((a, b) => a + b.input_tokens, 0), tout = (u.data || []).reduce((a, b) => a + b.output_tokens, 0);
  $('#adTok').textContent = (tin + tout).toLocaleString('pt-BR'); $('#adTokT').innerHTML = `Entrada: ${tin.toLocaleString('pt-BR')} · Saída: ${tout.toLocaleString('pt-BR')} tokens<br>${(u.data || []).length} chamadas · limite: 60/hora e 400 mil tokens/dia`;
  $('#adDb').innerHTML = ['Tarefas', 'Notas', 'Memórias', 'Lembretes', 'Compromissos', 'Eventos de segurança', 'Inspeções', 'Mensagens', 'Prompts próprios'].map((n, i) => `${n}: <b>${counts[i].count ?? '–'}</b>`).join('<br>');
  $('#adInt').innerHTML = `IA Claude: <b>${aiReady === true ? '✅ funcionando' : '⚠ aguardando ANTHROPIC_API_KEY'}</b><br>Banco Supabase: <b>✅ conectado</b><br>Storage de evidências: <b>✅ privado</b><br>Realtime: <b>${rtChannel ? '✅ ativo' : '–'}</b><br>Telegram: <b>configure TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID</b><br>Clima: Open-Meteo · Cotações: AwesomeAPI`;
  $('#adDev').innerHTML = `${esc(navigator.userAgent.slice(0, 120))}<br>Idioma: ${navigator.language}<br>PWA: ${matchMedia('(display-mode: standalone)').matches ? 'instalado' : 'navegador'}<br>Câmera: ${Cam.stream ? 'ativa' : 'desligada'} · Detector de rosto: ${Cam.detector ? 'carregado' : 'não carregado'}`;
  const A = { pin_created: 'PIN criado', pin_changed: 'PIN alterado', unlock_ok: 'Desbloqueio autorizado', unlock_fail: 'Tentativa de desbloqueio falhou', lock: 'Sistema bloqueado' };
  $('#adAudit').innerHTML = (au.data || []).map(a => `<div class="item"><i class="dot ${a.action === 'unlock_fail' ? 'red' : a.action === 'unlock_ok' ? '' : 'off'}"></i><span class="t">${A[a.action] || esc(a.action)}${a.detail?.attempt ? ' (tentativa ' + a.detail.attempt + ')' : ''}</span><small>${fmtT(a.created_at)}</small></div>`).join('') || '<div class="mini">Sem registros</div>';
}

/* ================= CONFIG ================= */
function renderSettings() { $('#profName').value = PROFILE.name; $('#profMin').value = PROFILE.session_minutes; $('#accInfo').innerHTML = `E-mail: ${esc(USER?.email)}<br>Conta criada: ${USER ? fmtT(USER.created_at) : ''}`; }
$('#pinChange').onclick = async () => { const { error } = await sb.rpc('set_pin', { p_new: $('#pinNew').value, p_old: $('#pinOld').value }); if (error) return toast(error.message, 1); $('#pinOld').value = $('#pinNew').value = ''; toast('PIN atualizado. Desbloqueie com o novo PIN.'); unlocked = false; wipePrivateDOM(); lockScreen(); };
$('#profSave').onclick = async () => { const { error } = await sb.rpc('update_profile', { p_name: $('#profName').value, p_minutes: +$('#profMin').value }); if (error) return toast(error.message, 1); PROFILE.name = $('#profName').value.trim() || 'Mr. Robot'; PROFILE.session_minutes = +$('#profMin').value; toast('Perfil salvo (vale no próximo desbloqueio)'); };
$('#logout').onclick = async () => { if (!confirm('Sair da conta neste aparelho?')) return; await sb.rpc('lock_now'); await sb.auth.signOut(); };
$('#exportAll').onclick = async () => { const out = { exportado_em: new Date().toISOString(), usuario: USER.email }; for (const t of ['tasks', 'notes', 'memories', 'reminders', 'events', 'security_events', 'inspections', 'corrective_actions', 'dds_records', 'prompts', 'conversations', 'messages']) { const { data } = await sb.from(t).select('*'); out[t] = data || []; } downloadBlob('jarvis-meus-dados.json', JSON.stringify(out, null, 1), 'application/json'); };

/* opções da sentinela (aparelho) */
function bindOpt(id, key) { const el = $(id); el[el.type === 'checkbox' ? 'checked' : 'value'] = S[key]; el.onchange = () => { S[key] = el.type === 'checkbox' ? el.checked : (el.tagName === 'SELECT' ? el.value : +el.value); saveS(); if (key === 'auto') resetIdle(); if (key === 'mode' && S.mode !== 'motion' && Cam.stream) Cam.loadFace(); if (key === 'notif' && el.checked && 'Notification' in window) Notification.requestPermission(); }; }
[['#optMode', 'mode'], ['#sens', 'sens'], ['#optVid', 'vid'], ['#optSiren', 'siren'], ['#optVoice', 'voice'], ['#optPinShot', 'pinShot'], ['#optTg', 'tg'], ['#optNotif', 'notif'], ['#optAuto', 'auto']].forEach(([i, k]) => bindOpt(i, k));
$('#ttsOn').checked = S.tts; $('#wakeOn').checked = S.wake; $('#contOn').checked = S.cont; $('#volR').value = S.vol;
$('#camOn').onclick = async () => { if (await Cam.start()) { toast('Câmera ativa'); Cam.onTrigger = r => { if (S.armed && !unlocked) intrusion(r); }; } };
$('#camOff').onclick = () => { Cam.stop(); S.armed = false; saveS(); setArmUI(); toast('Câmera desligada'); };
$('#testSnap').onclick = async () => { if (!Cam.stream && !await Cam.start()) return; await sleep(600); const img = Cam.snap(); if (!img) return; const p = await uploadEvidence(await dataURLtoBlob(img), 'jpg'); await logEvent('info', 'Foto de teste', p); toast(p ? 'Foto salva no Storage' : 'Falha no upload', !p); };

/* ================= REALTIME ================= */
let rtChannel = null, rtT = null;
function subscribeRealtime() { if (rtChannel || !USER) return;
  rtChannel = sb.channel('jarvis-' + USER.id);
  ['tasks', 'notes', 'security_events', 'reminders'].forEach(t => rtChannel.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: `user_id=eq.${USER.id}` }, () => { clearTimeout(rtT); rtT = setTimeout(() => { if (!unlocked) return; const v = $$('#nav button.act')[0]?.dataset.v; refreshDash(); if (v && VIEWS[v] && ['tasks', 'notes', 'log', 'agenda'].includes(v)) VIEWS[v](); loadReminders(); }, 400); }));
  rtChannel.subscribe(); }

/* ================= BOOT ================= */
(async function boot() {
  const lines = ['> Inicializando núcleo J.A.R.V.I.S. ULTIMATE...', '> Conectando ao banco Supabase (sa-east-1)...', '> Carregando políticas de segurança (RLS)...', '> Módulos de voz pt-BR prontos...', '> Sensores ópticos em espera...', '> Interface holográfica online.', '> Desenvolvido por Mr. Robot.'];
  for (let i = 0; i < lines.length; i++) { $('#bootlog').innerHTML += lines[i] + '<br>'; $('#bootBar').style.width = ((i + 1) / lines.length * 100) + '%'; await sleep(200); }
  addMsg(period() + '. JARVIS online. Fale comigo naturalmente ou toque no microfone.', 'j');
  const { data: { session } } = await sb.auth.getSession();
  if (session) { USER = session.user; afterAuth(); } else show('auth');
})();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
