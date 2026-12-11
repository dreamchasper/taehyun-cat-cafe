// =========================================================
// Blind Cookie: place the face parts without looking.
// Every picture in assets/cookie/ is drawn on the SAME square canvas,
// so a part sits in the right spot when it is not moved at all.
// x / y = the middle of each part on that canvas, in % (measured from the art).
// =========================================================
const PARTS = [
  { id: 'eye-left', label: 'left eye', img: 'assets/cookie/eye-left.png', x: 32.4, y: 55.8 },
  { id: 'eye-right', label: 'right eye', img: 'assets/cookie/eye-right.png', x: 68.0, y: 55.8 },
  { id: 'nose', label: 'nose', img: 'assets/cookie/nose.png', x: 49.8, y: 66.3 },
  { id: 'mouth', label: 'mouth', img: 'assets/cookie/mouth.png', x: 49.8, y: 73.2 },
];
const PERFECT = 95; // this score or higher counts as a perfect cookie

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const blind = $('#blindfold');
const partsBox = $('#cookie-parts');
const finalImg = $('#cookie-final');
const compareBtn = $('#cookie-compare');
const game = { i: 0, taps: [] };

$$('.cookie-count').forEach((n) => (n.textContent = PARTS.length));
PARTS.forEach((p) => { new Image().src = p.img; }); // preload

function view(name) { $$('#cookie [data-cookie-view]').forEach((v) => (v.hidden = v.dataset.cookieView !== name)); }

function start() {
  game.i = 0; game.taps = [];
  partsBox.replaceChildren();
  $$('.tap-dot', blind).forEach((d) => d.remove());
  finalImg.hidden = true;
  compareBtn.textContent = 'See the real one';
  compareBtn.setAttribute('aria-pressed', 'false');
  blind.hidden = false;
  prompt();
  view('play');
  blind.focus();
}
function prompt() {
  const part = PARTS[game.i];
  $('#topping-num').textContent = game.i + 1;
  $('#topping-name').textContent = part.label;
  $('#blind-label').textContent = `Tap to place the ${part.label}`;
  blind.setAttribute('aria-label', `Tap where the ${part.label} goes`);
}

blind.addEventListener('click', (e) => {
  const r = blind.getBoundingClientRect();
  const keyboard = e.detail === 0;   // Enter/Space: place it in the middle
  const x = keyboard ? 50 : ((e.clientX - r.left) / r.width) * 100;
  const y = keyboard ? 50 : ((e.clientY - r.top) / r.height) * 100;
  game.taps.push({ x, y });
  const dot = document.createElement('span');
  dot.className = 'tap-dot';
  dot.style.left = x + '%'; dot.style.top = y + '%';
  blind.append(dot);
  game.i++;
  if (game.i < PARTS.length) prompt();
  else reveal();
});

function reveal() {
  blind.hidden = true;
  let total = 0;
  PARTS.forEach((part, i) => {
    const t = game.taps[i];
    const layer = document.createElement('img');
    layer.className = 'cookie-layer';
    layer.src = part.img;
    layer.alt = '';
    // move the whole layer so the part lands where the player tapped
    layer.style.transform = `translate(${t.x - part.x}%, ${t.y - part.y}%)`;
    partsBox.append(layer);
    const dist = Math.hypot(t.x - part.x, t.y - part.y);
    total += Math.max(0, 1 - dist / 25);
  });
  const pct = Math.round((total / PARTS.length) * 100);
  const perfect = pct >= PERFECT;
  $('#cookie-score').textContent = pct;
  $('#cookie-label').textContent = perfect ? 'PERFECT COOKIE!' : 'Cookie accuracy';
  $('#cookie-msg').textContent =
    perfect ? 'Exactly like the real one. Were you peeking??' :
    pct >= 70 ? 'So close! Kai would happily eat this one.' :
    pct >= 40 ? 'Abstract art, but make it delicious.' :
    'Man, this cookie has seen things... try again!';
  if (perfect) showFinal(true);
  view('done');
}

function showFinal(on) {
  finalImg.hidden = !on;
  partsBox.hidden = on;
  compareBtn.textContent = on ? 'Show mine' : 'See the real one';
  compareBtn.setAttribute('aria-pressed', String(on));
}
compareBtn.addEventListener('click', () => showFinal(finalImg.hidden));

$('#cookie').addEventListener('click', (e) => {
  const act = e.target.closest('[data-cookie]')?.dataset.cookie;
  if (act === 'start') { partsBox.hidden = false; start(); }
  if (act === 'quit') { blind.hidden = true; partsBox.replaceChildren(); partsBox.hidden = false; finalImg.hidden = true; view('idle'); }
});
