# Panduan Membuka, Mengguna & Mendemo FizikTrack PBD

Aplikasi web **FizikTrack PBD** telah dibangunkan sepenuhnya di dalam folder `app/` dan sedia digunakan serta didemokan **tanpa memerlukan sambungan internet atau pemasangan perisian tambahan**.

---

## 1. Cara Buka Aplikasi (Serta-Merta)
1. Buka folder `C:\Users\amiru\.gemini\antigravity\scratch\projek-inovasi-pbd-fizik\app\`
2. **Dwiklik** fail `index.html` (buka menggunakan Google Chrome, Microsoft Edge, atau Firefox).
3. Aplikasi akan terus dimuatkan bersama **data contoh 68 orang murid Fizik Tingkatan 4** (`4 Sains 1` dan `4 Sains 2`) serta rekod pentaksiran sampel merentasi Bab 1 hingga Bab 4.

---

## 2. Aliran Demo 5 Minit di Hadapan Pensyarah
Untuk menonjolkan konsep **"Sekali Rekod, Tiga Output Automatik"**, anda boleh ikuti urutan demo ini:

1. **Papan Pemuka (*Dashboard* — Output 2):**
   - Tunjukkan 5 kad KPI (68 murid, jumlah eviden, purata TP, bilangan murid berisiko TP1–TP2, dan peratus liputan amali makmal).
   - Tunjukkan 3 graf automatik (Taburan TP1–TP6, Purata Mengikut Bab 1–6, dan Kepelbagaian 5 Kaedah Eviden).
   - Tunjukkan **Senarai Amaran Awal** murid TP1–TP2.

2. **Perekodan Pantas (*Quick-Log* & *Batch Entry* — Input Tunggal):**
   - Klik **Perekodan Pantas**.
   - Cuba rekod satu pentaksiran *Aktiviti Amali* baharu untuk seorang murid (perhatikan kotak **Rujukan Deskriptor DSKP Fizik T4** berubah secara automatik apabila anda tukar Bab dan TP1–TP6!).
   - Tunjukkan juga tab **Mod Berkelompok (Batch Entry)** yang membolehkan Cikgu Farah memasukkan TP bagi kesemua 34 orang murid satu kelas dalam masa kurang seminit.

3. **Rekod Transit PBD Automatik (Output 1):**
   - Klik **Rekod Transit PBD** untuk membuktikan rekod yang baru dimasukkan tadi **terus muncul secara automatik** dengan kod warna (merah/kuning/hijau).
   - Tukar paparan daripada *Ringkasan 6 Bab* kepada *Perincian SP* bagi mana-mana bab.
   - **Klik nama mana-mana murid** untuk membuka *Modal Profil Bukti Murid* (sejarah penuh eviden + foto jika ada).

4. **Tindakan Susulan & Bank Intervensi:**
   - Klik **Tindakan Susulan**, pilih mana-mana Bab (contohnya *Bab 2: Daya dan Gerakan I*), dan tunjukkan bank cadangan intervensi Pemulihan, Pengukuhan, dan Pengayaan khusus Fizik T4.
   - Klik butang **Guna** pada mana-mana strategi untuk terus mengisi borang log tindakan susulan.

5. **Pertimbangan Profesional & Eksport Sekolah (Output 3):**
   - Klik **Pelaporan & Eksport**.
   - Terangkan bagaimana guru melihat profil bukti (Mod, Terkini, Trend, dan status Amali) lalu **mengesahkan sendiri TP Keseluruhan** mengikut pertimbangan profesional KPM.
   - Klik **Eksport CSV (Format SPPB/IDME)** atau **Salin Jadual (Google Sheets / Excel)** untuk menunjukkan output akhir yang sedia dibuka di Microsoft Excel atau Google Sheets.

---

## 3. Cara Kongsi atau Buka di Telefon Pintar (Hosting Percuma)
Jika anda mahu pensyarah atau rakan membuka aplikasi ini menerusi pautan web (*link*) di telefon pintar:
- **Pilihan Paling Pantas (Netlify Drop):**
  1. Layari `https://app.netlify.com/drop`
  2. Seret dan lepaskan (*drag & drop*) keseluruhan folder `app` ke halaman tersebut.
  3. Anda akan terus mendapat pautan HTTPS percuma yang boleh dibuka di telefon pintar (dan boleh ditambah ke *Home Screen* sebagai PWA!).
- **Pilihan GitHub Pages:** Muat naik isi folder `app/` ke repositori GitHub dan aktifkan *Settings → Pages*.

---

## 4. Sandaran & Tetap Semula Data
Di bahagian bawah bar sisi (*sidebar*):
- **💾 Sandar:** Muat turun semua data sebagai fail `.json` (boleh disimpan dalam Google Drive DELIMa).
- **📂 Pulih:** Muat naik semula fail `.json` di peranti lain.
- **🔄 Reset Demo:** Mengembalikan data contoh asal 68 murid jika anda mahu membersihkan rekod ujian sebelum pembentangan.
