// =========================================================
// Photobooth: 4 selfies with a countdown, printed as a cafe strip.
// Everything happens in the visitor's browser: nothing is uploaded.
// =========================================================
import { BIRTHDAY_LABEL, SITE_URL, HASHTAG } from './config.js';

const $ = (sel) => document.querySelector(sel);
const video = $('#booth-video');
const result = $('#booth-result');
const status = (t) => { $('#booth-status').textContent = t; };
const SHOTS = 4;
const FRAMES = {
  honey: { bg: '#FDEEBE', ink: '#331800', accent: '#BBD0E1' },
  vichy: { bg: '#BBD0E1', ink: '#331800', accent: '#FDEEBE' },
  teddy: { bg: '#331800', ink: '#FDEEBE', accent: '#BBD0E1' },
};

let stream = null;
let shots = [];        // canvases, 4:3
let stripBlob = null;
let shooting = false;

function show(ids) {
  for (const id of ['booth-start', 'booth-shoot', 'booth-download', 'booth-share', 'booth-retake']) $('#' + id).hidden = !ids.includes(id);
}

async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    status('This browser cannot use the camera. Try Chrome or Safari on HTTPS.');
    return;
  }
  status('Asking for your camera...');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
  } catch (err) {
    status(err.name === 'NotAllowedError'
      ? 'Camera permission was blocked. Allow it in your browser settings, then try again.'
      : 'No camera found on this device.');
    return;
  }
  video.srcObject = stream;
  await video.play();
  $('#booth-idle').hidden = true;
  result.hidden = true;
  video.hidden = false;
  status('Looking good! Press "Take 4 photos" when ready.');
  show(['booth-shoot']);
}

function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
}

function grab() {
  // crop the middle of the video to 4:3 and mirror it like a selfie
  const vw = video.videoWidth, vh = video.videoHeight;
  const targetRatio = 4 / 3;
  let sw = vw, sh = vh;
  if (vw / vh > targetRatio) sw = vh * targetRatio; else sh = vw / targetRatio;
  const c = document.createElement('canvas');
  c.width = 800; c.height = 600;
  const g = c.getContext('2d');
  g.translate(c.width, 0);
  g.scale(-1, 1);
  g.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  return c;
}

function setThumb(i, canvas) {
  const slot = $('#booth-thumbs').children[i];
  slot.replaceChildren();
  if (canvas) {
    const im = new Image();
    im.src = canvas.toDataURL('image/jpeg', 0.7);
    im.alt = `Photo ${i + 1}`;
    slot.append(im);
  }
}

async function shoot() {
  if (shooting || !stream) return;
  shooting = true;
  show([]);
  shots = [];
  for (let i = 0; i < SHOTS; i++) setThumb(i, null);
  const count = $('#booth-count');
  for (let i = 0; i < SHOTS; i++) {
    status(`Photo ${i + 1} of ${SHOTS}`);
    for (const n of [3, 2, 1]) { count.textContent = n; await wait(800); }
    count.textContent = '';
    const flash = $('#booth-flash');
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    const shot = grab();
    shots.push(shot);
    setThumb(i, shot);
    await wait(500);
  }
  stopCamera();
  video.hidden = true;
  status('Printing your strip...');
  await printStrip();
  shooting = false;
}

async function printStrip() {
  const frame = FRAMES[document.querySelector('input[name="frame"]:checked')?.value] || FRAMES.honey;
  await Promise.all(['34px Griffy', '800 40px Kanit', '20px Silkscreen'].map((f) => document.fonts.load(f).catch(() => {})));
  const W = 600, pad = 40, photoW = W - pad * 2, photoH = photoW * 0.75, gap = 22, head = 170, foot = 120;
  const H = head + SHOTS * photoH + (SHOTS - 1) * gap + foot;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  g.fillStyle = frame.bg; g.fillRect(0, 0, W, H);
  // stitched edge
  g.strokeStyle = frame.ink; g.lineWidth = 2; g.setLineDash([10, 8]);
  g.strokeRect(14, 14, W - 28, H - 28);
  g.setLineDash([]);

  // header: mascot + title
  try {
    const cat = await loadImage('assets/dagonyang.png');
    const ch = 100, cw = ch * (cat.width / cat.height);
    g.drawImage(cat, pad, 40, cw, ch);
    g.fillStyle = frame.ink;
    g.font = '34px Griffy, cursive';
    g.fillText("Taehyun's", pad + cw + 18, 82);
    g.font = '800 40px Kanit, sans-serif';
    g.fillText('CAT CAFE', pad + cw + 18, 126);
  } catch {
    g.fillStyle = frame.ink;
    g.font = '800 44px Kanit, sans-serif';
    g.textAlign = 'center';
    g.fillText("TAEHYUN'S CAT CAFE", W / 2, 110);
    g.textAlign = 'left';
  }

  // photos
  shots.forEach((shot, i) => {
    const y = head + i * (photoH + gap);
    g.fillStyle = frame.accent;
    g.fillRect(pad - 6, y - 6, photoW + 12, photoH + 12);
    g.drawImage(shot, pad, y, photoW, photoH);
  });

  // footer
  g.fillStyle = frame.ink;
  g.textAlign = 'center';
  g.font = '20px Silkscreen, monospace';
  g.fillText(`${BIRTHDAY_LABEL} · PHOTOBOOTH`, W / 2, H - foot + 58);
  g.font = '18px Kanit, sans-serif';
  g.fillText(SITE_URL.replace(/^https?:\/\//, ''), W / 2, H - foot + 88);

  stripBlob = await new Promise((r) => c.toBlob(r, 'image/png'));
  if (result.src) URL.revokeObjectURL(result.src);
  result.src = URL.createObjectURL(stripBlob);
  result.hidden = false;
  status('Your strip is ready ♡');
  show(['booth-download', 'booth-share', 'booth-retake']);
}

function download() {
  if (!stripBlob) return;
  const a = Object.assign(document.createElement('a'), { href: result.src, download: 'cafe-tyun-photobooth.png' });
  document.body.append(a); a.click(); a.remove();
}

async function share() {
  if (!stripBlob) return;
  const file = new File([stripBlob], 'cafe-tyun-photobooth.png', { type: 'image/png' });
  const tag = HASHTAG ? ` #${HASHTAG}` : '';
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `My photobooth strip from Taehyun's Cat Cafe 📸${tag} ${SITE_URL}` }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  download();
  status('Saved! Now attach the strip to your post ♡');
}

function retake() {
  result.hidden = true;
  stripBlob = null;
  for (let i = 0; i < SHOTS; i++) setThumb(i, null);
  openCamera();
}

// changing the colour reprints the strip you already took
document.querySelectorAll('input[name="frame"]').forEach((r) => r.addEventListener('change', () => { if (shots.length === SHOTS && !shooting) printStrip(); }));

const loadImage = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

$('#booth-start').addEventListener('click', openCamera);
$('#booth-shoot').addEventListener('click', shoot);
$('#booth-download').addEventListener('click', download);
$('#booth-share').addEventListener('click', share);
$('#booth-retake').addEventListener('click', retake);
window.addEventListener('pagehide', stopCamera);
