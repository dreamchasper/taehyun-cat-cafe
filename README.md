# Taehyun's Cat Cafe ☕🐾

Website ulang tahun Taehyun (fan project non-komersial). Isinya HTML + CSS + JavaScript biasa, tanpa build tool, jadi bisa langsung di-upload ke Vercel, GitHub Pages, atau Netlify.

- `index.html` adalah kafenya (halaman utama)
- `admin.html` adalah Staff Room, khusus kamu & Moana (alamatnya `/admin`)

---

## Isi folder

```
index.html          halaman utama
admin.html          staff room (login, kelola fanart, moderasi ucapan)
css/style.css       semua tampilan
css/admin.css       tambahan tampilan staff room
js/config.js        ⚙️ PENGATURAN: kunci Supabase, tanggal ultah, link, hashtag
js/content.js       ✏️ ISI: fun fact, kuis, playlist, crew, posisi Blind Cookie
js/main.js          logika halaman utama
js/admin.js         logika staff room
js/supabase.js      koneksi ke Supabase
supabase/schema.sql database + aturan keamanan (tinggal copy-paste)
assets/             gambar
vercel.json         biar /admin jalan tanpa .html
```

Yang biasanya perlu kamu edit cuma **`js/config.js`** dan **`js/content.js`**.

---

## 1. Coba dulu di laptop

Bukanya harus lewat server kecil (kalau dobel-klik `index.html` langsung, JavaScript-nya nggak jalan):

```bash
cd taehyun-cat-cafe
python3 -m http.server 8000
```

Lalu buka http://localhost:8000.

Tanpa Supabase, web jalan dalam **local mode**:
- ucapan cuma tersimpan di browser masing-masing pengunjung
- galeri pakai contoh dari `SAMPLE_FANARTS` di `content.js`

Tips: buka `http://localhost:8000/?open` buat lihat tampilan **setelah countdown habis** ("We're open!").

---

## 2. Masukin gambar

Taruh di folder `assets/` dengan nama ini. Selama gambarnya belum ada, yang muncul kotak abu-abu berlabel:

| File | Dipakai di |
|---|---|
| `assets/dagonyang.png` | maskot di header (✅ sudah ada) |
| `assets/renda.png` | renda kanopi di atas (✅ sudah ada) |
| `assets/cake.png` | kue bulat di Main Menu |
| `assets/tyun.jpg` | foto "Meet Kang Taehyun!" |
| `assets/onyang-barista.png` | Onyang jadi barista |
| `assets/cookie/face.png` | wajah kosong Blind Cookie |
| `assets/cookie/brows.png`, `eye-left.png`, `eye-right.png`, `nose.png`, `mouth.png` | topping Blind Cookie |

**Brief buat artist Blind Cookie:** semua part dikirim sebagai **PNG transparan terpisah**. Wajah sebaiknya kotak (misal 1000×1000). Setelah art-nya masuk, atur posisi benar tiap part di `COOKIE_PARTS` (`content.js`): `x`/`y` dalam persen (0–100) dan `w` = lebar part dalam persen.

Selama art-nya belum ada, game-nya tetap bisa dimainin pakai bentuk sementara (mata, hidung, mulut sederhana).

---

## 3. Setup Supabase (gratis)

### a. Bikin project
1. Daftar di https://supabase.com, lalu **New project**.
2. Masuk ke **Project Settings → API**, copy **Project URL** dan **anon public key**.
3. Tempel ke `js/config.js`:
   ```js
   export const SUPABASE_URL = 'https://xxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJ...';
   ```
   Anon key memang boleh kelihatan publik. Yang ngelindungin data itu aturan RLS di langkah b.

### b. Bikin database
1. Buka **SQL Editor → New query**.
2. Copy-paste seluruh isi `supabase/schema.sql`, lalu klik **Run**.

