// =========================================================
// Taehyun's Cat Cafe — main site script
// =========================================================
import { BIRTHDAY, BIRTHDAY_LABEL, SITE_URL, HASHTAG } from './config.js';
import { FUN_FACTS, QUIZ, QUIZ_MESSAGES, SONGS, CREW, COOKIE_PARTS, SAMPLE_FANARTS } from './content.js';
import { isConfigured, getSupabase, fanartUrl } from './supabase.js';
import './gacha.js';
import './photobooth.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v);
  }
  for (const kid of kids) if (kid != null) node.append(kid);
  return node;
}
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
};

/* ---------- missing images become labelled grey boxes ---------- */
function slotFor(img) {
  const box = el('div', { class: `${img.className.replace('img-or-slot', 'slot')}`, role: 'img', 'aria-label': img.alt, text: img.dataset.label || img.alt });
  img.replaceWith(box);
}
$$('img.img-or-slot').forEach((img) => {
  if (img.complete && img.naturalWidth === 0) slotFor(img);
  else img.addEventListener('error', () => slotFor(img), { once: true });
});

/* =========================================================
   COUNTDOWN
   ========================================================= */
const target = Date.parse(BIRTHDAY);
const units = Object.fromEntries($$('[data-unit]').map((n) => [n.dataset.unit, n]));
const pad = (n) => String(n).padStart(2, '0');
let opened = false;

function tick() {
  const left = Math.max(0, Math.floor((target - Date.now()) / 1000));
  units.d.textContent = pad(Math.floor(left / 86400));
  units.h.textContent = pad(Math.floor((left % 86400) / 3600));
  units.m.textContent = pad(Math.floor((left % 3600) / 60));
  units.s.textContent = pad(left % 60);
  if (left === 0 && !opened) openCafe();
}
function openCafe() {
  opened = true;
  $('#headline').textContent = "We're open!";
  $('#countdown').hidden = true;
  $('#open-extras').hidden = false;
}
// Preview the opened state early by adding ?open to the address
if (new URLSearchParams(location.search).has('open')) openCafe();
tick();
setInterval(tick, 1000);

// "Invite a friend" copies the site link
$('#invite-btn').addEventListener('click', async () => {
  const btn = $('#invite-btn');
  let ok = false;
  try { await navigator.clipboard.writeText(SITE_URL); ok = true; }
  catch {
    const t = el('textarea', { readonly: '' });
    t.value = SITE_URL;
    t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
  }
  $('#invite-status').textContent = ok ? 'Link copied! Send it to your friends ♡' : `Copy this link: ${SITE_URL}`;
  btn.textContent = ok ? 'Link copied! ♡' : 'Invite a friend';
  setTimeout(() => { btn.textContent = 'Invite a friend'; }, 2500);
});

/* =========================================================
   FUN FACT
   ========================================================= */
let lastFact = -1;
$('#fact-btn').addEventListener('click', () => {
  if (!FUN_FACTS.length) return;
  let i;
  do { i = Math.floor(Math.random() * FUN_FACTS.length); } while (FUN_FACTS.length > 1 && i === lastFact);
  lastFact = i;
  $('#fact-box').textContent = FUN_FACTS[i];
});

/* =========================================================
   GALLERY + LIGHTBOX
   ========================================================= */
const ROTS = ['-2deg', '1.5deg', '-1deg', '2deg', '-1.5deg'];
let fanarts = [];
let lbIndex = 0;
let lastFocus = null;

