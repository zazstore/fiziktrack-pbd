# Panduan Deploy FizikTrack PBD ke Cloudflare (Cara A: GitHub + Cloudflare Workers & D1)

Panduan ini membolehkan **FizikTrack PBD** menjadi **online secara percuma** dengan pangkalan data awan **Cloudflare D1** — supaya setiap kali guru mengemas kini rekod di telefon pintar, data tersebut terus dikemas kini secara automatik apabila dibuka di komputer riba atau mana-mana peranti lain.

> **Tiada pemasangan perisian (Node.js / CLI) diperlukan di komputer anda.** Semuanya dilakukan terus melalui pelayar web (GitHub + Cloudflare Dashboard).

---

## Ringkasan 5 Langkah Utama (±10 Minit)
1. Muat naik folder projek ke **GitHub**.
2. Cipta pangkalan data **Cloudflare D1** di Cloudflare Dashboard.
3. Tampal `database_id` ke dalam `wrangler.jsonc` terus di GitHub.
4. Sambungkan repositori GitHub ke **Cloudflare Workers Builds** (auto-deploy).
5. Tetapkan Secret **Kod Akses Guru (`TEACHER_PIN`)** di Cloudflare Dashboard.

---

## Langkah 1: Muat Naik Projek ke GitHub
1. Daftar atau log masuk di `https://github.com`.
2. Klik **New repository** (ikon `+` di penjuru kanan atas).
3. Namakan repositori: `fiziktrack-pbd` (pilih **Private** disyorkan, atau Public). Klik **Create repository**.
4. Pada halaman repositori baharu, klik pautan **uploading an existing file**.
5. Seret dan lepaskan (*drag & drop*) fail dan folder berikut dari `C:\Users\amiru\.gemini\antigravity\scratch\projek-inovasi-pbd-fizik\`:
   - `wrangler.jsonc`
   - `schema.sql`
   - `.gitignore`
   - Folder `src/` (mengandungi `worker.js`)
   - Folder `app/` (mengandungi `index.html`, `styles.css`, `data.js`, `app.js`, `manifest.json`)
6. Klik **Commit changes**.

---

## Langkah 2: Cipta Pangkalan Data Cloudflare D1 (Percuma)
1. Daftar atau log masuk akaun percuma di `https://dash.cloudflare.com`.
2. Di menu kiri, pergi ke **Storage & Databases → D1 SQL Database**.
3. Klik **Create Database**.
4. Masukkan nama pangkalan data: `fiziktrack-db` (pilih lokasi terdekat, contohnya **Asia-Pacific**). Klik **Create**.
5. Setelah siap, **salin nilai `Database ID`** (berbentuk rentetan UUID seperti `a1b2c3d4-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).

*(Nota: Anda tidak perlu menaip SQL secara manual — Worker kita akan membina semua jadual SQL secara automatik pada sambungan pertama! Fail `schema.sql` disediakan sebagai rujukan sahaja.)*

---

## Langkah 3: Masukkan `Database ID` ke dalam `wrangler.jsonc` di GitHub
1. Kembali ke repositori GitHub `fiziktrack-pbd` anda.
2. Klik fail `wrangler.jsonc` → klik ikon **pensel (Edit this file)**.
3. Di bahagian bawah fail, ubah bahagian komen `d1_databases` supaya menjadi seperti berikut (gantikan `<TAMPAL_DATABASE_ID_ANDA>` dengan Database ID dari Langkah 2):

```jsonc
  "observability": {
    "enabled": true,
    "logs": {
      "enabled": true,
      "head_sampling_rate": 1
    },
    "traces": {
      "enabled": true,
      "head_sampling_rate": 0.1
    }
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "fiziktrack-db",
      "database_id": "<TAMPAL_DATABASE_ID_ANDA>"
    }
  ]
}
```

4. Klik **Commit changes**.

---

## Langkah 4: Sambungkan GitHub ke Cloudflare Workers Builds
1. Di Cloudflare Dashboard (`https://dash.cloudflare.com`), pergi ke **Compute (Workers) → Workers & Pages**.
2. Klik **Create** → pilih **Continue with GitHub** (atau **Import a repository**).
3. Beri kebenaran akses GitHub dan pilih repositori `fiziktrack-pbd`.
4. Semak tetapan build:
   - **Project name:** `fiziktrack-pbd`
   - **Build command:** *(biarkan kosong)*
   - **Deploy command:** `npx wrangler deploy` *(tetapan lalai)*
5. Klik **Save and Deploy**.
6. Tunggu ±1 minit sehingga status menjadi **Success**. Anda akan menerima URL rasmi seperti:
   `https://fiziktrack-pbd.<subdomain-anda>.workers.dev`

---

## Langkah 5: Tetapkan Kod Akses Rahsia Guru (`TEACHER_PIN`)
Langkah ini melindungi data murid supaya hanya guru yang mempunyai PIN boleh log masuk:

1. Dalam halaman Worker `fiziktrack-pbd` di Cloudflare Dashboard, klik tab **Settings**.
2. Pergi ke bahagian **Variables and Secrets** → klik **Add**.
3. Tambah Secret pertama:
   - **Type:** pilih **Secret** *(penting — jangan pilih Plaintext!)*
   - **Variable name:** `TEACHER_PIN`
   - **Value:** cipta kata laluan / PIN rahsia guru anda (contoh: `FizikT4#2027`)
4. *(Disyorkan)* Tambah Secret kedua:
   - **Type:** pilih **Secret**
   - **Variable name:** `SESSION_SECRET`
   - **Value:** sebarang rentetan rawak panjang (contoh: 32 aksara huruf & nombor rawak)
5. Klik **Deploy / Save**.

---

## Siap! Cara Mula Mengguna di Telefon & Komputer Riba
1. Buka URL Worker anda (`https://fiziktrack-pbd.<subdomain-anda>.workers.dev`) di **komputer riba** atau **telefon pintar**.
2. Masukkan nama guru dan **PIN** yang anda tetapkan dalam Langkah 5 → klik **Log Masuk & Segerak Data Cloud**.
3. Pada kali pertama, klik butang **⚡ Muat Data Demo 68 Murid ke Cloud** (untuk pembentangan/demo) atau terus ke menu **👥 Urus Murid** untuk memasukkan senarai murid sebenar sekolah anda.
4. **Uji Auto-Sync Lintas Peranti:**
   - Buka URL yang sama di telefon pintar dan log masuk.
   - Rekod satu TP baharu di telefon pintar → lihat pada komputer riba anda: dalam beberapa saat (atau apabila klik butang **☁️ Cloud D1 Disegerak**), rekod baharu tersebut terus muncul secara automatik!
5. **Uji Mod Luar Talian (*Offline Queue*):**
   - Jika internet terputus di makmal Fizik, guru tetap boleh menekan **Simpan** — aplikasi memaparkan status **🟠 Offline (menunggu)** dan akan menghantar rekod secara automatik ke Cloudflare D1 sebaik sahaja internet pulih.
