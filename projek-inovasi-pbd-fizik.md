# Kertas Kerja Projek Inovasi Pendidikan Fizik

---

## Maklumat Projek

| Perkara | Butiran |
| :--- | :--- |
| **Tajuk Inovasi** | **FizikTrack PBD:** Sistem Pengurusan dan Dokumentasi Pentaksiran Bilik Darjah Bersepadu Berasaskan Konsep *"Sekali Rekod, Tiga Output"* untuk Pengajaran Fizik Tingkatan 4 |
| **Nama Ahli Kumpulan** | 1. ______________________________________________<br>2. ______________________________________________<br>3. ______________________________________________<br>4. ______________________________________________ |
| **Nama Pensyarah** | ______________________________________________ |

---

## 1. Pengenalan

Transformasi sistem pendidikan di Malaysia melalui Kurikulum Standard Sekolah Menengah (KSSM) telah mengalihkan fokus pentaksiran daripada pendekatan yang terlalu berorientasikan peperiksaan kepada pentaksiran holistik dan berterusan melalui **Pentaksiran Bilik Darjah (PBD)** (Kementerian Pendidikan Malaysia [KPM], 2019). PBD berperanan sebagai komponen penting dalam pengajaran dan pembelajaran (PdP) kerana membolehkan guru menilai perkembangan kognitif, psikomotor, dan afektif murid secara berterusan, mengenal pasti kekuatan serta kelemahan pembelajaran, dan seterusnya merancang tindakan susulan yang bersesuaian (Black & Wiliam, 1998; KPM, 2019).

Dalam konteks mata pelajaran **Fizik Tingkatan 4**, pelaksanaan PBD menuntut ketelitian dan kepelbagaian kaedah pentaksiran. Hal ini demikian kerana Fizik bukan sahaja melibatkan penguasaan konsep abstrak dan penyelesaian masalah kuantitatif, malah merangkumi kemahiran proses sains, kemahiran manipulatif makmal, pentafsiran graf, serta aplikasi konsep dalam situasi kehidupan sebenar (KPM, 2018). Oleh itu, guru Fizik perlu mengumpul bukti (*eviden*) pentaksiran secara menyeluruh melalui latihan bertulis, ujian, pemerhatian langsung, aktiviti amali di makmal, dan hasil kerja murid bagi menentukan Tahap Penguasaan (TP1 hingga TP6) secara adil dan tepat.

Walau bagaimanapun, realiti pelaksanaan di sekolah menengah harian menunjukkan bahawa sebahagian besar masa dan tenaga guru sering terserap oleh proses dokumentasi yang berulang serta tidak bersepadu. Keperluan mengemas kini rekod transit, menyediakan analisis pencapaian, dan memindahkan data ke dalam sistem pelaporan sekolah secara berasingan menjadi kekangan utama yang menjejaskan tumpuan guru terhadap aspek pedagogi. Sehubungan dengan itu, inovasi **FizikTrack PBD** direka bentuk sebagai penyelesaian aplikasi web progresif (*Web App / PWA*) berkonsepkan *offline-first*, kos sifar, dan serasi dengan ekosistem **DELIMa KPM** bagi membantu guru Fizik mengurus serta merekod PBD dengan lebih cekap, sistematik, dan bermakna tanpa menjejaskan kualiti serta integriti pentaksiran murid.

---

## 2. Latar Belakang

Isu dokumentasi PBD dapat dilihat dengan jelas melalui senario sebenar yang dihadapi oleh **Cikgu Farah**, seorang guru Fizik Tingkatan 4 di sebuah sekolah menengah harian yang mengajar seramai **68 orang murid** (lazimnya merangkumi dua hingga tiga buah kelas aliran Sains). Selaras dengan keperluan Dokumen Standard Kurikulum dan Pentaksiran (DSKP) Fizik Tingkatan 4 yang merangkumi enam bab utama—iaitu *Pengukuran*, *Daya dan Gerakan I*, *Kegravitian*, *Haba*, *Gelombang*, dan *Cahaya dan Optik* (KPM, 2018)—beliau perlu melaksanakan pentaksiran secara berterusan menggunakan sekurang-kurangnya lima kaedah utama: latihan harian, ujian topikal, pemerhatian dalam bilik darjah dan makmal, aktiviti amali, serta hasil kerja murid seperti laporan eksperimen dan tugasan projek.

Cabaran utama yang dihadapi oleh Cikgu Farah bukan terletak pada pelaksanaan pentaksiran itu sendiri, sebaliknya pada **beban pengurusan dan penyelarasan dokumentasi** yang berlapis-lapis. Secara khusus, terdapat tiga punca utama permasalahan yang dikenal pasti:

1. **Pertindihan Kemasukan Data (*Redundant Data Entry*):** Maklumat tahap penguasaan bagi 68 orang murid perlu direkodkan terlebih dahulu dalam *rekod transit PBD* (sama ada dalam bentuk cetakan kertas atau fail hamparan berasingan), kemudian disalin semula ke dalam *rekod analisis pencapaian murid* untuk tujuan pemantauan panitia atau pentadbir, dan akhirnya dimasukkan sekali lagi ke dalam *sistem pelaporan sekolah* (seperti Sistem Pengurusan Pentaksiran Bersepadu, SPPB / portal IDME).
2. **Kerumitan Menyelaras Pelbagai Sumber Eviden Fizik:** Pentaksiran Fizik berlaku di dua persekitaran berbeza—bilik darjah (latihan dan ujian) serta makmal Fizik (pemerhatian kemahiran manipulatif dan aktiviti amali). Catatan pemerhatian di makmal yang direkod secara manual pada helaian kertas atau buku catatan sering tertangguh untuk dipindahkan ke rekod utama, sekali gus meningkatkan risiko keciciran eviden dan ralat transkripsi.
3. **Kekurangan Masa untuk Analisis dan Tindakan Susulan:** Akibat masa yang panjang dihabiskan untuk kerja perkeranian menyelaraskan ketiga-tiga dokumen tersebut, masa guru untuk menganalisis pola kesilapan konsep murid (contohnya kesukaran mentafsir graf gerakan atau memahami muatan haba tentu) serta merancang tindakan susulan—sama ada intervensi pemulihan, pengukuhan, atau pengayaan—menjadi amat terhad.

| Aspek Dokumentasi Semasa | Cabaran Utama bagi 68 Orang Murid | Kesan terhadap PdP dan Pentaksiran |
| :--- | :--- | :--- |
| **Rekod Transit PBD** | Catatan amali dan pemerhatian di makmal perlu dipindahkan secara manual ke borang transit bagi setiap Standard Pembelajaran (SP). | Mengambil masa lama; eviden pemerhatian mudah tercicir atau tidak konsisten. |
| **Rekod Analisis Pencapaian** | Guru perlu mengira taburan TP1–TP6 secara manual dan mengenal pasti murid lemah merentasi 6 bab Fizik. | Analisis lewat disiapkan; miskonsepsi murid hanya dikesan selepas ujian sumatif. |
| **Pelaporan Sistem Sekolah** | Data daripada rekod transit perlu disemak silang dan ditaip semula ke sistem pelaporan rasmi. | Berlaku pertindihan kerja (*double/triple entry*) dan risiko ralat pemindahan data. |
| **Tindakan Susulan (Intervensi)** | Tiada paparan ringkas yang menghubungkan jurang TP dengan bahan atau strategi intervensi. | Tindakan susulan bersifat umum dan kurang berfokus kepada keperluan individu murid. |

Keadaan ini bercanggah dengan matlamat asal PBD yang menekankan pentaksiran untuk pembelajaran (*assessment for learning*) dan bukannya semata-mata pelaporan pentadbiran (KPM, 2019). Oleh itu, satu inovasi pengurusan PBD yang praktikal, mudah diakses melalui telefon pintar semasa aktiviti amali, bersepadu dalam satu pangkalan data tunggal, serta tidak membebankan sekolah dari segi kos amat diperlukan.

---

## 3. Objektif

### Objektif Umum
Mereka bentuk dan membangunkan satu sistem pengurusan dokumentasi PBD digital yang bersepadu, praktikal, dan mesra guru bagi memperkasa kecekapan perekodan serta kebermaknaan analisis PBD dalam pengajaran Fizik Tingkatan 4 tanpa menjejaskan kualiti pentaksiran murid.

### Objektif Khusus
Secara khususnya, inovasi **FizikTrack PBD** dibangunkan untuk:

1. **Membangunkan sistem dokumentasi PBD bersepadu berasaskan aplikasi web** (*FizikTrack PBD*) dengan prinsip *"Sekali Rekod, Tiga Output"* yang beroperasi secara luar talian (*offline-first*), disesuaikan dengan DSKP Fizik Tingkatan 4, dan menyokong eksport terus ke Google Sheets (DELIMa), Microsoft Excel, serta templat pelaporan sekolah.
2. **Mengurangkan beban masa dan pertindihan kerja dokumentasi** Cikgu Farah dalam mengurus rekod transit PBD, analisis pencapaian, dan penyediaan data pelaporan sekolah bagi seramai 68 orang murid.
3. **Menyediakan papan pemuka (*dashboard*) analisis pencapaian masa nyata** yang mampu mengesan murid berisiko (TP1–TP2) serta memaparkan cadangan tindakan susulan khusus mengikut topik Fizik Tingkatan 4.
4. **Memelihara kualiti, ketekalan, dan kesahan pentaksiran profesional guru** merentasi semua kaedah pentaksiran Fizik (latihan, ujian, pemerhatian, aktiviti amali, dan hasil kerja murid) selaras dengan garis panduan PBD KPM.