async function loadFanarts() {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.from('fanarts').select('*').order('sort', { ascending: true }).order('created_at', { ascending: false });
    if (error) { console.error(error); return []; }
    return data.map((f) => ({ ...f, image_url: fanartUrl(f.image_path) }));
  }
  return SAMPLE_FANARTS;
}
function renderGallery() {
  const row = $('#gallery-row');
  $('#fanart-count').textContent = fanarts.length;
  row.replaceChildren();
  if (!fanarts.length) { row.append(el('p', { class: 'empty-note', text: 'Fanarts are on their way ~' })); return; }
  fanarts.forEach((f, i) => {
    const btn = el('button', { type: 'button', class: 'fanart-thumb', 'aria-label': `Zoom ${f.title} by ${f.artist}`, onclick: () => openLightbox(i) });
    btn.style.transform = `rotate(${ROTS[i % ROTS.length]})`;
    if (f.image_url) btn.append(el('img', { src: f.image_url, alt: '', loading: 'lazy' }));
    else { btn.classList.add('slot'); btn.textContent = f.title; }
    row.append(btn);
  });
}
function showFanart(i) {
  lbIndex = (i + fanarts.length) % fanarts.length;
  const f = fanarts[lbIndex];
  $('#lb-title').textContent = f.title || 'Fanart';
  const img = $('#lb-img');
  if (f.image_url) { img.hidden = false; img.src = f.image_url; img.alt = `${f.title} by ${f.artist}`; }
  else { img.hidden = true; img.removeAttribute('src'); }
  $('#lb-empty').hidden = Boolean(f.image_url);
  $('#lb-artist').textContent = f.artist || 'Unknown artist';
  $('#lb-handle').textContent = f.handle || '';
  $('#lb-pos').textContent = `${lbIndex + 1}/${fanarts.length}`;
  const link = $('#lb-link');
  link.hidden = !f.link;
  if (f.link) link.href = f.link;
  const many = fanarts.length > 1;
  $('#lb-prev').hidden = !many;
  $('#lb-next').hidden = !many;
}
function openLightbox(i) {
  lastFocus = document.activeElement;
  showFanart(i);
  openOverlay('#lightbox');
}
$('#lb-prev').addEventListener('click', () => showFanart(lbIndex - 1));
$('#lb-next').addEventListener('click', () => showFanart(lbIndex + 1));

/* shared overlay helpers */
function openOverlay(sel) {
  const ov = $(sel);
  ov.hidden = false;
  document.body.style.overflow = 'hidden';
  ($('[data-close]', ov) || ov).focus();
}
function closeOverlay(sel) {
  const ov = $(sel);
  if (ov.hidden) return;
  ov.hidden = true;
  document.body.style.overflow = '';
  if (sel === '#receipt-pop') onReceiptClosed();
  lastFocus?.focus?.();
}
$$('.overlay').forEach((ov) => {
  $$('[data-close]', ov).forEach((b) => b.addEventListener('click', () => closeOverlay('#' + ov.id)));
  ov.addEventListener('click', (e) => { if (e.target === ov) closeOverlay('#' + ov.id); });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeOverlay('#lightbox'); closeOverlay('#receipt-pop'); }
  if (!$('#lightbox').hidden && fanarts.length > 1) {
    if (e.key === 'ArrowLeft') showFanart(lbIndex - 1);
    if (e.key === 'ArrowRight') showFanart(lbIndex + 1);
  }
});

/* =========================================================
   WISHES (orders) + RECEIPT
   ========================================================= */
const LOCAL_KEY = 'tcc_wishes';
const REPORTED_KEY = 'tcc_reported';
let wishes = [];
let openOrderId = null;

async function loadWishes() {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.from('wishes').select('id, name, country, message, created_at').order('id', { ascending: false }).limit(500);
    if (error) { console.error(error); return []; }
    return data;
  }
  return store.get(LOCAL_KEY, []);
}
function renderOrders(newId) {
  const box = $('#orders');
  box.replaceChildren();
  if (!wishes.length) { box.append(el('p', { class: 'empty-note', text: 'No orders yet. Be the first! ♡' })); return; }
  const reported = new Set(store.get(REPORTED_KEY, []));
  for (const w of wishes) {
    const isOpen = openOrderId === w.id;
    const reportBtn = el('button', {
      type: 'button', class: 'report-btn', text: reported.has(w.id) ? 'reported' : 'report',
      disabled: reported.has(w.id) ? '' : false, 'aria-label': `Report wish number ${w.id}`,
      onclick: () => reportWish(w.id, reportBtn),
    });
    const msg = el('button', {
      type: 'button', class: 'order-msg', 'aria-expanded': String(isOpen),
      title: isOpen ? 'Tap to collapse' : 'Tap to read the full wish', text: w.message,
      onclick: () => { openOrderId = isOpen ? null : w.id; renderOrders(); },
    });
    box.append(el('div', { class: 'order' + (w.id === newId ? ' is-new' : '') },
      el('div', { class: 'order-head' },
        el('span', {}, el('b', { text: w.name }), ` · ${w.country}`),
        el('span', { class: 'order-meta' }, `#${w.id} · `, reportBtn)),
      msg));
  }
}
async function reportWish(id, btn) {
  const reported = store.get(REPORTED_KEY, []);
  if (reported.includes(id)) return;
  btn.disabled = true;
  btn.textContent = 'reported';
  store.set(REPORTED_KEY, [...reported, id]);
  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.rpc('report_wish', { wish_id: id });
    if (error) console.error(error);
  }
}
async function subscribeWishes() {
  const sb = await getSupabase();
  if (!sb) return;
  sb.channel('wishes-feed')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'wishes' }, ({ new: w }) => {
      if (wishes.some((x) => x.id === w.id)) return;
      wishes.unshift(w);
      renderOrders(w.id);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'wishes' }, ({ new: w }) => {
      if (w.hidden) { wishes = wishes.filter((x) => x.id !== w.id); renderOrders(); }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'wishes' }, ({ old }) => {
      wishes = wishes.filter((x) => x.id !== old.id);
      renderOrders();
    })
    .subscribe();
}