Langkah ini bikin:
- tabel `wishes` (ucapan / Orders): semua orang bisa kirim dan baca, cuma admin yang bisa hide/hapus
- tabel `fanarts` + storage bucket `fanarts`: semua orang bisa lihat, cuma admin yang bisa upload/hapus
- tabel `admins`: daftar akun staff
- fungsi `report_wish`: ucapan otomatis disembunyikan setelah **3 report** (angkanya bisa diganti di file SQL)
- realtime: ucapan baru langsung muncul di semua pengunjung

### c. Bikin akun admin
1. Buka **Authentication → Sign In / Providers → Email**, pastikan nyala.
2. Matikan **Allow new users to sign up** (biar orang lain nggak bisa bikin akun).
3. Buka **Authentication → Users → Add user → Create new user**. Isi email (boleh bohongan) dan **password yang kamu ingat**, centang *Auto Confirm User*, lalu ulangi buat Moana. Email + password ini yang dipakai login ke Staff Room.
4. Balik ke **SQL Editor** dan jalankan (ganti emailnya):
   ```sql
   insert into public.admins (user_id, note)
   select id, email from auth.users
   where email in ('kamu@email.com', 'moana@email.com')
   on conflict do nothing;
   ```

### d. Atur URL (opsional)
Di **Authentication → URL Configuration**:
- **Site URL**: link web kamu, misal `https://taehyuncatcafe.vercel.app`
- **Redirect URLs**: tambahkan `https://taehyuncatcafe.vercel.app/admin` (dan `http://localhost:8000/admin.html` kalau mau tes di laptop)

---

## 4. Pakai Staff Room

1. Buka `https://web-kamu/admin`.
2. Isi email + password akun staff (yang dibuat di Supabase), lalu klik **Log in**.
3. **Tab Fanarts**: upload gambar, isi judul, artist, @username, link akun, dan urutan. Fanart langsung muncul di galeri, dan bisa dihapus dari sini.
4. **Tab Wishes**: lihat semua ucapan (filter: Reported / Hidden). Ada tombol **Hide**, **Show again**, dan **Delete**.

Halaman admin pakai `noindex`, jadi nggak muncul di Google. Tapi yang beneran ngunci tetap login + tabel `admins`.

---

## 5. Online-kan (Vercel)

1. Upload folder ini ke repo GitHub.
2. Di https://vercel.com: **Add New → Project**, pilih repo-nya, lalu **Deploy**. Nggak perlu setting apa-apa.
3. Ganti `SITE_URL` di `config.js` dengan link Vercel-mu, terus push lagi.

(GitHub Pages juga bisa: Settings → Pages → Deploy from branch.)

---

## 6. Ngubah isi

Semua ada di `js/content.js`:
- **Fun fact**: `FUN_FACTS`
- **Kuis**: `QUIZ` (`c` = nomor jawaban benar, mulai dari 0). Masih **pertanyaan dummy**, ganti dengan yang dari temen-temen ult.
- **Playlist**: `SONGS` (judul, kategori, link Spotify)
- **Crew**: `CREW` (`url` boleh dikosongin)

Di `js/config.js`:
- `BIRTHDAY`: waktu countdown habis (default 5 Feb 2027, 00.00 KST)
- `HASHTAG`: hashtag ultah resmi kalau udah keluar (tanpa #)

---

## Cara kerja tombol di struk

- **download**: ucapan masuk ke Orders, lalu gambar struk (1080×1350) tersimpan.
- **share to X**:
  - di HP: langsung buka menu share dengan gambar struk (pilih X)
  - di laptop: gambar ter-download, lalu X kebuka dengan teks siap posting. Gambarnya tinggal di-attach manual (X nggak ngizinin web lain nempel gambar otomatis).
- **✕**: nutup struk **tanpa** mengirim ucapan.

---

## Catatan

- Font: Griffy, Kanit, dan Silkscreen (Google Fonts).
- Foto & art tetap milik pemiliknya. Cantumkan kredit, dan jangan dipakai buat jualan.