---

## 4. Metodologi

Pembangunan inovasi **FizikTrack PBD** berpandukan **Model Reka Bentuk Instruksional ADDIE** (Branch, 2009) yang merangkumi lima fasa berstruktur dan iteratif, iaitu **Analisis (*Analysis*)**, **Reka Bentuk (*Design*)**, **Pembangunan (*Development*)**, **Pelaksanaan (*Implementation*)**, dan **Penilaian (*Evaluation*)**. Model ADDIE dipilih kerana keupayaannya memastikan inovasi yang dibangunkan benar-benar berpaksikan keperluan sebenar pengguna di lapangan serta melalui proses semakan kualiti yang sistematik sebelum digunakan secara meluas.

```text
[1. ANALISIS] ---> [2. REKA BENTUK] ---> [3. PEMBANGUNAN] ---> [4. PELAKSANAAN] ---> [5. PENILAIAN]
  Keperluan          Seni Bina 1->3        Aplikasi Web          Rintis 2 Kelas        Formatif &
  Cikgu Farah &      Output & UI           Offline-First         (68 Murid T4)         Sumatif
  DSKP Fizik T4      Mesra Makmal          (HTML/CSS/JS)                               (Masa & Kualiti)
       ^                                                                                     |
       |___________________________ Penambahbaikan Iteratif _________________________________|
```

### Fasa 1: Analisis (*Analysis*)
Pada fasa ini, analisis menyeluruh dijalankan terhadap tiga dimensi utama:
- **Analisis Pengguna dan Konteks:** Mengenal pasti kekangan masa Cikgu Farah dalam mengurus 68 orang murid Fizik Tingkatan 4 di sekolah menengah harian, kekerapan sesi makmal, serta kebolehan penggunaan peranti (telefon pintar dan komputer riba) dalam kalangan guru.
- **Analisis Kandungan Kurikulum:** Memetakan keseluruhan 6 bab, Standard Kandungan (SK), Standard Pembelajaran (SP), dan deskriptor Standard Prestasi (TP1–TP6) daripada DSKP Fizik Tingkatan 4 (KPM, 2018), termasuk senarai eksperimen wajib.
- **Analisis Keperluan Dokumen dan Infrastruktur:** Membandingkan struktur lajur yang diperlukan oleh Rekod Transit PBD, Rekod Analisis Panitia, dan templat pelaporan sekolah (SPPB/IDME). Analisis infrastruktur sekolah turut mengenal pasti isu capaian Wi-Fi yang tidak sekata di makmal Fizik, sekali gus menetapkan keperluan fungsi penyimpanan luar talian (*offline mode*).

### Fasa 2: Reka Bentuk (*Design*)
Fasa ini menterjemahkan dapatan analisis kepada pelan tindakan teknikal dan antaramuka sistem:
- **Seni Bina *"Sekali Rekod, Tiga Output"*:** Mereka bentuk satu pangkalan data induk (*Single Source of Truth*) yang memautkan empat jadual utama, iaitu (i) Profil Murid (68 murid), (ii) Indeks DSKP Fizik Tingkatan 4, (iii) Log Eviden Pentaksiran, dan (iv) Bank Cadangan Intervensi & Pengayaan.
- **Reka Bentuk Antaramuka Mesra Makmal:** Menyediakan paparan mudah alih yang ringkas (*minimalist UI*) dengan pilihan senarai lungsur (*dropdown*), butang pemilihan TP pantas (1–6), dan mod perekodan berkelompok (*batch entry*) bagi tugasan latihan atau ujian kelas.
- **Reka Bentuk Sokongan Pertimbangan Profesional:** Selaras dengan garis panduan KPM (2019), penentuan TP keseluruhan murid **tidak** menggunakan purata aritmetik secara automatik semata-mata. Sebaliknya, sistem direka bentuk untuk memaparkan profil perkembangan (mod, trend terkini, dan kepelbagaian instrumen) bagi membantu guru membuat **pertimbangan profesional** (*professional judgement*) yang sahih.
- **Privasi dan Keselamatan Data:** Menetapkan akses berteraskan sesi log masuk guru yang disulitkan (perbandingan PIN masa malar menggunakan Web Crypto `timingSafeEqual` dan token sesi HMAC-SHA256 dalam kuki `HttpOnly; Secure`) bagi memastikan hanya guru terlibat dapat melihat dan menyunting rekod murid.