/* --- the form --- */
const form = $('#order-form');
const wishInput = $('#wi');
wishInput.addEventListener('input', () => { $('#char-count').textContent = wishInput.value.length; });

let draft = null;     // { name, country, message }
let posted = null;    // the saved wish (with id) for the receipt that is open

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const message = wishInput.value.trim();
  if (!message) {
    $('#form-status').textContent = 'Write a wish first ♡';
    wishInput.focus();
    return;
  }
  draft = {
    name: $('#un').value.trim().slice(0, 40) || '@anonymous',
    country: $('#co').value.trim().slice(0, 40) || 'somewhere on earth',
    message: message.slice(0, 500),
  };
  posted = null;
  $('#form-status').textContent = '';
  fillReceipt(draft, null);
  $('#r-status').textContent = '';
  lastFocus = document.activeElement;
  openOverlay('#receipt-pop');
});

function fillReceipt(w, no) {
  $('#r-date').textContent = BIRTHDAY_LABEL;
  $('#r-no').textContent = no ?? '—';
  $('#r-wish').textContent = w.message;
  $('#r-name').textContent = w.name;
  $('#r-country').textContent = w.country;
}

async function postDraft() {
  if (posted) return posted;
  const sb = await getSupabase();
  let saved;
  if (sb) {
    const { data, error } = await sb.from('wishes').insert(draft).select('id, name, country, message, created_at').single();
    if (error) throw error;
    saved = data;
  } else {
    const local = store.get(LOCAL_KEY, []);
    saved = { ...draft, id: (local[0]?.id || 0) + 1, created_at: new Date().toISOString() };
    store.set(LOCAL_KEY, [saved, ...local]);
  }
  posted = saved;
  if (!wishes.some((x) => x.id === saved.id)) wishes.unshift(saved);
  renderOrders(saved.id);
  fillReceipt(saved, saved.id);
  form.reset();
  $('#char-count').textContent = '0';
  $('#form-status').textContent = 'Your order is in! Check it in Orders below ♡';
  return saved;
}
function onReceiptClosed() {
  // Closing with X before picking an option cancels: nothing is posted.
  draft = null;
}

async function withButton(btn, label, job) {
  const buttons = $$('#receipt-pop .btn-pixel');
  buttons.forEach((b) => (b.disabled = true));
  const old = btn.textContent;
  btn.textContent = label;
  try { await job(); }
  catch (err) {
    console.error(err);
    $('#r-status').textContent = 'Oops, the order did not go through. Please try again.';
  } finally {
    btn.textContent = old;
    buttons.forEach((b) => (b.disabled = false));
  }
}

$('#r-download').addEventListener('click', (e) => withButton(e.currentTarget, 'printing...', async () => {
  const saved = await postDraft();
  const blob = await receiptImage(saved);
  downloadBlob(blob, `cafe-tyun-order-${saved.id}.png`);
  $('#r-status').textContent = 'Saved! Thank you for your order ♡';
}));

