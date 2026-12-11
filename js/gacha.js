// =========================================================
// Gacha PC: tap the card, get a random Taehyun photocard.
// Photocards come from the Staff Room (Photocards tab).
// Without Supabase it uses SAMPLE_PCS below.
// =========================================================
import { getSupabase, fanartUrl } from './supabase.js';

// Only used in local mode (no Supabase keys yet)
const SAMPLE_PCS = [
  { id: 's1', image_url: '', caption: '[PC 1]' },
  { id: 's2', image_url: '', caption: '[PC 2]' },
  { id: 's3', image_url: '', caption: '[PC 3]' },
  { id: 's4', image_url: '', caption: '[PC 4]' },
  { id: 's5', image_url: '', caption: '[PC 5]' },
];

const $ = (sel) => document.querySelector(sel);
const COLLECT_KEY = 'tcc_pcs';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(COLLECT_KEY)) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem(COLLECT_KEY, JSON.stringify(v)); } catch { /* private mode */ } },
};

const card = $('#pc-card');
const img = $('#pc-img');
let pcs = [];
let last = -1;
let busy = false;

async function loadPcs() {
  const sb = await getSupabase();
  if (!sb) return SAMPLE_PCS;
  const { data, error } = await sb.from('photocards').select('*').order('sort').order('created_at');
  if (error) { console.error(error); return []; }
  return data.map((p) => ({ ...p, image_url: fanartUrl(p.image_path) }));
}

function updateCount() {
  const ids = new Set(pcs.map((p) => String(p.id)));
  $('#pc-got').textContent = store.get().filter((id) => ids.has(id)).length;
  $('#pc-total').textContent = pcs.length;
}

function pick() {
  if (pcs.length === 1) return 0;
  let i;
  do { i = Math.floor(Math.random() * pcs.length); } while (i === last);
  return i;
}

async function pull() {
  if (busy || !pcs.length) return;
  busy = true;
  if (card.classList.contains('flipped')) {
    card.classList.remove('flipped');
    await wait(450);
  }
  last = pick();
  const pc = pcs[last];
  $('#pc-empty').hidden = Boolean(pc.image_url);
  $('#pc-empty').textContent = pc.caption || '[photocard]';
  if (pc.image_url) {
    img.hidden = false;
    img.alt = pc.caption ? `Taehyun photocard: ${pc.caption}` : 'Taehyun photocard';
    await new Promise((res) => { img.onload = img.onerror = res; img.src = pc.image_url; });
  } else {
    img.hidden = true;
    img.removeAttribute('src');
  }
  const got = store.get();
  const isNew = !got.includes(String(pc.id));
  card.classList.add('flipped', 'shake');
  setTimeout(() => card.classList.remove('shake'), 500);
  setTimeout(() => sparkle(isNew ? 26 : 14), 220);
  if (isNew) store.set([...got, String(pc.id)]);
  $('#pc-caption').textContent = `${isNew ? 'NEW! ' : ''}You got ${pc.caption || 'a Tyun pc'} ♡`;
  card.setAttribute('aria-label', 'Pull another photocard');
  $('#pc-actions').hidden = false;
  updateCount();
  busy = false;
}

async function save() {
  const pc = pcs[last];
  if (!pc?.image_url) return;
  try {
    const blob = await (await fetch(pc.image_url)).blob();
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `tyun-pc-${pc.id}.${(blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {
    window.open(pc.image_url, '_blank', 'noopener');
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Glitter burst + a shine across the card when it is revealed
const SPARKLE_COLORS = ['#FDEEBE', '#FFFFFF', '#F2B84B', '#BBD0E1', '#FFE8A3'];
function sparkle(count) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = $('#pc-sparkles');
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 70;
    s.style.left = 50 + (Math.random() - 0.5) * 40 + '%';
    s.style.top = 50 + (Math.random() - 0.5) * 50 + '%';
    s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    s.style.setProperty('--size', 8 + Math.random() * 12 + 'px');
    s.style.color = SPARKLE_COLORS[i % SPARKLE_COLORS.length];
    s.style.animationDelay = Math.random() * 0.25 + 's';
    box.append(s);
    setTimeout(() => s.remove(), 1400);
  }
  card.classList.remove('shine');
  void card.offsetWidth;
  card.classList.add('shine');
  setTimeout(() => card.classList.remove('shine'), 1500);
}

card.addEventListener('click', pull);
$('#pc-again').addEventListener('click', pull);
$('#pc-save').addEventListener('click', save);

loadPcs().then((list) => {
  pcs = list;
  updateCount();
  if (!pcs.length) {
    card.disabled = true;
    $('#pc-caption').textContent = 'Photocards are coming soon ~';
  }
});