### Fasa 3: Pembangunan (*Development*)
Prototaip berfungsi penuh **FizikTrack PBD** dibangunkan sebagai sebuah **Aplikasi Web Progresif Hibrid (*Cloud-Synced + Offline-First Web App*)** yang ringan, kos sifar, dan boleh dibuka secara terus melalui pelayar komputer riba mahupun telefon pintar:
- **Antaramuka Responsif (HTML5 & CSS3):** Menyokong paparan papan pemuka penuh pada skrin komputer riba di bilik guru serta paparan mudah alih mesra makmal pada telefon pintar, termasuk gaya cetakan (`@media print`) untuk fail panitia.
- **Pelayan API & Pangkalan Data Awan (Cloudflare Workers + Cloudflare D1):** Fail aplikasi web dihidangkan melalui *Workers Static Assets* bersama laluan API selamat (`/api/...`) yang disambungkan kepada pangkalan data SQL terurus **Cloudflare D1**. Seni bina ini membolehkan setiap rekod yang disimpan di telefon pintar di makmal disegerakkan secara automatik dan masa nyata ke komputer riba atau mana-mana peranti lain milik guru.
- **Baris Gilir Luar Talian (*Offline Queue*) & Eksport Bersepadu (JavaScript):** Sekiranya capaian internet terputus di makmal Fizik, rekod baharu disimpan sementara dalam storan tempatan pelayar (`localStorage`) dan disegerakkan secara automatik ke Cloudflare D1 sebaik sahaja talian pulih. Sistem turut merangkumi modul **Urus Murid** (sokongan import pukal dari Excel), eksport CSV (UTF-8 BOM) selari Microsoft Excel/Google Sheets/SPPB, salinan terus papan keratan, serta sandaran JSON.

### Fasa 4: Pelaksanaan (*Implementation*)
Sistem yang siap dibangunkan diuji secara rintis (*pilot implementation*) dalam situasi sebenar pengajaran Fizik Tingkatan 4:
- **Sesi Orientasi Ringkas:** Guru diberi taklimat penggunaan selama 30 minit beserta panduan rujukan pantas satu muka surat dan video tutorial berdurasi 5 minit.
- **Penggunaan di Lapangan:** Cikgu Farah mengaplikasikan *FizikTrack PBD* terhadap 68 orang murid (2 kelas) merentasi satu hingga dua bab terpilih (contohnya Bab 2: *Daya dan Gerakan I* dan Bab 4: *Haba*) selama empat hingga enam minggu, melibatkan kesemua lima instrumen pentaksiran (latihan, ujian, pemerhatian, aktiviti amali, dan hasil kerja murid).

### Fasa 5: Penilaian (*Evaluation*)
Penilaian dijalankan dalam dua peringkat bagi memastikan keberkesanan dan kebolehpercayaan inovasi:
- **Penilaian Formatif:** Dijalankan semasa fasa reka bentuk dan pembangunan melalui semakan pakar (pensyarah pendidikan Fizik / guru cemerlang Fizik) bagi mengesahkan ketepatan pemetaan DSKP, kejelasan deskriptor TP, serta kebolehgunaan antaramuka sebelum pelaksanaan rintis.
- **Penilaian Sumatif:** Dijalankan selepas fasa pelaksanaan melalui empat indikator utama:
  1. *Kecekapan Masa:* Perbandingan purata masa dokumentasi seminggu (sebelum vs. selepas penggunaan inovasi).
  2. *Ketepatan Data:* Semakan silang antara rekod transit, analisis pencapaian, dan helaian pelaporan untuk memastikan kadar ralat pemindahan data adalah sifar.
  3. *Kebolehgunaan Sistem:* Penilaian kepuasan pengguna menggunakan skala *System Usability Scale* (SUS) oleh guru Fizik.
  4. *Kebermaknaan Pedagogi:* Refleksi dan rekod kekerapan pelaksanaan tindakan susulan (intervensi/pengayaan) yang berjaya dirancang hasil daripada papan pemuka analisis.

---

## 5. Inovasi yang Dibangunkan

Inovasi yang dibangunkan dinamakan **FizikTrack PBD**, iaitu sebuah sistem pengurusan dan dokumentasi PBD bersepadu khusus untuk mata pelajaran Fizik Tingkatan 4 yang dibina berasaskan prinsip **"Sekali Rekod, Tiga Output Automatik"** (*Single Entry, Multiple Outputs*).

### 5.1 Seni Bina Aliran Kerja *FizikTrack PBD*

