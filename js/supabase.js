// Shared Supabase helpers (used by main.js and admin.js).
// The Supabase library only loads when config.js has your keys,
// so the site still works in "local mode" without it.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const FANART_BUCKET = 'fanarts';

let client = null;
export async function getSupabase() {
  if (!isConfigured) return null;
  if (!client) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return client;
}

// Turns a stored file path into a public image link (full links pass through)
export function fanartUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${FANART_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