$('#r-share').addEventListener('click', (e) => withButton(e.currentTarget, 'printing...', async () => {
  const saved = await postDraft();
  const blob = await receiptImage(saved);
  const file = new File([blob], `cafe-tyun-order-${saved.id}.png`, { type: 'image/png' });
  const tag = HASHTAG ? ` #${HASHTAG}` : '';
  const text = `I just ordered a wish at Taehyun's Cat Cafe ☕🐾${tag}`;
  // Phones: share the picture straight into the X app
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${text} ${SITE_URL}` });
      $('#r-status').textContent = 'Thank you for sharing ♡';
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  // Computers: save the picture, then open X so it can be attached
  downloadBlob(blob, file.name);
  const intent = new URL('https://x.com/intent/post');
  intent.searchParams.set('text', text);
  intent.searchParams.set('url', SITE_URL);
  window.open(intent, '_blank', 'noopener');
  $('#r-status').textContent = 'Your receipt was saved. Attach it to your post on X ♡';
}));

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* --- draws the receipt as a 1080×1350 picture --- */
async function receiptImage(w) {
  await document.fonts.ready;
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  // striped background
  for (let x = 0; x < W; x += 72) {
    g.fillStyle = '#BBD0E1'; g.fillRect(x, 0, 36, H);
    g.fillStyle = '#FDEEBE'; g.fillRect(x + 36, 0, 36, H);
  }
  // measure the wish text first so the card fits it
  const cardW = 760, padX = 64, textW = cardW - padX * 2;
  g.font = '500 40px Kanit, sans-serif';
  const lines = wrapText(g, w.message, textW).slice(0, 12);
  const cardH = 650 + lines.length * 54;
  g.save();
  g.translate(W / 2, H / 2);
  g.rotate((2 * Math.PI) / 180);
  g.translate(-cardW / 2, -cardH / 2);
  g.fillStyle = 'rgba(51,24,0,.18)'; g.fillRect(14, 18, cardW, cardH);
  g.fillStyle = '#fff'; g.fillRect(0, 0, cardW, cardH);
  g.strokeStyle = '#331800'; g.lineWidth = 4; g.strokeRect(0, 0, cardW, cardH);
  g.fillStyle = '#331800';
  g.textAlign = 'center';
  let y = 120;
  g.font = '800 76px Kanit, sans-serif';
  g.fillText('CAFÉ TYUN', cardW / 2, y);
  y += 70;
  g.font = '30px Silkscreen, monospace';
  g.fillText(`${BIRTHDAY_LABEL} · ORDER #${w.id}`, cardW / 2, y);
  y += 46; dashed(g, padX, y, cardW - padX);
  y += 66;
  g.textAlign = 'left';
  g.fillText('1X WISH FOR TAEHYUN', padX, y);
  y += 70;
  g.font = '500 40px Kanit, sans-serif';
  for (const line of lines) { g.fillText(line, padX, y); y += 54; }
  y += 4; dashed(g, padX, y, cardW - padX);
  y += 64;
  g.font = '30px Silkscreen, monospace';
  g.fillText('FROM', padX, y);
  g.textAlign = 'right';
  g.fillText(clip(g, w.name, 420), cardW - padX, y);
  g.fillText(clip(g, w.country, 420), cardW - padX, y + 42);
  y += 130;
  g.textAlign = 'center';
  g.fillText('THANK U, COME AGAIN!', cardW / 2, y);
  g.restore();
  // little site credit
  g.fillStyle = '#331800';
  g.font = '28px Kanit, sans-serif';
  g.textAlign = 'center';
  g.fillText(SITE_URL.replace(/^https?:\/\//, ''), W / 2, H - 48);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
function dashed(g, x1, y, x2) {
  g.save(); g.setLineDash([14, 10]); g.lineWidth = 3;
  g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.restore();
}
function clip(g, text, max) {
  if (g.measureText(text).width <= max) return text;
  while (text.length && g.measureText(text + '…').width > max) text = text.slice(0, -1);
  return text + '…';
}
function wrapText(g, text, max) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (g.measureText(test).width <= max) { line = test; continue; }
      if (line) out.push(line);
      line = word;
      while (g.measureText(line).width > max) {       // very long words
        let cut = line.length;
        while (cut > 1 && g.measureText(line.slice(0, cut)).width > max) cut--;
        out.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    out.push(line);
  }
  return out;
}

/* =========================================================
   QUIZ
   ========================================================= */
const quiz = { i: 0, score: 0, answered: false };
function quizView(name) { $$('#quiz .quiz-view').forEach((v) => (v.hidden = v.dataset.view !== name)); }
function quizStart() { quiz.i = 0; quiz.score = 0; showQuestion(); quizView('play'); $('#answers button')?.focus(); }
function showQuestion() {
  const q = QUIZ[quiz.i];
  quiz.answered = false;
  $('#q-num').textContent = $('#q-num2').textContent = quiz.i + 1;
  $('#q-total').textContent = QUIZ.length;
  $('#q-progress').style.width = ((quiz.i + 1) / QUIZ.length) * 100 + '%';
  $('#q-text').textContent = q.q;
  $('#quiz-feedback').hidden = true;
  const box = $('#answers');
  box.replaceChildren(...q.a.map((text, i) => el('button', { type: 'button', class: 'answer', text, onclick: () => pickAnswer(i) })));
}
function pickAnswer(i) {
  if (quiz.answered) return;
  quiz.answered = true;
  const q = QUIZ[quiz.i];
  if (i === q.c) quiz.score++;
  $$('#answers .answer').forEach((b, j) => {
    b.disabled = true;
    if (j === q.c) { b.classList.add('right'); b.textContent += '  ✓'; }
    else if (j === i) { b.classList.add('wrong'); b.textContent += '  ✗'; }
  });
  $('#feedback-text').textContent = i === q.c ? 'Correct! ♡' : 'Not quite! The right answer has a ✓';
  $('#next-btn').textContent = quiz.i + 1 < QUIZ.length ? 'Next question' : 'See my score';
  $('#quiz-feedback').hidden = false;
  $('#next-btn').focus();
}
function quizNext() {
  if (quiz.i + 1 < QUIZ.length) { quiz.i++; showQuestion(); $('#answers button')?.focus(); return; }
  $('#score').textContent = quiz.score;
  $('#score-total').textContent = QUIZ.length;
  const ratio = quiz.score / QUIZ.length * 10; // messages are written for a 10-point scale
  $('#score-msg').textContent = (QUIZ_MESSAGES.find((m) => ratio >= m.min) || QUIZ_MESSAGES.at(-1)).text;
  quizView('done');
}
$('#quiz-count-chip').textContent = `${QUIZ.length} questions`;
$('#quiz').addEventListener('click', (e) => {
  const act = e.target.closest('[data-quiz]')?.dataset.quiz;
  if (act === 'start') quizStart();
  if (act === 'next') quizNext();
  if (act === 'quit') quizView('idle');
});

/* =========================================================
   BLIND COOKIE
   ========================================================= */
const board = $('#cookie-board');
const partsBox = $('#cookie-parts');
const blind = $('#blindfold');
const cookie = { i: 0, taps: [] };

const faceImg = $('.cookie-face', board);
const noFace = () => { faceImg.hidden = true; board.classList.add('no-face'); };
if (faceImg.complete && faceImg.naturalWidth === 0) noFace();
else faceImg.addEventListener('error', noFace, { once: true });

// stand-in shapes until the commissioned art is in assets/cookie/
const FALLBACK_SVG = {
  brows: '<svg viewBox="0 0 100 20"><path d="M4 14 Q20 2 38 12 M62 12 Q80 2 96 14" stroke="#331800" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
  'eye-l': '<svg viewBox="0 0 40 50"><ellipse cx="20" cy="25" rx="16" ry="22" fill="#000"/><ellipse cx="13" cy="17" rx="4" ry="7" fill="#fff"/></svg>',
  'eye-r': '<svg viewBox="0 0 40 50"><ellipse cx="20" cy="25" rx="16" ry="22" fill="#000"/><ellipse cx="13" cy="17" rx="4" ry="7" fill="#fff"/></svg>',
  nose: '<svg viewBox="0 0 30 22"><path d="M3 3 H27 L15 19 Z" fill="#E9A8A6" stroke="#331800" stroke-width="2"/></svg>',
  mouth: '<svg viewBox="0 0 60 26"><path d="M4 6 Q17 24 30 8 Q43 24 56 6" stroke="#331800" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
};
function partNode(part, x, y) {
  const node = el('div', { class: 'cookie-part' });
  node.style.left = x + '%';
  node.style.top = y + '%';
  node.style.width = part.w + '%';
  const img = el('img', { src: part.img, alt: '' });
  img.addEventListener('error', () => { node.innerHTML = FALLBACK_SVG[part.id] || ''; }, { once: true });
  node.append(img);
  return node;
}
function cookieView(name) { $$('#cookie [data-cookie-view]').forEach((v) => (v.hidden = v.dataset.cookieView !== name)); }
function cookieStart() {
  cookie.i = 0; cookie.taps = [];
  partsBox.replaceChildren();
  $$('.tap-dot', blind).forEach((d) => d.remove());
  blind.hidden = false;
  $('#topping-total').textContent = COOKIE_PARTS.length;
  promptPart();
  cookieView('play');
  blind.focus();
}
function promptPart() {
  $('#topping-num').textContent = cookie.i + 1;
  $('#topping-name').textContent = COOKIE_PARTS[cookie.i].label;
  $('#blind-label').textContent = `Tap to place the ${COOKIE_PARTS[cookie.i].label}`;
}
blind.addEventListener('click', (e) => {
  const r = blind.getBoundingClientRect();
  // keyboard "click" has no position: drop it in the middle
  const x = e.detail === 0 ? 50 : ((e.clientX - r.left) / r.width) * 100;
  const y = e.detail === 0 ? 50 : ((e.clientY - r.top) / r.height) * 100;
  cookie.taps.push({ x, y });
  const dot = el('span', { class: 'tap-dot' });
  dot.style.left = x + '%'; dot.style.top = y + '%';
  blind.append(dot);
  cookie.i++;
  if (cookie.i < COOKIE_PARTS.length) promptPart();
  else revealCookie();
});
function revealCookie() {
  blind.hidden = true;
  let total = 0;
  COOKIE_PARTS.forEach((part, i) => {
    const t = cookie.taps[i];
    partsBox.append(partNode(part, t.x, t.y));
    const dist = Math.hypot(t.x - part.x, t.y - part.y);
    total += Math.max(0, 1 - dist / 30);
  });
  const pct = Math.round((total / COOKIE_PARTS.length) * 100);
  $('#cookie-score').textContent = pct;
  $('#cookie-msg').textContent =
    pct >= 85 ? 'A perfect cookie! Are you sure you were not peeking?' :
    pct >= 60 ? 'Cute! Tyun would still eat it.' :
    pct >= 30 ? 'Abstract art, but make it delicious.' :
    'This cookie has seen things... try again!';
  cookieView('done');
}
$('#cookie').addEventListener('click', (e) => {
  const act = e.target.closest('[data-cookie]')?.dataset.cookie;
  if (act === 'start') cookieStart();
  if (act === 'quit') { blind.hidden = true; partsBox.replaceChildren(); cookieView('idle'); }
});

/* =========================================================
   PLAYLIST + CREW
   ========================================================= */
$('#songs').replaceChildren(...SONGS.map((s, i) => el('li', {},
  el('span', { class: 'song-n', text: `${i + 1}.` }),
  el('span', { class: 'song-t' }, s.title, el('br'), el('span', { text: s.category })),
  (() => {
    const a = el('a', { class: 'play-link', href: s.url, target: '_blank', rel: 'noopener', 'aria-label': `Play ${s.title} on Spotify` });
    a.innerHTML = '<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M1 1 L15 9 L1 17 Z" fill="#331800"/></svg>';
    return a;
  })(),
)));

$('#crew-grid').replaceChildren(...CREW.map((c) => el('div', { class: 'crew-card' },
  el('div', { class: 'crew-role', text: c.role }),
  ...c.people.map((p) => (p.url ? el('a', { href: p.url, target: '_blank', rel: 'noopener', text: p.name }) : el('span', { text: p.name }))),
)));

/* =========================================================
   START
   ========================================================= */
(async () => {
  if (!isConfigured) console.info('[Cafe Tyun] Local mode: add your Supabase keys in js/config.js to go live.');
  const [f, w] = await Promise.all([loadFanarts(), loadWishes()]);
  fanarts = f; renderGallery();
  wishes = w; renderOrders();
  subscribeWishes();
})();