```text
   +-----------------------------------------------------------------------+
   |     INPUT TUNGGAL (APLIKASI WEB FIZIKTRACK PBD — TELEFON / LAPTOP)    |
   |  Guru log masuk & merekod sekali (Mod Makmal Quick-Log / Berkelompok) |
   |  - Pilih Kelas & Murid (Urus Murid / Import Excel — 68 Murid T4)      |
   |  - Pilih Bab & Standard Pembelajaran (DSKP Fizik Tingkatan 4)         |
   |  - Pilih Kaedah: [Latihan | Ujian | Pemerhatian | Amali | Hasil Kerja]|
   |  - Pilih TP (TP1-TP6) berpandukan rujukan pantas deskriptor + Eviden  |
   +-----------------------------------+-----------------------------------+
                                       |
         Auto-Sync Masa Nyata (Cloudflare Workers + Baris Gilir Offline)
                                       v
   +-----------------------------------------------------------------------+
   |       PANGKALAN DATA AWAN TERPUSAT (CLOUDFLARE D1 SQL DATABASE)       |
   |          Data sentiasa terkini di semua peranti milik guru            |
   +-------------------+-------------------------------+-------------------+
                       |                               |
          +------------+------------+                  |
          v                         v                  v
+-------------------+   +-----------------------+   +----------------------+
|    OUTPUT 1       |   |       OUTPUT 2        |   |       OUTPUT 3       |
| Rekod Transit PBD |   | Papan Pemuka Analisis |   |  Helaian Pelaporan   |
|                   |   |  & Tindakan Susulan   |   |    Sistem Sekolah    |
| - Matriks Murid x |   | - Graf taburan TP1-6  |   | - Profil bukti untuk |
|   Bab / SP (6 Bab)|   | - Amaran awal TP1-TP2 |   |   pertimbangan       |
| - Kod warna TP &  |   | - Analisis kelemahan  |   |   profesional guru   |
|   Profil Murid    |   |   mengikut bab/kaedah |   | - Eksport CSV / Salin|
| - Cetak & Eksport |   | - Bank intervensi &   |   |   selari SPPB/IDME   |
|   CSV (Excel)     |   |   log tindakan susulan|   |   & ulasan automatik |
+-------------------+   +-----------------------+   +----------------------+
```

### 5.2 Empat Modul Teras Inovasi

#### Modul 1: Antaramuka Perekodan Pantas (*Quick-Log* Mudah Alih & Berkelompok)
Direka khusus untuk kesesuaian suasana pengajaran Fizik di bilik darjah dan makmal:
- **Mod Individu di Makmal:** Semasa meronda meja eksperimen (contohnya eksperimen *Bandul Ringkas* atau *Hukum Pembiasan Cahaya*), Cikgu Farah membuka aplikasi di telefon pintar, memilih nama murid, memilih jenis eviden (*Aktiviti Amali* atau *Pemerhatian*), dan mengetik TP yang dicapai. Jika perlu, foto susunan radas atau graf murid boleh dirakam terus sebagai eviden digital.
- **Mod Berkelompok (*Batch Entry*):** Bagi latihan bertulis atau ujian topikal yang melibatkan 68 orang murid, guru boleh memasukkan skor terus melalui paparan jadual ringkas mengikut kelas tanpa perlu membuka borang satu per satu.
- **Rujukan Pantas Deskriptor TP:** Setiap Standard Pembelajaran disertakan paparan ringkas kriteria TP1 hingga TP6 terus pada skrin bagi memastikan pemberian TP sentiasa tepat dan tekal tanpa perlu menyelak dokumen DSKP yang tebal.
- **Keupayaan Hibrid Awan & Luar Talian (*Cloud Auto-Sync + Offline Queue*):** Setiap rekod terus disegerakkan ke pangkalan data awan **Cloudflare D1** supaya sentiasa terkini di telefon pintar dan komputer riba guru. Jika liputan internet terputus di makmal, rekod disimpan sementara dalam baris gilir tempatan dan dihantar automatik sebaik sahaja talian pulih.

#### Modul 2: Penjana Rekod Transit PBD Automatik
Setiap rekod daripada Modul 1 disalurkan secara masa nyata ke helaian **Rekod Transit PBD**:
- Memaparkan matriks lengkap 68 orang murid mengikut 6 bab dan Standard Pembelajaran Fizik Tingkatan 4.
- Menggunakan pengekodan warna automatik (contohnya merah bagi TP1–TP2, kuning bagi TP3–TP4, hijau bagi TP5–TP6) bagi membolehkan guru mengimbas status penguasaan kelas dalam beberapa saat.
- Merekodkan jejak bukti (*audit trail*) meliputi tarikh pentaksiran dan kepelbagaian instrumen (latihan, ujian, pemerhatian, amali, hasil kerja) bagi memastikan setiap murid dinilai menggunakan lebih daripada satu kaedah.

