// =========================================================
// SETTINGS — the only file you must edit before going live
// =========================================================

// 1) Supabase (Project Settings → API). The anon key is meant to be public:
//    your data is protected by the RLS rules in supabase/schema.sql.
//    Leave both empty to run the site in "local mode" (wishes only save in
//    the visitor's own browser, the gallery uses the sample list in content.js).
export const SUPABASE_URL = 'https://hfjqvxvaharwtjztemkh.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_g67kR4nMfB1iwQwVByF11A_yaGJhq8x';

// 2) The birthday moment. Countdown ends here, then the cafe "opens".
export const BIRTHDAY = '2027-02-05T00:00:00+09:00';
export const BIRTHDAY_LABEL = '05.02.2027'; // printed on the receipt

// 3) Sharing
export const SITE_URL = 'https://taehyunscatcafe.vercel.app'; // put your real link here
export const HASHTAG = ''; // e.g. 'HappyTaehyunDay' (no #). Leave empty to skip.

// (How many reports hide a wish is set in supabase/schema.sql: report_wish.)
