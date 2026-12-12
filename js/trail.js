// =========================================================
// Sparkly mouse trail. Only on devices with a mouse
// (not phones), and off when "reduce motion" is turned on.
// =========================================================
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = ['#FDEEBE', '#FFFFFF', '#F2B84B', '#BBD0E1', '#FFE8A3'];
const MAX = 40;        // most sparkles on screen at once
const GAP = 14;        // px the mouse moves between sparkles

let layer = null;
let live = 0;
let lastX = -999, lastY = -999;

function ensureLayer() {
  if (layer) return layer;
  layer = document.createElement('div');
  layer.className = 'trail-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  return layer;
}

function spawn(x, y) {
  if (live >= MAX) return;
  const s = document.createElement('i');
  const size = 9 + Math.random() * 11;
  s.style.left = x + (Math.random() - 0.5) * 10 + 'px';
  s.style.top = y + (Math.random() - 0.5) * 10 + 'px';
  s.style.width = s.style.height = size + 'px';
  s.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
  s.style.setProperty('--drift', (Math.random() - 0.5) * 30 + 'px');
  s.style.setProperty('--spin', (Math.random() > 0.5 ? 1 : -1) * (90 + Math.random() * 180) + 'deg');
  ensureLayer().append(s);
  live++;
  s.addEventListener('animationend', () => { s.remove(); live--; }, { once: true });
}

document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !fine.matches || calm.matches) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  if (dx * dx + dy * dy < GAP * GAP) return;
  lastX = e.clientX; lastY = e.clientY;
  spawn(e.clientX, e.clientY);
}, { passive: true });