#### Modul 3: Papan Pemuka Analisis & Hab Tindakan Susulan (*Analytics & Intervention Hub*)
Modul ini menangani secara langsung cabaran Cikgu Farah yang kekurangan masa untuk menganalisis data dan merancang intervensi:
- **Visualisasi Prestasi Masa Nyata:** Menjana graf bar taburan TP1–TP6 secara automatik mengikut kelas, bab, dan jenis pentaksiran.
- **Senarai Amaran Awal (*Early Warning List*):** Mengasingkan secara automatik nama murid yang memperoleh TP1–TP2 atau yang belum melengkapkan aktiviti amali wajib supaya tiada murid daripada 68 orang tersebut tercicir.
- **Pengesanan Topik Kritikal:** Mengenal pasti Standard Pembelajaran yang mencatatkan peratusan penguasaan terendah (contohnya graf halaju-masa dalam Bab 2 *Daya dan Gerakan I* atau konsep muatan haba pendam dalam Bab 4 *Haba*).
- **Cadangan Tindakan Susulan Berstruktur:** Memautkan kelemahan topik dengan bank cadangan strategi pengajaran terbeza, seperti:
  - *Pemulihan (TP1–TP2):* Penggunaan simulasi interaktif (seperti PhET Simulations), lembaran kerja berpandu langkah demi langkah, dan bimbingan berfokus kumpulan kecil.
  - *Pengukuhan (TP3–TP4):* Latih tubi aplikasi masalah berstruktur dan perbincangan rakan sebaya (*peer instruction*).
  - *Pengayaan (TP5–TP6):* Tugasan inkuiri terbuka, penyelesaian masalah KBAT, dan projek mini reka cipta STEM.
- **Log Tindakan Susulan:** Menyediakan ruang ringkas untuk guru mencatat intervensi yang telah dilaksanakan dan memantau peningkatan TP murid selepas intervensi.

#### Modul 4: Penyelaras Pertimbangan Profesional & Eksport Pelaporan Sekolah
Menjelang tempoh pelaporan PBD (pertengahan dan akhir sesi akademik):
- Sistem memaparkan **Kad Ringkasan Bukti Murid** bagi setiap 68 orang murid—menunjukkan trend TP merentasi kesemua lima jenis instrumen serta catatan tindakan susulan.
- Berdasarkan paparan menyeluruh ini, Cikgu Farah mengesahkan **TP Keseluruhan** menggunakan pertimbangan profesional beliau sendiri, memastikan penilaian kekal adil, manusiawi, dan mematuhi prinsip PBD KPM.
- Setelah disahkan, sistem menjana satu helaian rumusan bersih (susunan abjad nama murid, nombor kad pengenalan/ID, TP keseluruhan, dan ulasan deskriptif cadangan) yang selari dengan struktur input sistem pelaporan sekolah (SPPB/IDME) untuk disalin atau dieksport dengan pantas tanpa ralat transkripsi.

### 5.3 Contoh Senario Penggunaan Praktikal (1 Minggu PdP Cikgu Farah)
Bagi topik **Bab 2: Daya dan Gerakan I (Eksperimen Pecutan Troli Menggunakan Jangka Masa Detik)**:
1. **Semasa sesi makmal (60 minit):** Cikgu Farah menggunakan telefon pintar dalam mod *Quick-Log* untuk menilai kemahiran manipulatif dan kerjasama 34 murid bagi kelas pertama (dan 34 murid kelas kedua pada sesi berikutnya) — mengambil masa kira-kira 5–8 minit secara bersepadu semasa meronda makmal.
2. **Selepas menyemak laporan amali (15 minit):** Cikgu Farah memasukkan TP analisis graf dan kesimpulan melalui mod *Batch Entry* pada komputer riba.
3. **Hasil serta-merta (0 minit kerja tambahan):** Rekod transit bagi kesemua 68 murid telah lengkap dikemas kini; papan pemuka serta-merta memaparkan bahawa 9 orang murid masih berada pada TP2 dalam pengiraan kecerunan graf halaju-masa, bersama cadangan latihan pemulihan berpandu untuk sesi kelas berikutnya.

### 5.4 Perbandingan Proses Dokumentasi Sebelum dan Selepas Inovasi

