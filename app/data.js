// =============================================================================
// FizikTrack PBD — Data Kurikulum DSKP Fizik Tingkatan 4 (KSSM),
// Bank Intervensi, Senarai 68 Murid & Data Demo Permulaan
// =============================================================================

window.FIZIK_DATA = (function () {
  const METHODS = [
    { id: "Latihan", label: "Latihan", icon: "📝" },
    { id: "Ujian", label: "Ujian", icon: "📋" },
    { id: "Pemerhatian", label: "Pemerhatian", icon: "👀" },
    { id: "Aktiviti Amali", label: "Aktiviti Amali", icon: "🔬" },
    { id: "Hasil Kerja Murid", label: "Hasil Kerja Murid", icon: "📂" }
  ];

  const TP_GENERAL = {
    1: "Mengingat kembali pengetahuan dan kemahiran asas sains/fizik.",
    2: "Memahami pengetahuan dan kemahiran fizik serta dapat menjelaskan kefahaman tersebut.",
    3: "Mengaplikasikan pengetahuan dan kemahiran fizik untuk melaksanakan tugasan mudah.",
    4: "Menganalisis pengetahuan dan kemahiran fizik dalam konteks penyelesaian masalah.",
    5: "Menilai pengetahuan dan kemahiran fizik dalam konteks penyelesaian masalah dan membuat keputusan.",
    6: "Mereka cipta menggunakan pengetahuan dan kemahiran fizik dalam situasi baharu secara kreatif dan inovatif."
  };

  const CHAPTERS = [
    {
      id: "B1",
      code: "Bab 1",
      title: "Pengukuran",
      sps: [
        { code: "1.1.1", title: "Menjelaskan kuantiti fizik (asas & terbitan) serta kuantiti skalar dan vektor", isLab: false },
        { code: "1.2.1", title: "Mentafsir bentuk graf untuk menentukan hubungan antara dua kuantiti fizik", isLab: false },
        { code: "1.2.2", title: "Menganalisis graf untuk mendapatkan rumusan siasatan", isLab: false },
        { code: "1.2.3", title: "Menjalankan penyiasatan saintifik (Eksperimen Bandul Ringkas) dan menulis laporan lengkap", isLab: true }
      ],
      descriptors: {
        1: "Menyatakan contoh kuantiti asas, kuantiti terbitan, skalar dan vektor.",
        2: "Menerangkan perbezaan kuantiti asas/terbitan dan mentafsir bentuk asas graf.",
        3: "Menentukan kecerunan dan pintasan graf serta merekod data eksperimen bandul.",
        4: "Menganalisis graf penyiasatan saintifik dan mengenal pasti ralat pengukuran.",
        5: "Menilai kejituan kaedah pengukuran dan mencadangkan penambahbaikan eksperimen.",
        6: "Merancang dan membentang penyiasatan saintifik lengkap bagi fenomena fizikal baharu."
      },
      interventions: {
        pemulihan: [
          "Latihan kad padanan Kuantiti Asas vs Terbitan dan unit SI asas.",
          "Lembaran kerja berpandu langkah demi langkah melukis paksi dan skala graf.",
          "Tontonan simulasi PhET 'Pendulum Lab' bagi memahami hubungan panjang dan tempoh ayunan."
        ],
        pengukuhan: [
          "Latih tubi menentukan kecerunan graf dan unit kecerunan daripada 5 set data eksperimen.",
          "Semakan rakan sebaya bagi format laporan amali (hipotesis, pemboleh ubah, graf, kesimpulan)."
        ],
        pengayaan: [
          "Tugasan analisis ralat bersistem vs ralat rawak menggunakan eksperimen mini di rumah.",
          "Cabaran graf linearisasi persamaan bukan linear dalam Fizik."
        ]
      }
    },
    {
      id: "B2",
      code: "Bab 2",
      title: "Daya dan Gerakan I",
      sps: [
        { code: "2.1.2", title: "Menentukan jarak, sesaran, laju, halaju dan pecutan (Eksperimen Jangka Masa Detik)", isLab: true },
        { code: "2.2.1", title: "Mentafsir jenis gerakan daripada graf sesaran-masa, halaju-masa dan pecutan-masa", isLab: false },
        { code: "2.3.1", title: "Menerangkan gerakan jatuh bebas dan menentukan nilai pecutan graviti g", isLab: true },
        { code: "2.4.1", title: "Menerangkan konsep inersia dan hubungan antara jisim dengan inersia", isLab: true },
        { code: "2.5.1", title: "Menerangkan momentum dan mengaplikasikan Prinsip Keabadian Momentum", isLab: false },
        { code: "2.6.1", title: "Mentakrif daya dan menyelesaikan masalah menggunakan F = ma", isLab: false },
        { code: "2.7.1", title: "Menjelaskan impuls dan daya impuls dalam situasi keselamatan kenderaan", isLab: false }
      ],
      descriptors: {
        1: "Menyatakan maksud sesaran, halaju, pecutan, inersia, momentum dan impuls.",
        2: "Menerangkan maksud graf gerakan linear dan kesan inersia dalam kehidupan harian.",
        3: "Mengira halaju, pecutan, momentum dan daya (F = ma) bagi situasi gerakan asas.",
        4: "Menganalisis graf halaju-masa (kecerunan & luas bawah graf) serta pelanggaran kenyal/tak kenyal.",
        5: "Menilai ciri keselamatan kenderaan berdasarkan konsep inersia dan daya impuls.",
        6: "Mereka bentuk model sistem perlindungan perlanggaran (contoh: zon remuk/bekas telur) dan mewajarkannya."
      },
      interventions: {
        pemulihan: [
          "Bengkel mini membaca pita detik dan membezakan kecerunan graf s-t vs v-t menggunakan warna.",
          "Simulasi PhET 'Forces and Motion: Basics' untuk memvisualkan hubungan daya paduan dan pecutan.",
          "Kad formula bergambar untuk 4 persamaan gerakan linear (suvat) dengan contoh berpandu."
        ],
        pengukuhan: [
          "Aktiviti stesen soalan graf gerakan linear dan penukaran graf s-t kepada v-t.",
          "Perbincangan kumpulan kes pelanggaran kenyal, tak kenyal dan letupan."
        ],
        pengayaan: [
          "Projek STEM Mini: Reka bentuk pelindung 'Egg Drop Challenge' berasaskan pengurangan daya impuls.",
          "Soalan KBAT gabungan graf halaju-masa dengan prinsip keabadian momentum."
        ]
      }
    },
    {
      id: "B3",
      code: "Bab 3",
      title: "Kegravitian",
      sps: [
        { code: "3.1.1", title: "Menerangkan Hukum Kegravitian Semesta Newton dan mengira daya graviti", isLab: false },
        { code: "3.1.4", title: "Menghubung kait daya memusat dengan gerakan planet dan satelit", isLab: true },
        { code: "3.2.1", title: "Menjelaskan Hukum Kepler I, II dan III dalam sistem suria", isLab: false },
        { code: "3.3.1", title: "Menerangkan satelit geopegun, bukan geopegun dan halaju lepas", isLab: false }
      ],
      descriptors: {
        1: "Menyatakan Hukum Kegravitian Semesta Newton dan Hukum Kepler.",
        2: "Menerangkan hubungan daya graviti dengan jisim dan jarak serta ciri satelit geopegun.",
        3: "Mengira daya graviti, daya memusat, laju linear satelit dan halaju lepas.",
        4: "Menganalisis perkaitan antara jejari orbit, tempoh orbit dan jenis kegunaan satelit.",
        5: "Menilai kepentingan satelit geopegun dan bukan geopegun serta kesan halaju lepas.",
        6: "Mencadangkan pelan pelancaran dan pemilihan orbit satelit untuk misi komunikasi/cuaca Malaysia."
      },
      interventions: {
        pemulihan: [
          "Latihan pengendalian kalkulator saintifik bagi kuasa sepuluh (notasi saintifik pemalar G = 6.67 x 10^-11).",
          "Simulasi PhET 'Gravity and Orbits' untuk melihat kesan jisim dan jarak terhadap orbit planet."
        ],
        pengukuhan: [
          "Jadual perbandingan berstruktur antara Satelit Geopegun vs Satelit Bukan Geopegun.",
          "Latih tubi berpandu penyelesaian masalah Hukum Kepler III (T^2 berkadar terus r^3)."
        ],
        pengayaan: [
          "Kajian kes satelit MEASAT & RazakSAT Malaysia beserta pengiraan laju orbit sebenar.",
          "Pembentangan infografik perbandingan halaju lepas planet-planet Sistem Suria."
        ]
      }
    },
    {
      id: "B4",
      code: "Bab 4",
      title: "Haba",
      sps: [
        { code: "4.1.1", title: "Menerangkan keseimbangan terma dan prinsip penentukuran termometer", isLab: true },
        { code: "4.2.2", title: "Menjalankan eksperimen menentukan muatan haba tentu air dan aluminium", isLab: true },
        { code: "4.3.2", title: "Menentukan haba pendam tentu pelakuran dan pengewapan serta menganalisis lengkung pemanasan", isLab: true },
        { code: "4.4.2", title: "Menjalankan eksperimen Hukum Boyle, Hukum Charles dan Hukum Gay-Lussac", isLab: true }
      ],
      descriptors: {
        1: "Menyatakan maksud keseimbangan terma, muatan haba tentu, haba pendam tentu dan hukum gas.",
        2: "Menerangkan fenomena bayu laut/darat, penyejukan dan kelakuan molekul gas berdasarkan teori kinetik.",
        3: "Mengira tenaga haba (Q = mcΔθ, Q = ml) serta menyelesaikan masalah asas Hukum Gas.",
        4: "Menganalisis lengkung pemanasan/penyejukan dan graf P-V, V-T, P-T daripada data amali.",
        5: "Menilai pemilihan bahan peralatan memasak, penebat haba dan sistem penyejukan enjin.",
        6: "Mereka bentuk model bekas termos/rumah cekap terma menggunakan prinsip pemindahan haba."
      },
      interventions: {
        pemulihan: [
          "Peta konsep pembezaan jelas antara Q = mcΔθ (suhu berubah) dan Q = ml (fasa berubah, suhu malar).",
          "Simulasi PhET 'Gas Properties' bagi memahami hubungan P, V dan T dalam skala Kelvin."
        ],
        pengukuhan: [
          "Latihan penukaran suhu Celsius kepada Kelvin sebelum mengaplikasikan Hukum Charles & Gay-Lussac.",
          "Analisis kesilapan lazim eksperimen muatan haba tentu (kehilangan haba ke persekitaran)."
        ],
        pengayaan: [
          "Projek STEM Mini: Reka bentuk pemanas solar ringkas atau penebat cawan ais.",
          "Soalan KBAT gabungan Q = mcΔθ dan Q = ml bagi pencampuran ais dengan air panas."
        ]
      }
    },
    {
      id: "B5",
      code: "Bab 5",
      title: "Gelombang",
      sps: [
        { code: "5.1.2", title: "Membandingkan gelombang melintang dan gelombang membujur serta mengira v = fλ", isLab: false },
        { code: "5.3.1", title: "Menghuraikan fenomena pantulan gelombang menggunakan tangki riak", isLab: true },
        { code: "5.4.1", title: "Menghuraikan pembiasan gelombang air antara kawasan dalam dan cetek", isLab: true },
        { code: "5.5.1", title: "Menghuraikan pembelauan gelombang dan faktor yang mempengaruhinya", isLab: true },
        { code: "5.6.1", title: "Menjalankan eksperimen interferens gelombang (dwicelah Young) dan mengira λ = ax/D", isLab: true }
      ],
      descriptors: {
        1: "Menyatakan jenis gelombang, amplitud, frekuensi, panjang gelombang dan spektrum elektromagnet.",
        2: "Menerangkan fenomena pantulan, pembiasan, pembelauan dan interferens gelombang.",
        3: "Melukis muka gelombang dan mengira laju gelombang (v = fλ) serta panjang gelombang (λ = ax/D).",
        4: "Menganalisis perubahan ciri gelombang semasa pembiasan (dalam ke cetek) dan corak interferens.",
        5: "Menilai aplikasi fenomena gelombang dalam reka bentuk pelabuhan, sonar dan komunikasi tanpa wayar.",
        6: "Mencadangkan penyelesaian kejuruteraan akustik/pesisir pantai menggunakan prinsip gelombang."
      },
      interventions: {
        pemulihan: [
          "Latihan melukis sinar dan muka gelombang menggunakan pembaris dan jangka sudut secara berpandu.",
          "Simulasi PhET 'Wave Interference' untuk melihat corak nod dan antinod secara interaktif."
        ],
        pengukuhan: [
          "Jadual perbandingan kesan pantulan, pembiasan dan pembelauan ke atas f, λ, v dan arah rambatan.",
          "Latih tubi mengenal pasti nilai a, x dan D dalam eksperimen interferens cahaya/bunyi."
        ],
        pengayaan: [
          "Kajian reka bentuk benteng pemecah ombak di pelabuhan berasaskan pembelauan dan pembiasan.",
          "Pembentangan aplikasi teknologi 5G dan perubatan dalam spektrum gelombang elektromagnet."
        ]
      }
    },
    {
      id: "B6",
      code: "Bab 6",
      title: "Cahaya dan Optik",
      sps: [
        { code: "6.1.3", title: "Menjalankan eksperimen Hukum Snell bagi menentukan indeks biasan blok kaca", isLab: true },
        { code: "6.2.1", title: "Menerangkan sudut genting dan pantulan dalam penuh (serta aplikasi gentian optik)", isLab: true },
        { code: "6.3.2", title: "Melukis gambar rajah sinar bagi menentukan ciri imej kanta cembung dan cekung", isLab: false },
        { code: "6.4.1", title: "Menjalankan eksperimen mengesahkan formula kanta nipis (1/f = 1/u + 1/v)", isLab: true },
        { code: "6.5.1", title: "Mewajarkan penggunaan kanta dalam mikroskop majmuk dan teleskop astronomi", isLab: false }
      ],
      descriptors: {
        1: "Menyatakan maksud pembiasan cahaya, indeks biasan, sudut genting dan panjang fokus.",
        2: "Menerangkan fenomena pantulan dalam penuh (logamaya/gentian optik) dan ciri imej kanta.",
        3: "Melukis gambar rajah sinar kanta dan mengira n = sin i / sin r serta 1/f = 1/u + 1/v.",
        4: "Menganalisis data eksperimen blok kaca dan hubung kait jarak objek dengan pembesaran imej.",
        5: "Menilai pemilihan kanta dan cermin dalam pembinaan alat optik seperti teleskop dan endoskop.",
        6: "Mereka bina model teleskop astronomi / periskop prisma ringkas dan membentang prestasinya."
      },
      interventions: {
        pemulihan: [
          "Latihan 3 sinar utama kanta cembung menggunakan templat kertas graf berpandu.",
          "Simulasi PhET 'Geometric Optics' dan 'Bending Light' untuk melihat sudut genting secara langsung."
        ],
        pengukuhan: [
          "Panduan konvensyen tanda (+ / -) untuk formula kanta nipis (imej nyata vs maya, kanta cekung vs cembung).",
          "Latih tubi membaca dan mengukur sudut tuju & sudut biasan dengan tepat menggunakan jangka sudut."
        ],
        pengayaan: [
          "Projek bina teleskop ringkas menggunakan dua kanta cembung dan kira kuasa pembesarannya.",
          "Analisis aplikasi gentian optik dalam telekomunikasi berkelajuan tinggi dan perubatan."
        ]
      }
    }
  ];

  // 68 orang murid Fizik Tingkatan 4 (34 murid 4 Sains 1 + 34 murid 4 Sains 2)
  const NAMES_4S1 = [
    "Aiman Hakim bin Roslan",
    "Aina Sofea binti Azman",
    "Amirah Husna binti Zulkifli",
    "Arif Danial bin Mohd Razak",
    "Chan Wei Ming",
    "Chong Mei Ling",
    "Damia Batrisyia binti Faizal",
    "Danial Haikal bin Shamsuddin",
    "Deepak a/l Subramaniam",
    "Farah Nabilah binti Kamarudin",
    "Hafizuddin bin Ismail",
    "Hannah binti Ahmad Fauzi",
    "Irfan Syahmi bin Norizan",
    "Kavitha a/p Ganesan",
    "Khairul Anuar bin Hassan",
    "Lee Jia Xuan",
    "Lim Zhi Hao",
    "Liyana Maisarah binti Razali",
    "Muhammad Adam bin Ridzuan",
    "Muhammad Danish bin Mohd Noor",
    "Muhammad Faris bin Hamzah",
    "Muhammad Harith bin Zainal",
    "Nadia Qistina binti Sulaiman",
    "Ng Xin Yi",
    "Nur Alia Natasha binti Mazlan",
    "Nur Athirah binti Yusof",
    "Nur Dania binti Mohd Shah",
    "Nurul Izzati binti Abdullah",
    "Praveen a/l Rajendran",
    "Puteri Balqis binti Saiful",
    "Siti Hajar binti Mohamad",
    "Syafiqah Iman binti Azhar",
    "Tan Jun Kai",
    "Wong Kar Yee"
  ];

  const NAMES_4S2 = [
    "Adam Mukhriz bin Jefri",
    "Aisyah Humaira binti Nasir",
    "Aliff Imran bin Mohd Zaid",
    "Anis Suraya binti Halim",
    "Bala Murugan a/l Krishnan",
    "Chew Kah Seng",
    "Dina Safiyyah binti Rahim",
    "Ezzat Firdaus bin Azizi",
    "Fatin Najwa binti Ramli",
    "Goh Pei Shan",
    "Haikal Iskandar bin Mokhtar",
    "Izzah Syahirah binti Othman",
    "Jeevitha a/p Selvam",
    "Kamarul Arifin bin Latiff",
    "Koh Zhen Yu",
    "Maisarah binti Zamri",
    "Muhammad Afiq bin Suhaimi",
    "Muhammad Akmal bin Mansor",
    "Muhammad Ammar bin Salleh",
    "Muhammad Hazim bin Johari",
    "Muhammad Luqman bin Fadzil",
    "Nabilah Huda binti Wahab",
    "Nur Ainul Mardhiah binti Aziz",
    "Nur Erina binti Shaharuddin",
    "Nur Hidayah binti Baharudin",
    "Nur Qaisara binti Kamal",
    "Nurul Syuhada binti Rashid",
    "Ong Shu Ting",
    "Ramesh a/l Murthy",
    "Siti Nurul Ain binti Yaakob",
    "Syahirah binti Mat Noor",
    "Teoh Zi Xuan",
    "Umar Farooq bin Hashim",
    "Yap Min Hui"
  ];

  function createStudents() {
    const list = [];
    NAMES_4S1.forEach((name, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      list.push({
        id: `4S1-${num}`,
        name,
        kelas: "4 Sains 1",
        icMock: `1004${num}-10-${5000 + idx * 7}`
      });
    });
    NAMES_4S2.forEach((name, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      list.push({
        id: `4S2-${num}`,
        name,
        kelas: "4 Sains 2",
        icMock: `1008${num}-10-${6000 + idx * 9}`
      });
    });
    return list;
  }

  // Penjana rawak deterministik supaya data demo konsisten dan realistik setiap kali dimuat
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function createDemoRecords(students) {
    const rand = seededRandom(202604);
    const records = [];
    let recCounter = 1;

    // Profil kecenderungan pencapaian murid untuk simulasi taburan realistik sekolah harian
    // ~14% murid berisiko (TP1-TP2), ~56% sederhana (TP3-TP4), ~30% cemerlang (TP5-TP6)
    const studentProfile = {};
    students.forEach((st, i) => {
      const r = rand();
      let base = 4;
      if (r < 0.04) base = 1;
      else if (r < 0.16) base = 2;
      else if (r < 0.44) base = 3;
      else if (r < 0.72) base = 4;
      else if (r < 0.90) base = 5;
      else base = 6;
      studentProfile[st.id] = base;
    });

    // Penilaian sampel lengkap merentasi kesemua 6 Bab Fizik Tingkatan 4 (KSSM)
    // melibatkan kesemua 5 instrumen: Latihan, Ujian, Pemerhatian, Aktiviti Amali & Hasil Kerja Murid
    const sampleGraphSvg =
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
          <rect width="320" height="180" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
          <text x="160" y="20" text-anchor="middle" font-family="Arial" font-size="11" font-weight="bold" fill="#0f2547">Eviden Graf Amali: T² lawan l (Bandul Ringkas)</text>
          <line x1="45" y1="148" x2="290" y2="148" stroke="#334155" stroke-width="2"/>
          <line x1="45" y1="148" x2="45" y2="34" stroke="#334155" stroke-width="2"/>
          <line x1="45" y1="148" x2="275" y2="42" stroke="#1d4ed8" stroke-width="2.5"/>
          <circle cx="90" cy="126" r="4" fill="#dc2626"/>
          <circle cx="138" cy="105" r="4" fill="#dc2626"/>
          <circle cx="185" cy="83" r="4" fill="#dc2626"/>
          <circle cx="232" cy="61" r="4" fill="#dc2626"/>
          <circle cx="268" cy="46" r="4" fill="#dc2626"/>
          <text x="170" y="168" text-anchor="middle" font-family="Arial" font-size="10" fill="#475569">Panjang Bandul, l (cm)</text>
          <text x="16" y="95" text-anchor="middle" font-family="Arial" font-size="10" fill="#475569" transform="rotate(-90 16 95)">T² (s²)</text>
        </svg>`
      );

    const assessmentPlan = [
      { chapterId: "B1", spCode: "1.1.1", method: "Latihan", date: "2026-02-18", note: "Latihan pengelasan kuantiti asas, terbitan, skalar & vektor." },
      { chapterId: "B1", spCode: "1.2.3", method: "Aktiviti Amali", date: "2026-03-04", note: "Eksperimen Bandul Ringkas — kemahiran mengukur tempoh ayunan & plot graf T² lawan l.", withPhotoSample: true },
      { chapterId: "B2", spCode: "2.1.2", method: "Aktiviti Amali", date: "2026-03-25", note: "Eksperimen troli & jangka masa detik di Makmal Fizik 1." },
      { chapterId: "B2", spCode: "2.2.1", method: "Ujian", date: "2026-04-08", note: "Ujian topikal pentafsiran graf sesaran-masa dan halaju-masa." },
      { chapterId: "B2", spCode: "2.6.1", method: "Pemerhatian", date: "2026-04-15", note: "Pemerhatian perbincangan kumpulan penyelesaian masalah F = ma." },
      { chapterId: "B3", spCode: "3.1.1", method: "Latihan", date: "2026-05-06", note: "Latihan pengiraan daya graviti dan notasi saintifik." },
      { chapterId: "B3", spCode: "3.3.1", method: "Hasil Kerja Murid", date: "2026-05-14", note: "Poster perbandingan satelit geopegun & bukan geopegun (MEASAT)." },
      { chapterId: "B4", spCode: "4.2.2", method: "Aktiviti Amali", date: "2026-06-10", note: "Amali menentukan muatan haba tentu blok aluminium." },
      { chapterId: "B4", spCode: "4.4.2", method: "Ujian", date: "2026-06-24", note: "Ujian kefahaman Hukum Gas dan lengkung pemanasan." },
      { chapterId: "B5", spCode: "5.3.1", method: "Pemerhatian", date: "2026-07-15", note: "Pemerhatian amali tangki riak bagi pantulan & pembiasan gelombang air." },
      { chapterId: "B5", spCode: "5.6.1", method: "Aktiviti Amali", date: "2026-07-29", note: "Eksperimen interferens gelombang dan pengiraan λ = ax/D." },
      { chapterId: "B6", spCode: "6.1.3", method: "Aktiviti Amali", date: "2026-08-19", note: "Eksperimen Hukum Snell menentukan indeks biasan blok kaca." },
      { chapterId: "B6", spCode: "6.3.2", method: "Hasil Kerja Murid", date: "2026-09-02", note: "Folio gambar rajah sinar kanta cembung, cekung & aplikasi teleskop." }
    ];

    assessmentPlan.forEach((plan) => {
      students.forEach((st, sIdx) => {
        // Simulasikan beberapa murid tidak hadir amali tertentu (~4%) supaya amaran awal kelihatan realistik
        if (plan.method === "Aktiviti Amali" && rand() < 0.04) {
          return;
        }
        let base = studentProfile[st.id];
        // Bab 2 (Graf Gerakan), Bab 4 (Haba) & Bab 5 (Interferens) lazimnya lebih mencabar
        let difficultyShift = 0;
        if (plan.spCode === "2.2.1" || plan.spCode === "4.4.2" || plan.spCode === "5.6.1") {
          difficultyShift = rand() < 0.35 ? -1 : 0;
        }
        // Simulasikan peningkatan beransur pada akhir tahun bagi sesetengah murid selepas intervensi
        let growthShift = 0;
        if ((plan.chapterId === "B5" || plan.chapterId === "B6") && rand() < 0.25) {
          growthShift = 1;
        }
        const jitterRoll = rand();
        let jitter = 0;
        if (jitterRoll < 0.16) jitter = -1;
        else if (jitterRoll > 0.82) jitter = 1;

        let tp = Math.max(1, Math.min(6, base + difficultyShift + growthShift + jitter));
        records.push({
          id: `REC-${String(recCounter++).padStart(4, "0")}`,
          studentId: st.id,
          chapterId: plan.chapterId,
          spCode: plan.spCode,
          method: plan.method,
          tp: tp,
          date: plan.date,
          note: plan.note,
          photoData: plan.withPhotoSample && sIdx < 6 ? sampleGraphSvg : ""
        });
      });
    });

    return records;
  }

  function createDemoInterventions(students, records) {
    // Cari murid TP1-TP2, TP3-TP4 dan TP5-TP6 merentasi kedua-dua kelas 4 Sains 1 & 4 Sains 2
    const lowList = [];
    const midList = [];
    const highList = [];
    const seenLow = new Set();

    records.forEach((r) => {
      if (r.tp <= 2 && !seenLow.has(r.studentId)) {
        seenLow.add(r.studentId);
        const st = students.find((s) => s.id === r.studentId);
        if (st) lowList.push({ student: st, record: r });
      }
    });

    students.forEach((st) => {
      if (seenLow.has(st.id)) return;
      const stRecs = records.filter((r) => r.studentId === st.id);
      if (stRecs.length === 0) return;
      const avg = stRecs.reduce((a, b) => a + b.tp, 0) / stRecs.length;
      if (avg >= 4.7) highList.push(st);
      else if (avg >= 3.0) midList.push(st);
    });

    const sample = [];
    const addInt = (idx, st, chapterId, category, strategy, date, status, outcomeNote) => {
      if (!st) return;
      sample.push({
        id: `INT-${String(idx).padStart(3, "0")}`,
        studentId: st.id,
        chapterId,
        category,
        strategy,
        date,
        status,
        outcomeNote
      });
    };

    if (lowList[0]) addInt(1, lowList[0].student, "B2", "Pemulihan", "Bengkel mini membaca pita detik dan membezakan kecerunan graf s-t vs v-t menggunakan warna.", "2026-04-18", "Selesai", "Murid berjaya meningkatkan penguasaan daripada TP2 kepada TP3 dalam latihan susulan.");
    if (lowList[1]) addInt(2, lowList[1].student, "B4", "Pemulihan", "Peta konsep pembezaan jelas antara Q = mcΔθ dan Q = ml serta bimbingan rakan sebaya.", "2026-06-28", "Selesai", "Murid memahami penggunaan unit Kelvin dan fasa perubahan haba pendam.");
    if (lowList[2]) addInt(3, lowList[2].student, "B5", "Pemulihan", "Simulasi PhET 'Wave Interference' untuk melihat corak nod dan antinod secara interaktif.", "2026-08-03", "Sedang Dijalankan", "Latihan susulan pengiraan λ = ax/D dijadualkan minggu hadapan.");
    if (lowList[3]) addInt(4, lowList[3].student, "B6", "Pemulihan", "Latihan 3 sinar utama kanta cembung menggunakan templat kertas graf berpandu.", "2026-09-05", "Dirancang", "Akan dilaksanakan semasa sesi kelas tambahan petang.");
    if (lowList[4]) addInt(5, lowList[4].student, "B3", "Pemulihan", "Latihan pengendalian kalkulator saintifik bagi kuasa sepuluh (pemalar G = 6.67 x 10^-11).", "2026-05-11", "Selesai", "Ralat menaip notasi saintifik pada kalkulator berjaya diatasi.");
    if (midList[0]) addInt(6, midList[0], "B2", "Pengukuhan", "Aktiviti stesen soalan graf gerakan linear dan penukaran graf s-t kepada v-t.", "2026-04-22", "Selesai", "Penguasaan meningkat daripada TP3 ke TP4 dalam ujian pengukuhan.");
    if (midList[1]) addInt(7, midList[1], "B4", "Pengukuhan", "Analisis kesilapan lazim eksperimen muatan haba tentu (kehilangan haba ke persekitaran).", "2026-06-18", "Sedang Dijalankan", "Murid sedang melengkapkan laporan penambahbaikan amali.");
    if (highList[0]) addInt(8, highList[0], "B2", "Pengayaan", "Projek STEM Mini: Reka bentuk pelindung 'Egg Drop Challenge' berasaskan pengurangan daya impuls.", "2026-05-02", "Selesai", "Murid mencapai TP6 dan membentangkan prototaip dengan cemerlang.");
    if (highList[1]) addInt(9, highList[1], "B6", "Pengayaan", "Projek bina teleskop ringkas menggunakan dua kanta cembung dan kira kuasa pembesarannya.", "2026-09-08", "Sedang Dijalankan", "Prototaip teleskop berjaya memfokus imej jauh dengan jelas.");
    if (highList[2]) addInt(10, highList[2], "B3", "Pengayaan", "Kajian kes satelit MEASAT & RazakSAT Malaysia beserta pengiraan laju orbit sebenar.", "2026-05-20", "Selesai", "Dijadikan pembentangan rujukan kepada rakan kelas 4 Sains 1 & 4 Sains 2.");

    return sample;
  }

  function createDemoFinalReports(students, records) {
    // Sahkan 52 daripada 68 murid (26 setiap kelas) supaya paparan Pelaporan terus hidup,
    // manakala 16 murid lagi dibiarkan "Belum Disahkan" untuk demo pengesahan langsung di depan pensyarah!
    const reports = {};
    students.forEach((st, idx) => {
      const posInClass = idx % 34;
      if (posInClass >= 26) return; // 8 murid terakhir setiap kelas (16 orang) belum disahkan untuk demo

      const stRecs = records.filter((r) => r.studentId === st.id);
      if (stRecs.length === 0) return;
      const latestTp = stRecs[stRecs.length - 1].tp;
      const firstName = st.name.split(" ")[0];
      let comment = "";
      if (latestTp <= 2) {
        comment = `${firstName} masih memerlukan bimbingan berfokus dalam konsep asas dan kemahiran analisis Fizik. Intervensi pemulihan sedang giat dijalankan.`;
      } else if (latestTp === 3) {
        comment = `${firstName} dapat mengaplikasikan konsep asas Fizik dalam tugasan mudah dan amali berpandu. Disarankan memperbanyak latihan analisis graf.`;
      } else if (latestTp === 4) {
        comment = `${firstName} menunjukkan keupayaan menganalisis konsep Fizik dan menjalankan aktiviti amali makmal dengan baik serta konsisten.`;
      } else if (latestTp === 5) {
        comment = `${firstName} berkeupayaan menilai dan menyelesaikan masalah Fizik secara sistematik serta cekap dalam kemahiran manipulatif makmal.`;
      } else {
        comment = `${firstName} mencapai tahap penguasaan cemerlang (TP6), berdaya cipta dan mampu mengaplikasikan prinsip Fizik secara kreatif dalam situasi baharu.`;
      }
      reports[st.id] = {
        tp: latestTp,
        comment,
        verified: true
      };
    });
    return reports;
  }

  return {
    METHODS,
    TP_GENERAL,
    CHAPTERS,
    createStudents,
    createDemoRecords,
    createDemoInterventions,
    createDemoFinalReports
  };
})();
