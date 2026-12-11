// =========================================================
// Staff Room (admin.html): login, manage fanarts, moderate wishes
// Security lives in Supabase (supabase/schema.sql): even if someone
// finds this page, only accounts listed in the "admins" table can change data.
// =========================================================
import { isConfigured, getSupabase, fanartUrl, FANART_BUCKET } from './supabase.js';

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
function notice(text, isError = false) {
  const n = $('#notice');
  n.hidden = !text;
  n.textContent = text || '';
  n.classList.toggle('error', isError);
}

let sb;

(async () => {
  if (!isConfigured) {
    notice('Supabase is not set up yet. Add your project URL and anon key in js/config.js first (see README).', true);
    return;
  }
  sb = await getSupabase();
  sb.auth.onAuthStateChange((_event, session) => route(session));
  const { data } = await sb.auth.getSession();
  route(data.session);
})();

let current; // undefined until the first check, so "logged out" still shows the login form
async function route(session) {
  const userId = session?.user?.id || null;
  if (userId === current) return;
  current = userId;
  $('#sign-out').hidden = !session;
  if (!session) {
    $('#dash').hidden = true;
    $('#login-view').hidden = false;
    return;
  }
  const { data: ok, error } = await sb.rpc('is_admin');
  if (error || !ok) {
    $('#dash').hidden = true;
    $('#login-view').hidden = true;
    notice(`Signed in as ${session.user.email}, but this account is not on the staff list.`, true);
    return;
  }
  notice('');
  $('#login-view').hidden = true;
  $('#dash').hidden = false;
  loadFanarts();
  loadPhotocards();
  loadWishes();
}

/* ---------- login ---------- */
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('button', e.currentTarget);
  btn.disabled = true;
  const { error } = await sb.auth.signInWithPassword({
    email: $('#email').value.trim(),
    password: $('#password').value,
  });
  btn.disabled = false;
  if (error) notice('Wrong email or password.', true);
  else { notice(''); $('#password').value = ''; }
});
$('#sign-out').addEventListener('click', async () => { await sb.auth.signOut(); notice('Signed out.'); });

/* ---------- tabs ---------- */
$$('.admin-tabs [data-tab]').forEach((tab) => tab.addEventListener('click', () => {
  $$('.admin-tabs [data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
  $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
}));

/* ---------- fanarts ---------- */
async function loadFanarts() {
  const { data, error } = await sb.from('fanarts').select('*').order('sort').order('created_at', { ascending: false });
  if (error) return notice(error.message, true);
  $('#fanart-total').textContent = `· ${data.length}`;
  const list = $('#fanart-list');
  list.replaceChildren();
  if (!data.length) list.append(el('p', { class: 'empty-note', text: 'No fanarts yet. Upload the first one above.' }));
  for (const f of data) {
    list.append(el('div', { class: 'admin-item' },
      el('img', { src: fanartUrl(f.image_path), alt: '' }),
      el('div', { class: 'info' },
        el('b', { text: f.title }),
        el('p', { text: `by ${f.artist}${f.handle ? ' · ' + f.handle : ''}` }),
        el('p', { class: 'small muted', text: `order ${f.sort}${f.link ? ' · ' + f.link : ''}` })),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn-danger', text: 'Delete', onclick: () => deleteFanart(f) }))));
  }
}

$('#fanart-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = $('#f-file').files[0];
  if (!file) return notice('Pick an image first.', true);
  const btn = $('#f-submit');
  btn.disabled = true;
  btn.textContent = 'Uploading...';
  try {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const up = await sb.storage.from(FANART_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) throw up.error;
    const row = {
      image_path: path,
      title: $('#f-title').value.trim() || 'Untitled',
      artist: $('#f-artist').value.trim() || 'Unknown artist',
      handle: $('#f-handle').value.trim() || null,
      link: $('#f-link').value.trim() || null,
      sort: Number($('#f-sort').value) || 0,
    };
    const ins = await sb.from('fanarts').insert(row);
    if (ins.error) {
      await sb.storage.from(FANART_BUCKET).remove([path]);
      throw ins.error;
    }
    e.target.reset();
    notice(`Added "${row.title}" to the gallery ♡`);
    loadFanarts();
  } catch (err) {
    notice(`Upload failed: ${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Upload fanart';
  }
});

async function deleteFanart(f) {
  if (!confirm(`Delete "${f.title}" by ${f.artist}? This removes the image for good.`)) return;
  const del = await sb.from('fanarts').delete().eq('id', f.id);
  if (del.error) return notice(del.error.message, true);
  if (!/^https?:/.test(f.image_path)) await sb.storage.from(FANART_BUCKET).remove([f.image_path]);
  notice(`Deleted "${f.title}".`);
  loadFanarts();
}

/* ---------- wishes ---------- */
$('#w-filter').addEventListener('change', loadWishes);
async function loadWishes() {
  let q = sb.from('wishes').select('*').order('id', { ascending: false }).limit(1000);
  const filter = $('#w-filter').value;
  if (filter === 'hidden') q = q.eq('hidden', true);
  if (filter === 'reported') q = q.gt('reports', 0);
  const { data, error } = await q;
  if (error) return notice(error.message, true);
  const list = $('#wish-list');
  list.replaceChildren();
  if (!data.length) list.append(el('p', { class: 'empty-note', text: 'Nothing here ♡' }));
  for (const w of data) {
    list.append(el('div', { class: 'admin-item' },
      el('div', { class: 'info' },
        el('div', {},
          el('b', { text: `#${w.id} ${w.name}` }), ` · ${w.country}`,
          w.reports ? el('span', { class: 'badge', text: `${w.reports} report${w.reports > 1 ? 's' : ''}` }) : null,
          w.hidden ? el('span', { class: 'badge hidden-badge', text: 'hidden' }) : null),
        el('p', { text: w.message }),
        el('p', { class: 'small muted', text: new Date(w.created_at).toLocaleString() })),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn-light', text: w.hidden ? 'Show again' : 'Hide', onclick: () => setHidden(w, !w.hidden) }),
        el('button', { type: 'button', class: 'btn-danger', text: 'Delete', onclick: () => deleteWish(w) }))));
  }
}
async function setHidden(w, hidden) {
  const patch = hidden ? { hidden } : { hidden, reports: 0 };
  const { error } = await sb.from('wishes').update(patch).eq('id', w.id);
  if (error) return notice(error.message, true);
  notice(hidden ? `Wish #${w.id} is hidden.` : `Wish #${w.id} is visible again.`);
  loadWishes();
}
async function deleteWish(w) {
  if (!confirm(`Delete wish #${w.id} from ${w.name}? This cannot be undone.`)) return;
  const { error } = await sb.from('wishes').delete().eq('id', w.id);
  if (error) return notice(error.message, true);
  notice(`Deleted wish #${w.id}.`);
  loadWishes();
}