| Dimensi Perbandingan | Kaedah Konvensional (Sebelum Inovasi) | FizikTrack PBD (Selepas Inovasi) |
| :--- | :--- | :--- |
| **Kekerapan Kemasukan Data** | 3 kali berasingan (Transit -> Analisis -> Pelaporan). | **Sekali sahaja** (*Single Entry*); 3 output dijana automatik. |
| **Perekodan Amali Makmal** | Catatan kertas berasingan; perlu ditaip semula di bilik guru. | Terus melalui telefon pintar (sokongan *offline*) beserta pilihan foto eviden. |
| **Rujukan Deskriptor TP** | Perlu merujuk fail DSKP fizikal/PDF secara berasingan. | Terbina dalam aplikasi bagi setiap Standard Pembelajaran. |
| **Analisis Pencapaian** | Kiraan manual dan mengambil masa berjam-jam sebelum pelaporan. | Masa nyata (*real-time dashboard*) dengan amaran awal TP1–TP2. |
| **Tindakan Susulan** | Lewat dirancang akibat kekangan masa dokumentasi. | Segera dan berfokus mengikut topik lemah + bank cadangan intervensi. |
| **Kos Pembangunan** | Kos percetakan borang transit dan fail fizikal berulang. | **Kos sifar** (aplikasi web sumber terbuka tanpa langganan berbayar). |

---

## 6. Perbincangan

### 6.1 Peningkatan Kecekapan Pengurusan Masa dan Pengurangan Beban Dokumentasi
Kekuatan utama **FizikTrack PBD** terletak pada prinsip *Single Source of Truth* yang menghapuskan kerja pemindahan data secara manual antara rekod transit, analisis pencapaian, dan sistem pelaporan sekolah. Dalam senario Cikgu Farah yang mengajar 68 orang murid merentasi pelbagai Standard Pembelajaran Fizik Tingkatan 4, penghapusan pertindihan kerja ini berupaya menjimatkan sebahagian besar masa dokumentasi mingguan serta mengelakkan kesesakan kerja (*bottleneck*) pada hujung penggal pelaporan. Selain menjimatkan masa, automasi pengiraan dan penyelarasan data turut meminimumkan ralat transkripsi yang lazim berlaku apabila guru menyalin skor daripada borang kertas ke fail digital.

### 6.2 Pengekalan Kualiti dan Integriti Pentaksiran Fizik
Satu kebimbangan utama dalam mendigitalkan PBD ialah risiko pentaksiran bertukar menjadi proses mekanikal semata-mata yang mengetepikan keunikan perkembangan murid. **FizikTrack PBD** menangani kebimbangan ini melalui dua mekanisme teras:
1. **Kesepaduan Lima Instrumen Eviden:** Sistem menggalakkan guru merekod kepelbagaian bukti (latihan, ujian, pemerhatian, amali, dan hasil kerja) secara seimbang, termasuk kemahiran manipulatif makmal yang sering terpinggir apabila dokumentasi menjadi terlalu membebankan.
2. **Pemerkasaan Pertimbangan Profesional (*Professional Judgement*):** Sistem tidak memaksa penentuan TP akhir secara purata matematik yang kaku. Sebaliknya, papan pemuka berfungsi sebagai alat sokongan keputusan (*decision-support tool*) yang menghimpunkan sejarah perkembangan murid agar Cikgu Farah dapat menilai peningkatan sebenar murid secara holistik, selaras dengan piawaian KPM (2019).

### 6.3 Memperkukuh Pengajaran Terbeza dan Tindakan Susulan Bermakna
Menurut Black dan Wiliam (1998), pentaksiran formatif hanya membawa peningkatan pencapaian yang signifikan apabila maklumat pentaksiran benar-benar digunakan untuk mengubah suai pengajaran bagi memenuhi keperluan murid. Dengan adanya papan pemuka analitik masa nyata dan senarai amaran awal, masa yang dijimatkan daripada kerja perkeranian dapat disalurkan semula kepada analisis miskonsepsi Fizik. Sebagai contoh, apabila data menunjukkan sekumpulan murid kekal pada TP2 dalam subtopik keseimbangan daya atau haba tentu, guru dapat segera melaksanakan pengajaran terbeza (*differentiated instruction*) pada minggu yang sama—bukan menunggu keputusan peperiksaan akhir tahun.

### 6.4 Kebolehlaksanaan, Keberkesanan Kos, dan Potensi Skalabiliti
Dari sudut praktikaliti di sekolah menengah harian, pembangunan **FizikTrack PBD** sebagai aplikasi web berasaskan piawaian terbuka (HTML5, CSS3, dan JavaScript) menjadikan inovasi ini amat realistik untuk diguna pakai. Guru tidak perlu melanggan perisian berbayar, tidak memerlukan pelayan berbayar, malah boleh membukanya terus di komputer riba atau menghoskannya secara percuma (seperti melalui GitHub Pages) untuk capaian telefon pintar—sekali gus menyokong aspirasi **Dasar Pendidikan Digital** (KPM, 2023). Di samping itu, struktur data *FizikTrack PBD* bersifat modular; panitia sekolah boleh menyesuaikan templat yang sama dengan mudah bagi mata pelajaran **Fizik Tingkatan 5** serta subjek Sains dan STEM lain (seperti Kimia, Biologi, dan Sains Teras) hanya dengan menggantikan fail pemetaan DSKP.

### 6.5 Cabaran Pelaksanaan dan Langkah Mitigasi
Meskipun inovasi ini menawarkan kelebihan yang ketara, beberapa cabaran pelaksanaan di lapangan perlu ditangani secara proaktif:
- **Capaian Internet Tidak Stabil di Makmal Fizik:** Dimigasi melalui seni bina hibrid *offline queue* yang menyimpan perubahan sementara pada peranti dan menyegerakkannya secara automatik ke Cloudflare D1 apabila sambungan pulih.
- **Kesinambungan Data Antara Peranti:** Ditangani melalui pangkalan data awan berpusat **Cloudflare D1** beserta semakan versi automatik lintas peranti, disokong oleh fungsi **Sandar & Pulih (JSON)** sebagai salinan keselamatan tambahan ke Google Drive DELIMa.
- **Tahap Literasi Digital Guru yang Berbeza:** Ditangani melalui reka bentuk antaramuka yang ringkas, butang pemilihan TP yang besar dan berkod warna, fungsi import pukal murid daripada Excel, panduan ringkas penggunaan, serta sokongan rakan sekerja dalam Komuniti Pembelajaran Profesional (PLC) panitia Fizik.
- **Isu Kerahsiaan dan Privasi Data Murid:** Diatasi dengan mewajibkan log masuk guru berasaskan Secret `TEACHER_PIN` yang dibandingkan secara selamat (*timing-safe SHA-256*), kuki sesi `HttpOnly; Secure`, serta sambungan HTTPS penuh di rangkaian Cloudflare.
- **Risiko Kebergantungan Berlebihan kepada Automasi:** Dimigasi melalui sesi PLC panitia dan penegasan reka bentuk sistem bahawa pengesahan TP akhir sentiasa memerlukan semakan dan pertimbangan profesional guru.

---

## 7. Kesimpulan

Cabaran dokumentasi Pentaksiran Bilik Darjah yang dihadapi oleh Cikgu Farah mencerminkan isu sistemik yang memerlukan penyelesaian praktikal dan berteraskan keperluan sebenar bilik darjah serta makmal Fizik. Melalui pembangunan **FizikTrack PBD** yang berpandukan Model ADDIE dan berasaskan prinsip *"Sekali Rekod, Tiga Output"*, pengurusan rekod transit, analisis pencapaian, dan penyediaan pelaporan sekolah bagi seramai 68 orang murid dapat disatukan dalam satu ekosistem digital yang cekap, percuma, dan mudah digunakan.

Lebih penting lagi, inovasi ini mengembalikan roh sebenar PBD dalam pengajaran Fizik Tingkatan 4—iaitu mengalihkan tumpuan guru daripada beban pentadbiran yang berulang kepada analisis perkembangan pembelajaran secara berterusan serta perancangan tindakan susulan yang bermakna. Dengan mengekalkan peranan pertimbangan profesional guru dan menyokong kesemua bentuk eviden termasuk aktiviti amali makmal, *FizikTrack PBD* berpotensi menjadi amalan terbaik yang boleh diperluaskan ke seluruh panitia Fizik dan mata pelajaran Sains lain demi meningkatkan kualiti pendidikan STEM di Malaysia.

---

## Rujukan

Black, P., & Wiliam, D. (1998). Inside the black box: Raising standards through classroom assessment. *Phi Delta Kappan*, *80*(2), 139–148.

Branch, R. M. (2009). *Instructional design: The ADDIE approach*. Springer.

Kementerian Pendidikan Malaysia. (2013). *Pelan Pembangunan Pendidikan Malaysia 2013–2025 (Pendidikan Prasekolah hingga Lepas Menengah)*. Kementerian Pendidikan Malaysia.

Kementerian Pendidikan Malaysia. (2018). *Kurikulum Standard Sekolah Menengah (KSSM): Dokumen Standard Kurikulum dan Pentaksiran (DSKP) Fizik Tingkatan 4 dan 5*. Bahagian Pembangunan Kurikulum.

Kementerian Pendidikan Malaysia. (2019). *Panduan Pelaksanaan Pentaksiran Bilik Darjah (Edisi ke-2)*. Bahagian Pembangunan Kurikulum.

Kementerian Pendidikan Malaysia. (2023). *Dasar Pendidikan Digital*. Kementerian Pendidikan Malaysia.