/* ---------- photocards (gacha) ---------- */
async function loadPhotocards() {
  const { data, error } = await sb.from('photocards').select('*').order('sort').order('created_at');
  if (error) return notice(error.message, true);
  $('#pc-total-admin').textContent = `· ${data.length}`;
  const list = $('#pc-list');
  list.replaceChildren();
  if (!data.length) list.append(el('p', { class: 'empty-note', text: 'No photocards yet. Upload some above.' }));
  for (const p of data) {
    list.append(el('div', { class: 'admin-item' },
      el('img', { src: fanartUrl(p.image_path), alt: '' }),
      el('div', { class: 'info' },
        el('b', { text: p.caption || '(no caption)' }),
        el('p', { class: 'small muted', text: `order ${p.sort}` })),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn-danger', text: 'Delete', onclick: () => deletePhotocard(p) }))));
  }
}

$('#pc-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const files = [...$('#pc-files').files];
  if (!files.length) return notice('Pick at least one image.', true);
  const btn = $('#pc-submit');
  btn.disabled = true;
  let done = 0;
  try {
    for (const file of files) {
      btn.textContent = `Uploading ${done + 1}/${files.length}...`;
      const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `pc/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const up = await sb.storage.from(FANART_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw up.error;
      const ins = await sb.from('photocards').insert({
        image_path: path,
        caption: $('#pc-caption').value.trim() || null,
        sort: Number($('#pc-sort').value) || 0,
      });
      if (ins.error) { await sb.storage.from(FANART_BUCKET).remove([path]); throw ins.error; }
      done++;
    }
    e.target.reset();
    notice(`Added ${done} photocard${done > 1 ? 's' : ''} to the gacha ♡`);
  } catch (err) {
    notice(`Upload stopped after ${done} file(s): ${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Upload photocards';
    loadPhotocards();
  }
});

async function deletePhotocard(p) {
  if (!confirm(`Delete this photocard${p.caption ? ` (${p.caption})` : ''}? This removes the image for good.`)) return;
  const del = await sb.from('photocards').delete().eq('id', p.id);
  if (del.error) return notice(del.error.message, true);
  await sb.storage.from(FANART_BUCKET).remove([p.image_path]);
  notice('Photocard deleted.');
  loadPhotocards();
}
