// =============================================================================
// FizikTrack PBD — Enjin Logik Utama (Hybrid Cloudflare D1 Auto-Sync + Offline-First)
// =============================================================================

(function () {
  "use strict";

  const STORAGE_PREFIX = "fiziktrack_pbd_state_v2_";
  const QUEUE_PREFIX = "fiziktrack_pbd_queue_v2_";
  const { METHODS, TP_GENERAL, CHAPTERS, createStudents, createDemoRecords, createDemoInterventions, createDemoFinalReports } = window.FIZIK_DATA;

  // Status Cloud Sync (Cloudflare Workers + D1 Multi-User)
  const cloud = {
    detected: false,       // True jika berjalan di Cloudflare Worker (/api/auth/me wujud)
    dbBound: false,
    pinConfigured: false,
    authenticated: false,
    localOverride: false,  // Pengguna memilih mod pratonton tempatan
    user: null,            // { id, username, displayName }
    teacherName: "Guru Fizik",
    totalUsers: 0,
    version: null,
    lastSyncedAt: null,
    syncing: false,
    pollTimer: null
  };

  // Inisialisasi awal tanpa Temporal Dead Zone (TDZ)
  let state = { version: "empty", students: [], records: [], interventions: [], finalReports: {} };
  let offlineQueue = [];
  let selectedQuickMethod = METHODS[3].id; // Aktiviti Amali
  let selectedQuickTP = 4;
  let batchSelections = {}; // { studentId: tpNumber }

  const METHOD_SVG = {
    "Latihan": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    "Ujian": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    "Pemerhatian": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    "Aktiviti Amali": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 18a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M8 15h8"/></svg>',
    "Hasil Kerja Murid": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/></svg>'
  };

  const PAGE_META = {
    dashboard: {
      title: "Papan Pemuka",
      subtitle: "Pantau perkembangan penguasaan murid Fizik Tingkatan 4"
    },
    record: {
      title: "Perekodan Pantas",
      subtitle: "Input tunggal — sekali rekod untuk Transit, Analisis & Pelaporan"
    },
    transit: {
      title: "Rekod Transit PBD",
      subtitle: "Matriks penguasaan murid mengikut Bab & Standard Pembelajaran"
    },
    intervention: {
      title: "Tindakan Susulan",
      subtitle: "Strategi pemulihan, pengukuhan & pengayaan khusus Fizik T4"
    },
    report: {
      title: "Pelaporan & Eksport",
      subtitle: "Pertimbangan profesional guru & eksport selari SPPB/IDME"
    },
    students: {
      title: "Urus Murid",
      subtitle: "Tambah, import pukal dari Excel, atau kemas kini senarai murid"
    },
    menu: {
      title: "Menu Pengurusan",
      subtitle: "Akses pengurusan murid, pelaporan, sandaran & akaun guru"
    }
  };

  // ---------------------------------------------------------------------------
  // Pengurusan Storan Tempatan & Baris Gilir Luar Talian (Offline Queue)
  // ---------------------------------------------------------------------------
  function buildFreshDemoState() {
    const students = createStudents();
    const records = createDemoRecords(students);
    const interventions = createDemoInterventions(students, records);
    const finalReports = createDemoFinalReports ? createDemoFinalReports(students, records) : {};
    return {
      version: "demo-local",
      students,
      records,
      interventions,
      finalReports
    };
  }

  function getStorageKey() {
    const scope = cloud.user && cloud.user.id ? cloud.user.id : "local";
    return `${STORAGE_PREFIX}${scope}`;
  }

  function getQueueKey() {
    const scope = cloud.user && cloud.user.id ? cloud.user.id : "local";
    return `${QUEUE_PREFIX}${scope}`;
  }

  function loadLocalState(fallbackToDemo = true) {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.records)) {
          parsed.interventions = Array.isArray(parsed.interventions) ? parsed.interventions : [];
          parsed.finalReports = parsed.finalReports || {};
          return parsed;
        }
      }
    } catch (err) {
      console.warn("Gagal membaca storan tempatan:", err);
    }
    if (!fallbackToDemo) {
      return { version: "empty", students: [], records: [], interventions: [], finalReports: {} };
    }
    const demo = buildFreshDemoState();
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(demo));
    } catch {
      // abaikan
    }
    return demo;
  }

  function saveLocalState(nextState) {
    if (nextState) state = nextState;
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(state));
    } catch {
      showToast("Amaran: Ruang storan pelayar penuh. Cuba elakkan foto terlalu besar.");
    }
  }

  function loadOfflineQueue() {
    try {
      const raw = localStorage.getItem(getQueueKey());
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveOfflineQueue() {
    try {
      localStorage.setItem(getQueueKey(), JSON.stringify(offlineQueue));
    } catch {
      // abaikan jika kuota penuh
    }
  }

  // ---------------------------------------------------------------------------
  // Enjin Cloud Sync (Cloudflare Workers + D1)
  // ---------------------------------------------------------------------------
  function isCloudActive() {
    return cloud.detected && cloud.dbBound && cloud.authenticated && !cloud.localOverride;
  }

  function formatTimeShort(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" });
  }

  function updateSyncIndicators() {
    const sidePill = document.getElementById("sidebar-sync-pill");
    const sideText = document.getElementById("sidebar-sync-text");
    const topBtn = document.getElementById("btn-sync-now");
    const topLabel = document.getElementById("topbar-sync-label");
    const logoutBtn = document.getElementById("btn-logout");
    const topLogoutBtn = document.getElementById("btn-topbar-logout");
    const menuLogoutBtn = document.getElementById("menu-btn-logout");
    const menuStatusTitle = document.getElementById("menu-status-title");
    const menuStatusDesc = document.getElementById("menu-status-desc");
    const emptyBanner = document.getElementById("cloud-empty-banner");

    sidePill.classList.remove("sync-warn", "sync-offline");
    topBtn.classList.remove("pending", "offline");

    // Kemas kini maklumat guru
    const teacherName = cloud.teacherName || "Guru Fizik";
    const initials = teacherName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
    document.getElementById("teacher-avatar").textContent = initials || "GF";
    document.getElementById("teacher-name-label").textContent = `${teacherName} (Fizik T4)`;
    document.getElementById("sidebar-meta-text").textContent = `KSSM Fizik Tingkatan 4 • ${state.students.length} Murid`;

    const isPhone = window.innerWidth <= 767;
    if (isCloudActive()) {
      logoutBtn.style.display = "inline-block";
      topLogoutBtn.style.display = "inline-flex";
      if (menuLogoutBtn) menuLogoutBtn.style.display = "flex";
      emptyBanner.classList.toggle("show", state.students.length === 0);

      if (cloud.syncing) {
        sidePill.classList.add("sync-warn");
        sideText.textContent = "Menyegerak ke Cloud D1...";
        topBtn.classList.add("pending");
        topLabel.textContent = isPhone ? "Sync..." : "Menyegerak...";
        if (menuStatusTitle) menuStatusTitle.textContent = "Menyegerak dengan Cloud D1...";
      } else if (!navigator.onLine || offlineQueue.length > 0) {
        sidePill.classList.add("sync-offline");
        const qTxt = offlineQueue.length > 0 ? ` (${offlineQueue.length} menunggu)` : "";
        sideText.textContent = `Offline${qTxt} — Auto-Sync sedia`;
        topBtn.classList.add("offline");
        topLabel.textContent = isPhone ? `Offline${offlineQueue.length ? " (" + offlineQueue.length + ")" : ""}` : `Offline${qTxt}`;
        if (menuStatusTitle) menuStatusTitle.textContent = `Mod Luar Talian${qTxt}`;
        if (menuStatusDesc) menuStatusDesc.textContent = `Akaun: ${teacherName}. Perubahan akan disegerak automatik apabila internet pulih.`;
      } else {
        const jam = formatTimeShort(cloud.lastSyncedAt);
        sideText.textContent = `Cloud D1 Aktif${jam ? " • " + jam : ""}`;
        topLabel.textContent = isPhone ? "D1 Aktif" : `Cloud D1 Aktif${jam ? " (" + jam + ")" : ""}`;
        if (menuStatusTitle) menuStatusTitle.textContent = `Cloud D1 Aktif${jam ? " • " + jam : ""}`;
        if (menuStatusDesc) menuStatusDesc.textContent = `Log masuk sebagai ${teacherName}${cloud.user && cloud.user.username ? " (@" + cloud.user.username + ")" : ""} • ${state.students.length} murid berdaftar.`;
      }
    } else {
      logoutBtn.style.display = "none";
      topLogoutBtn.style.display = "none";
      if (menuLogoutBtn) menuLogoutBtn.style.display = "none";
      emptyBanner.classList.remove("show");
      sideText.textContent = "Storan Tempatan";
      topLabel.textContent = isPhone ? "Lokal" : "Mod Tempatan";
      if (menuStatusTitle) menuStatusTitle.textContent = "Mod Demo Tempatan";
      if (menuStatusDesc) menuStatusDesc.textContent = "Data disimpan pada pelayar peranti ini sahaja.";
    }
  }

  async function apiFetch(path, options = {}) {
    const res = await fetch(path, {
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Ralat HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function pushMutation(path, method, payload) {
    if (!isCloudActive()) return;

    const op = { id: `OP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, path, method, payload };
    offlineQueue.push(op);
    saveOfflineQueue();
    updateSyncIndicators();
    await flushOfflineQueue();
  }

  async function flushOfflineQueue() {
    if (!isCloudActive() || offlineQueue.length === 0 || !navigator.onLine) {
      updateSyncIndicators();
      return;
    }

    cloud.syncing = true;
    updateSyncIndicators();

    try {
      while (offlineQueue.length > 0) {
        const op = offlineQueue[0];
        const res = await apiFetch(op.path, {
          method: op.method,
          body: op.payload !== undefined ? JSON.stringify(op.payload) : undefined
        });
        if (res.version) cloud.version = res.version;
        cloud.lastSyncedAt = res.updatedAt || new Date().toISOString();
        offlineQueue.shift();
        saveOfflineQueue();
      }
    } catch (err) {
      if (err.status === 401) {
        cloud.authenticated = false;
        showAuthOverlay("Sesi log masuk anda telah tamat. Sila log masuk semula.");
      } else {
        console.warn("Sinkronisasi tertunda (akan cuba semula):", err.message);
      }
    } finally {
      cloud.syncing = false;
      updateSyncIndicators();
    }
  }

  async function pullCloudState(silent = false) {
    if (!isCloudActive() || !navigator.onLine) return;
    if (offlineQueue.length > 0) {
      await flushOfflineQueue();
    }
    cloud.syncing = true;
    updateSyncIndicators();
    try {
      const remote = await apiFetch("/api/data/state", { method: "GET" });
      state = {
        version: remote.version,
        students: Array.isArray(remote.students) ? remote.students : [],
        records: Array.isArray(remote.records) ? remote.records : [],
        interventions: Array.isArray(remote.interventions) ? remote.interventions : [],
        finalReports: remote.finalReports || {}
      };
      cloud.version = remote.version;
      cloud.lastSyncedAt = remote.updatedAt || new Date().toISOString();
      saveLocalState(state);
      refreshDynamicSelectors();
      renderAll();
      if (!silent) {
        showToast("Data terkini daripada Cloud D1 telah dimuatkan!");
      }
    } catch (err) {
      if (err.status === 401) {
        cloud.authenticated = false;
        showAuthOverlay("Sesi log masuk tamat. Sila masukkan PIN guru semula.");
      } else if (!silent) {
        showToast(`Gagal menarik data Cloud: ${err.message}`);
      }
    } finally {
      cloud.syncing = false;
      updateSyncIndicators();
    }
  }

  async function checkRemoteVersionAndSync() {
    if (!isCloudActive() || !navigator.onLine || cloud.syncing) return;
    if (offlineQueue.length > 0) {
      await flushOfflineQueue();
      return;
    }
    try {
      const meta = await apiFetch("/api/data/version", { method: "GET" });
      if (meta.version && cloud.version && meta.version !== cloud.version) {
        await pullCloudState(true);
        showToast("☁️ Data baharu daripada peranti lain telah dikemas kini secara automatik!");
      }
    } catch {
      // Abaikan ralat rangkaian senyap semasa semakan latar belakang
    }
  }

  function startCloudPolling() {
    if (cloud.pollTimer) clearInterval(cloud.pollTimer);
    cloud.pollTimer = setInterval(checkRemoteVersionAndSync, 25000);
  }

  function setAuthTab(tabName) {
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.authTab === tabName);
    });
    document.getElementById("form-login").style.display = tabName === "login" ? "flex" : "none";
    document.getElementById("form-register").style.display = tabName === "register" ? "flex" : "none";
    document.getElementById("form-recover-wrap").style.display = tabName === "recover" ? "flex" : "none";
    document.getElementById("auth-error").style.display = "none";
    document.getElementById("auth-success").style.display = "none";
  }

  function showAuthOverlay(errorMessage, preferredTab) {
    const overlay = document.getElementById("auth-overlay");
    const setupAlert = document.getElementById("auth-setup-alert");
    const errEl = document.getElementById("auth-error");
    const loginBtn = document.getElementById("btn-login-submit");
    const regBtn = document.getElementById("btn-register-submit");

    const notes = [];
    if (!cloud.dbBound) {
      notes.push("• Pangkalan data <strong>Cloudflare D1 (binding DB)</strong> belum disambungkan dalam <code>wrangler.jsonc</code>.");
    }
    if (!cloud.pinConfigured) {
      notes.push("• Secret <strong>TEACHER_PIN</strong> belum ditetapkan di <em>Cloudflare Dashboard → Settings → Runtime variables and secrets</em>.");
    }

    if (notes.length > 0) {
      setupAlert.style.display = "block";
      setupAlert.innerHTML = `<strong>Persediaan Cloud Belum Lengkap:</strong><br>${notes.join("<br>")}<br><span style="font-size:11.5px;">Rujuk fail <code>PANDUAN-DEPLOY-CLOUDFLARE.md</code> atau cuba Mod Demo Tempatan buat sementara waktu.</span>`;
      loginBtn.disabled = !cloud.pinConfigured || !cloud.dbBound;
      regBtn.disabled = !cloud.pinConfigured || !cloud.dbBound;
    } else {
      setupAlert.style.display = "none";
      loginBtn.disabled = false;
      regBtn.disabled = false;
    }

    if (preferredTab) {
      setAuthTab(preferredTab);
    } else if (cloud.totalUsers === 0) {
      setAuthTab("register");
    } else {
      setAuthTab("login");
    }

    if (errorMessage) {
      errEl.style.display = "block";
      errEl.textContent = errorMessage;
    } else {
      errEl.style.display = "none";
    }

    overlay.classList.add("open");
  }

  function hideAuthOverlay() {
    document.getElementById("auth-overlay").classList.remove("open");
  }

  async function initCloudConnection() {
    if (window.location.protocol === "file:") {
      cloud.detected = false;
      updateSyncIndicators();
      return;
    }

    try {
      const info = await apiFetch("/api/auth/me", { method: "GET" });
      cloud.detected = true;
      cloud.dbBound = Boolean(info.dbBound);
      cloud.pinConfigured = Boolean(info.pinConfigured);
      cloud.authenticated = Boolean(info.authenticated);
      cloud.totalUsers = Number(info.totalUsers || 0);
      cloud.user = info.user || null;
      cloud.teacherName = info.user ? info.user.displayName : (info.teacherName || "Guru Fizik");

      if (cloud.authenticated && cloud.dbBound && cloud.user) {
        offlineQueue = loadOfflineQueue();
        hideAuthOverlay();
        await pullCloudState(true);
        startCloudPolling();
      } else {
        showAuthOverlay(null, cloud.totalUsers === 0 ? "register" : "login");
      }
    } catch {
      cloud.detected = false;
    }
    updateSyncIndicators();
  }

  // ---------------------------------------------------------------------------
  // Utiliti Pembantu
  // ---------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function todayIso() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function tpClass(tp) {
    if (!tp) return "tp-none";
    if (tp <= 2) return "tp-low";
    if (tp <= 4) return "tp-mid";
    return "tp-high";
  }

  function tpColorHex(tp) {
    if (tp <= 2) return "#dc2626";
    if (tp <= 4) return "#d97706";
    return "#16a34a";
  }

  function getChapter(chapterId) {
    return CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
  }

  function getStudent(studentId) {
    return state.students.find((s) => s.id === studentId);
  }

  function getUniqueClasses() {
    const set = new Set(state.students.map((s) => s.kelas).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 3500);
  }

  function getStudentRecords(studentId, chapterFilter) {
    return state.records
      .filter((r) => r.studentId === studentId && (!chapterFilter || chapterFilter === "ALL" || r.chapterId === chapterFilter))
      .sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : a.id.localeCompare(b.id)));
  }

  function computeStudentSummary(studentId) {
    const recs = getStudentRecords(studentId, "ALL");
    if (recs.length === 0) {
      return {
        count: 0,
        methodsCount: 0,
        hasLab: false,
        latestTp: null,
        modeTp: null,
        avgTp: 0,
        trend: "Tiada data",
        weakestChapter: null,
        strongestChapter: null
      };
    }

    const methodsSet = new Set(recs.map((r) => r.method));
    const hasLab = recs.some((r) => r.method === "Aktiviti Amali");
    const latestTp = recs[recs.length - 1].tp;

    const freq = {};
    let sum = 0;
    recs.forEach((r) => {
      freq[r.tp] = (freq[r.tp] || 0) + 1;
      sum += r.tp;
    });
    let modeTp = latestTp;
    let bestFreq = 0;
    Object.keys(freq).forEach((k) => {
      const tpNum = Number(k);
      if (freq[k] > bestFreq || (freq[k] === bestFreq && tpNum > modeTp)) {
        bestFreq = freq[k];
        modeTp = tpNum;
      }
    });

    let trend = "→ Stabil";
    if (recs.length >= 3) {
      const earlyAvg = (recs[0].tp + recs[1].tp) / 2;
      const lateAvg = (recs[recs.length - 1].tp + recs[recs.length - 2].tp) / 2;
      if (lateAvg - earlyAvg >= 0.45) trend = "↑ Meningkat";
      else if (earlyAvg - lateAvg >= 0.45) trend = "↓ Menurun";
    }

    const byChap = {};
    recs.forEach((r) => {
      if (!byChap[r.chapterId]) byChap[r.chapterId] = [];
      byChap[r.chapterId].push(r.tp);
    });
    let weakestChapter = null;
    let strongestChapter = null;
    let minAvg = 99;
    let maxAvg = -1;
    Object.keys(byChap).forEach((cid) => {
      const arr = byChap[cid];
      const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      if (avg < minAvg) {
        minAvg = avg;
        weakestChapter = cid;
      }
      if (avg > maxAvg) {
        maxAvg = avg;
        strongestChapter = cid;
      }
    });

    return {
      count: recs.length,
      methodsCount: methodsSet.size,
      hasLab,
      latestTp,
      modeTp,
      avgTp: sum / recs.length,
      trend,
      weakestChapter,
      strongestChapter
    };
  }

  function generateDescriptiveComment(student, tp, summary) {
    const strongCh = summary.strongestChapter ? getChapter(summary.strongestChapter) : null;
    const weakCh = summary.weakestChapter ? getChapter(summary.weakestChapter) : null;
    const firstName = student.name.split(" ")[0];

    if (tp <= 2) {
      const topicTxt = weakCh ? ` khususnya dalam ${weakCh.code} (${weakCh.title})` : "";
      return `${firstName} masih memerlukan bimbingan berfokus untuk menguasai konsep asas dan kemahiran penyelesaian masalah Fizik${topicTxt}. Tindakan susulan pemulihan sedang dirancang.`;
    }
    if (tp === 3) {
      const topicTxt = weakCh ? ` serta memperkukuh analisis dalam ${weakCh.code} (${weakCh.title})` : "";
      return `${firstName} dapat mengaplikasikan konsep asas Fizik dalam tugasan mudah. Disarankan memperbanyak latihan berstruktur${topicTxt} bagi mencapai tahap lebih tinggi.`;
    }
    if (tp === 4) {
      const strongTxt = strongCh ? ` terutamanya dalam ${strongCh.code} (${strongCh.title})` : "";
      return `${firstName} menunjukkan keupayaan menganalisis konsep Fizik dan menjalankan aktiviti amali dengan baik${strongTxt}. Berpotensi mencapai tahap cemerlang dengan latihan KBAT.`;
    }
    if (tp === 5) {
      const strongTxt = strongCh ? ` termasuk penguasaan mantap dalam ${strongCh.code} (${strongCh.title})` : "";
      return `${firstName} berkeupayaan menilai dan menyelesaikan masalah Fizik secara sistematik serta cekap dalam kemahiran manipulatif makmal${strongTxt}.`;
    }
    return `${firstName} mencapai tahap penguasaan cemerlang (TP6), berdaya cipta dan mampu mengaplikasikan prinsip Fizik secara kreatif dalam situasi baharu serta menjadi rujukan rakan sebaya.`;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function csvEscape(val) {
    const s = String(val == null ? "" : val);
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  // ---------------------------------------------------------------------------
  // Inisialisasi Pilihan Dropdown Statik & Dinamik
  // ---------------------------------------------------------------------------
  function initControls() {
    const chapDropdowns = ["dash-chapter", "ql-chapter", "bt-chapter", "int-chapter-guide", "int-chapter"];
    chapDropdowns.forEach((id) => {
      const sel = document.getElementById(id);
      CHAPTERS.forEach((ch) => {
        const opt = document.createElement("option");
        opt.value = ch.id;
        opt.textContent = `${ch.code}: ${ch.title}`;
        sel.appendChild(opt);
      });
    });

    const trScope = document.getElementById("tr-scope");
    CHAPTERS.forEach((ch) => {
      const opt = document.createElement("option");
      opt.value = ch.id;
      opt.textContent = `Perincian SP — ${ch.code}: ${ch.title}`;
      trScope.appendChild(opt);
    });

    const btMethod = document.getElementById("bt-method");
    METHODS.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      btMethod.appendChild(opt);
    });

    const qlMethods = document.getElementById("ql-methods");
    METHODS.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `method-pill${m.id === selectedQuickMethod ? " selected" : ""}`;
      btn.dataset.method = m.id;
      btn.innerHTML = `${METHOD_SVG[m.id] || ""}<span>${escapeHtml(m.label)}</span>`;
      btn.addEventListener("click", () => {
        selectedQuickMethod = m.id;
        qlMethods.querySelectorAll(".method-pill").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
      qlMethods.appendChild(btn);
    });

    const qlTpWrap = document.getElementById("ql-tp-selector");
    const tpShort = ["", "Tahu", "Faham", "Aplikasi", "Analisis", "Nilai", "Cipta"];
    for (let tp = 1; tp <= 6; tp++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tp-choice ${tpClass(tp)}${tp === selectedQuickTP ? " selected" : ""}`;
      btn.dataset.tp = tp;
      btn.innerHTML = `TP${tp}<span>${tpShort[tp]}</span>`;
      btn.addEventListener("click", () => {
        selectedQuickTP = tp;
        qlTpWrap.querySelectorAll(".tp-choice").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        updateDescriptorBox();
      });
      qlTpWrap.appendChild(btn);
    }

    document.getElementById("ql-date").value = todayIso();
    document.getElementById("bt-date").value = todayIso();

    populateSpDropdown("ql-sp", CHAPTERS[0].id);
    populateSpDropdown("bt-sp", CHAPTERS[0].id);
    refreshDynamicSelectors();
    updateDescriptorBox();
  }

  function refreshDynamicSelectors() {
    const classes = getUniqueClasses();
    const withAllIds = ["dash-class", "ql-class", "tr-class", "rep-class", "st-filter-class"];

    withAllIds.forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value || "ALL";
      sel.innerHTML = "";
      const allOpt = document.createElement("option");
      allOpt.value = "ALL";
      allOpt.textContent = `Semua Kelas (${state.students.length} Murid)`;
      sel.appendChild(allOpt);
      classes.forEach((k) => {
        const cnt = state.students.filter((s) => s.kelas === k).length;
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = `${k} (${cnt} Murid)`;
        sel.appendChild(opt);
      });
      sel.value = prev === "ALL" || classes.includes(prev) ? prev : "ALL";
    });

    // Batch class dropdown (tanpa ALL)
    const btClass = document.getElementById("bt-class");
    if (btClass) {
      const prevBt = btClass.value;
      btClass.innerHTML = "";
      if (classes.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Tiada kelas lagi";
        btClass.appendChild(opt);
      } else {
        classes.forEach((k) => {
          const cnt = state.students.filter((s) => s.kelas === k).length;
          const opt = document.createElement("option");
          opt.value = k;
          opt.textContent = `${k} (${cnt} Murid)`;
          btClass.appendChild(opt);
        });
        btClass.value = classes.includes(prevBt) ? prevBt : classes[0];
      }
    }

    populateStudentDropdown("ql-student", document.getElementById("ql-class").value || "ALL");
    populateStudentDropdown("int-student", "ALL");
  }

  function populateStudentDropdown(selectId, kelasFilter) {
    const sel = document.getElementById(selectId);
    const prev = sel.value;
    sel.innerHTML = "";
    const filtered = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);
    if (filtered.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Tiada murid — sila tambah di menu Urus Murid";
      sel.appendChild(opt);
      return;
    }
    filtered.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.name} (${s.kelas})`;
      sel.appendChild(opt);
    });
    if (prev && filtered.some((s) => s.id === prev)) {
      sel.value = prev;
    }
  }

  function populateSpDropdown(selectId, chapterId) {
    const sel = document.getElementById(selectId);
    const ch = getChapter(chapterId);
    sel.innerHTML = "";
    ch.sps.forEach((sp) => {
      const opt = document.createElement("option");
      opt.value = sp.code;
      opt.textContent = `${sp.code} — ${sp.title}${sp.isLab ? " [Amali]" : ""}`;
      sel.appendChild(opt);
    });
  }

  function updateDescriptorBox() {
    const chId = document.getElementById("ql-chapter").value || CHAPTERS[0].id;
    const ch = getChapter(chId);
    const box = document.getElementById("ql-descriptor-box");
    const specific = ch.descriptors[selectedQuickTP] || TP_GENERAL[selectedQuickTP];
    box.innerHTML = `
      <strong>Rujukan Deskriptor ${escapeHtml(ch.code)} (${escapeHtml(ch.title)}) — TP${selectedQuickTP}:</strong><br />
      ${escapeHtml(specific)}
      <div style="margin-top:4px; font-size:11.5px; color:var(--text-muted);">
        <em>Tafsiran Umum KPM: ${escapeHtml(TP_GENERAL[selectedQuickTP])}</em>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // Navigasi Antara Modul
  // ---------------------------------------------------------------------------
  function openSidebarDrawer() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").classList.add("open");
  }

  function closeSidebarDrawer() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.remove("open");
  }

  function switchView(viewName) {
    document.querySelectorAll(".view-section").forEach((sec) => sec.classList.remove("active"));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    const bnavMore = document.getElementById("bnav-more");
    let matchedBottom = false;
    document.querySelectorAll(".bottom-nav-btn[data-view]").forEach((btn) => {
      const isMatch = btn.dataset.view === viewName;
      btn.classList.toggle("active", isMatch);
      if (isMatch) matchedBottom = true;
    });
    if (bnavMore && !matchedBottom) bnavMore.classList.add("active");

    const meta = PAGE_META[viewName] || PAGE_META.dashboard;
    document.getElementById("topbar-title").textContent = meta.title;
    document.getElementById("topbar-subtitle").textContent = meta.subtitle;
    closeSidebarDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });

    renderAll();
  }

  // ---------------------------------------------------------------------------
  // Render Keseluruhan
  // ---------------------------------------------------------------------------
  function renderAll() {
    updateSyncIndicators();
    renderDashboard();
    renderBatchTable();
    renderRecentRecords();
    renderTransit();
    renderInterventionView();
    renderReportView();
    renderStudentsView();
  }

  // ---------------------------------------------------------------------------
  // 1. PAPAN PEMUKA (OUTPUT 2)
  // ---------------------------------------------------------------------------
  function renderDashboard() {
    const kelasFilter = document.getElementById("dash-class").value || "ALL";
    const chapFilter = document.getElementById("dash-chapter").value || "ALL";

    const students = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);
    const studentIdSet = new Set(students.map((s) => s.id));
    const records = state.records.filter(
      (r) => studentIdSet.has(r.studentId) && (chapFilter === "ALL" || r.chapterId === chapFilter)
    );

    const totalStudents = students.length;
    const totalRecords = records.length;
    const avgTp = totalRecords > 0 ? (records.reduce((a, b) => a + b.tp, 0) / totalRecords).toFixed(2) : "0.00";

    const riskRows = [];
    const labCoveredIds = new Set();

    students.forEach((st) => {
      const stRecs = records.filter((r) => r.studentId === st.id);
      if (stRecs.some((r) => r.method === "Aktiviti Amali")) {
        labCoveredIds.add(st.id);
      }
      if (stRecs.length > 0) {
        const lowRec = stRecs.filter((r) => r.tp <= 2).sort((a, b) => a.tp - b.tp)[0];
        if (lowRec) {
          riskRows.push({ student: st, record: lowRec });
        }
      }
    });

    const labPct = totalStudents > 0 ? Math.round((labCoveredIds.size / totalStudents) * 100) : 0;
    const allRiskIds = new Set(state.records.filter((r) => r.tp <= 2).map((r) => r.studentId));
    document.getElementById("badge-risk").textContent = allRiskIds.size;

    const classesText = getUniqueClasses().join(" & ") || "Tiada kelas";
    const kpiHtml = `
      <div class="kpi-card">
        <div class="kpi-label">Jumlah Murid</div>
        <div class="kpi-value">${totalStudents}</div>
        <div class="kpi-meta">${kelasFilter === "ALL" ? escapeHtml(classesText) : escapeHtml(kelasFilter)}</div>
      </div>
      <div class="kpi-card kpi-cyan">
        <div class="kpi-label">Rekod Eviden Terkumpul</div>
        <div class="kpi-value">${totalRecords}</div>
        <div class="kpi-meta">Purata ${totalStudents ? (totalRecords / totalStudents).toFixed(1) : 0} eviden / murid</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-label">Purata Penguasaan (TP)</div>
        <div class="kpi-value">TP ${avgTp}</div>
        <div class="kpi-meta">Skala Standard Prestasi KSSM (1–6)</div>
      </div>
      <div class="kpi-card kpi-red">
        <div class="kpi-label">Murid Perlu Pemulihan</div>
        <div class="kpi-value">${riskRows.length}</div>
        <div class="kpi-meta">Mempunyai rekod TP1 atau TP2</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-label">Liputan Aktiviti Amali</div>
        <div class="kpi-value">${labPct}%</div>
        <div class="kpi-meta">${labCoveredIds.size} / ${totalStudents} murid ada eviden makmal</div>
      </div>
    `;
    document.getElementById("dashboard-kpis").innerHTML = kpiHtml;

    // Kad Perhatian Guru (Gaya Konsep)
    const attCard = document.getElementById("dashboard-attention-card");
    if (attCard) {
      if (riskRows.length > 0) {
        attCard.style.display = "flex";
        document.getElementById("attention-title").textContent = `${riskRows.length} murid memerlukan perhatian`;
        document.getElementById("attention-desc").textContent = "Murid dengan rekod TP1 atau TP2. Semak keperluan pemulihan dan rancang tindakan susulan.";
      } else {
        attCard.style.display = "none";
      }
    }

    // Carta 1: Taburan TP1-TP6
    const tpCounts = [0, 0, 0, 0, 0, 0, 0];
    records.forEach((r) => tpCounts[r.tp]++);
    let chartTpHtml = "";
    for (let tp = 1; tp <= 6; tp++) {
      const cnt = tpCounts[tp];
      const pct = totalRecords > 0 ? Math.round((cnt / totalRecords) * 100) : 0;
      chartTpHtml += `
        <div class="bar-row">
          <div class="bar-top">
            <span class="bar-label">TP${tp} · ${tp <= 2 ? "Pemulihan" : tp <= 4 ? "Sederhana" : "Cemerlang"}</span>
            <span class="bar-val">${cnt} · ${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${tpColorHex(tp)};"></div></div>
        </div>
      `;
    }
    document.getElementById("chart-tp").innerHTML = chartTpHtml;

    // Carta 2: Purata Mengikut Bab
    const classRecsAllChap = state.records.filter((r) => studentIdSet.has(r.studentId));
    let chartChapHtml = "";
    CHAPTERS.forEach((ch) => {
      const cRecs = classRecsAllChap.filter((r) => r.chapterId === ch.id);
      const avg = cRecs.length > 0 ? cRecs.reduce((a, b) => a + b.tp, 0) / cRecs.length : 0;
      const pct = Math.round((avg / 6) * 100);
      const color = avg === 0 ? "#cbd5e1" : avg < 3 ? "#dc2626" : avg < 4.2 ? "#d97706" : "#16a34a";
      chartChapHtml += `
        <div class="bar-row">
          <div class="bar-top">
            <span class="bar-label" title="${escapeHtml(ch.code + ': ' + ch.title)}">${escapeHtml(ch.code)} · ${escapeHtml(ch.title)}</span>
            <span class="bar-val">${cRecs.length > 0 ? "TP " + avg.toFixed(2) : "Belum ada"}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${color};"></div></div>
        </div>
      `;
    });
    document.getElementById("chart-chapter").innerHTML = chartChapHtml;

    // Carta 3: 5 Kaedah Eviden
    const methodColors = ["#2563eb", "#7c3aed", "#0891b2", "#059669", "#ea580c"];
    let chartMethodHtml = "";
    METHODS.forEach((m, idx) => {
      const cnt = records.filter((r) => r.method === m.id).length;
      const pct = totalRecords > 0 ? Math.round((cnt / totalRecords) * 100) : 0;
      chartMethodHtml += `
        <div class="bar-row">
          <div class="bar-top">
            <span class="bar-label">${escapeHtml(m.label)}</span>
            <span class="bar-val">${cnt} · ${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${methodColors[idx]};"></div></div>
        </div>
      `;
    });
    document.getElementById("chart-method").innerHTML = chartMethodHtml;

    // Senarai Amaran Awal
    const warnBody = document.getElementById("early-warning-body");
    if (riskRows.length === 0) {
      warnBody.innerHTML = `<tr><td colspan="5" class="empty-state">Tiada murid pada tahap TP1–TP2 dalam tapisan ini.</td></tr>`;
    } else {
      riskRows.sort((a, b) => a.record.tp - b.record.tp || a.student.name.localeCompare(b.student.name));
      warnBody.innerHTML = riskRows
        .map(({ student, record }) => {
          const ch = getChapter(record.chapterId);
          return `
            <tr>
              <td>
                <a href="#" class="student-link" data-sid="${student.id}" style="color:var(--primary); font-weight:600; text-decoration:none;">
                  ${escapeHtml(student.name)}
                </a>
              </td>
              <td>${escapeHtml(student.kelas)}</td>
              <td>${escapeHtml(ch.code)} (SP ${escapeHtml(record.spCode)})</td>
              <td><span class="tp-badge tp-low">TP${record.tp}</span></td>
              <td>
                <button class="btn btn-outline btn-sm btn-plan-int" data-sid="${student.id}" data-cid="${record.chapterId}">
                  Rancang
                </button>
              </td>
            </tr>
          `;
        })
        .join("");
    }
  }

  // ---------------------------------------------------------------------------
  // 2. PEREKODAN PANTAS & BERKELOMPOK (MODUL 1)
  // ---------------------------------------------------------------------------
  function renderBatchTable() {
    const kelas = document.getElementById("bt-class").value;
    const students = state.students.filter((s) => s.kelas === kelas);
    const tbody = document.getElementById("batch-table-body");

    if (students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3" class="empty-state">Tiada murid dalam kelas ini. Tambah murid di menu Urus Murid.</td></tr>`;
      return;
    }

    tbody.innerHTML = students
      .map((st, idx) => {
        const chosen = batchSelections[st.id] || 0;
        let btns = "";
        for (let tp = 1; tp <= 6; tp++) {
          let activeCls = "";
          if (chosen === tp) {
            activeCls = tp <= 2 ? "active-low" : tp <= 4 ? "active-mid" : "active-high";
          }
          btns += `<button type="button" class="mini-tp-btn ${activeCls}" data-bsid="${st.id}" data-btp="${tp}">${tp}</button>`;
        }
        return `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${escapeHtml(st.name)}</strong> <span style="color:var(--text-muted); font-size:11.5px;">(${st.id})</span></td>
            <td><div class="batch-tp-row">${btns}</div></td>
          </tr>
        `;
      })
      .join("");
  }

  function renderRecentRecords() {
    const q = (document.getElementById("recent-search").value || "").trim().toLowerCase();
    const sorted = [...state.records].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
    const filtered = sorted.filter((r) => {
      if (!q) return true;
      const st = getStudent(r.studentId);
      const hay = `${st ? st.name : ""} ${r.spCode} ${r.method} ${r.note || ""}`.toLowerCase();
      return hay.includes(q);
    });

    const slice = filtered.slice(0, 30);
    const tbody = document.getElementById("recent-records-body");
    if (slice.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">Tiada rekod pentaksiran ditemui.</td></tr>`;
      return;
    }

    tbody.innerHTML = slice
      .map((r) => {
        const st = getStudent(r.studentId);
        const ch = getChapter(r.chapterId);
        return `
          <tr>
            <td style="white-space:nowrap;">${escapeHtml(r.date)}</td>
            <td>
              <a href="#" class="student-link" data-sid="${r.studentId}" style="color:var(--primary); font-weight:600; text-decoration:none;">
                ${escapeHtml(st ? st.name : r.studentId)}
              </a>
            </td>
            <td style="white-space:nowrap;">${escapeHtml(st ? st.kelas : "-")}</td>
            <td><strong>${escapeHtml(ch.code)}</strong> • SP ${escapeHtml(r.spCode)}</td>
            <td><span class="tag ${r.method === "Aktiviti Amali" ? "tag-lab" : ""}">${escapeHtml(r.method)}</span></td>
            <td><span class="tp-badge ${tpClass(r.tp)}">TP${r.tp}</span></td>
            <td>
              <div>${escapeHtml(r.note || "—")}</div>
              ${r.photoData ? `<img src="${r.photoData}" alt="Eviden" class="eviden-thumb" />` : ""}
            </td>
            <td>
              <button type="button" class="btn btn-danger-soft btn-sm btn-del-rec" data-rid="${r.id}">Padam</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function compressImageToDataUrl(file, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const maxW = 540;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL("image/jpeg", 0.65));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ---------------------------------------------------------------------------
  // 3. REKOD TRANSIT PBD AUTOMATIK (OUTPUT 1)
  // ---------------------------------------------------------------------------
  function renderTransit() {
    const kelasFilter = document.getElementById("tr-class").value || "ALL";
    const scope = document.getElementById("tr-scope").value;
    const query = (document.getElementById("tr-search").value || "").trim().toLowerCase();

    const students = state.students.filter((s) => {
      if (kelasFilter !== "ALL" && s.kelas !== kelasFilter) return false;
      if (query && !s.name.toLowerCase().includes(query) && !s.id.toLowerCase().includes(query)) return false;
      return true;
    });

    const countPill = document.getElementById("transit-count-pill");
    if (countPill) countPill.textContent = `${students.length} murid`;

    // Render Kad Murid Ringkas untuk Paparan Telefon (Gaya Konsep)
    const cardsList = document.getElementById("transit-cards-list");
    if (cardsList) {
      if (students.length === 0) {
        cardsList.innerHTML = `<div class="empty-state">Tiada murid ditemui.</div>`;
      } else {
        cardsList.innerHTML = students
          .map((st) => {
            const stRecs = getStudentRecords(st.id, scope === "CHAPTERS" ? "ALL" : scope);
            const latestTp = stRecs.length > 0 ? stRecs[stRecs.length - 1].tp : null;
            const scopeLabel = scope === "CHAPTERS" ? `${stRecs.length} eviden` : `${getChapter(scope).code} · ${stRecs.length} eviden`;
            return `
              <button type="button" class="student-row-card cell-click" data-sid="${st.id}">
                <div style="min-width:0;">
                  <strong>${escapeHtml(st.name)}</strong>
                  <small>${escapeHtml(st.kelas)} · ${escapeHtml(scopeLabel)}</small>
                </div>
                <span class="tp-badge ${tpClass(latestTp)}">${latestTp ? "TP" + latestTp : "—"}</span>
              </button>
            `;
          })
          .join("");
      }
    }

    const thead = document.getElementById("transit-thead");
    const tbody = document.getElementById("transit-tbody");

    if (scope === "CHAPTERS") {
      thead.innerHTML = `
        <tr>
          <th style="width:40px;">Bil</th>
          <th>Nama Murid</th>
          <th>Kelas</th>
          ${CHAPTERS.map((c) => `<th title="${escapeHtml(c.title)}">${escapeHtml(c.code)}<br><span style="font-weight:500; font-size:10.5px;">${escapeHtml(c.title)}</span></th>`).join("")}
          <th>Bil. Eviden</th>
        </tr>
      `;

      if (students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" class="empty-state">Tiada murid ditemui.</td></tr>`;
        return;
      }

      tbody.innerHTML = students
        .map((st, idx) => {
          const stRecs = getStudentRecords(st.id, "ALL");
          const cells = CHAPTERS.map((ch) => {
            const cRecs = stRecs.filter((r) => r.chapterId === ch.id);
            if (cRecs.length === 0) {
              return `<td class="cell-click" data-sid="${st.id}"><span class="tp-badge tp-none">—</span></td>`;
            }
            const latest = cRecs[cRecs.length - 1];
            return `
              <td class="cell-click" data-sid="${st.id}" title="${cRecs.length} eviden • Terkini: ${latest.date} (${latest.method})">
                <span class="tp-badge ${tpClass(latest.tp)}">TP${latest.tp}</span>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${cRecs.length} rekod</div>
              </td>
            `;
          }).join("");

          return `
            <tr>
              <td>${idx + 1}</td>
              <td>
                <a href="#" class="student-link" data-sid="${st.id}" style="color:var(--primary); font-weight:600; text-decoration:none;">
                  ${escapeHtml(st.name)}
                </a>
              </td>
              <td style="white-space:nowrap;">${escapeHtml(st.kelas)}</td>
              ${cells}
              <td><strong>${stRecs.length}</strong></td>
            </tr>
          `;
        })
        .join("");
    } else {
      const ch = getChapter(scope);
      thead.innerHTML = `
        <tr>
          <th style="width:40px;">Bil</th>
          <th>Nama Murid</th>
          <th>Kelas</th>
          ${ch.sps.map((sp) => `<th title="${escapeHtml(sp.title)}">SP ${escapeHtml(sp.code)}${sp.isLab ? " 🔬" : ""}</th>`).join("")}
        </tr>
      `;

      if (students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${3 + ch.sps.length}" class="empty-state">Tiada murid ditemui.</td></tr>`;
        return;
      }

      tbody.innerHTML = students
        .map((st, idx) => {
          const stRecs = getStudentRecords(st.id, ch.id);
          const cells = ch.sps
            .map((sp) => {
              const spRecs = stRecs.filter((r) => r.spCode === sp.code);
              if (spRecs.length === 0) {
                return `<td class="cell-click" data-sid="${st.id}"><span class="tp-badge tp-none">—</span></td>`;
              }
              const latest = spRecs[spRecs.length - 1];
              return `
                <td class="cell-click" data-sid="${st.id}" title="${latest.method} (${latest.date})">
                  <span class="tp-badge ${tpClass(latest.tp)}">TP${latest.tp}</span>
                  <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${escapeHtml(latest.method)}</div>
                </td>
              `;
            })
            .join("");

          return `
            <tr>
              <td>${idx + 1}</td>
              <td>
                <a href="#" class="student-link" data-sid="${st.id}" style="color:var(--primary); font-weight:600; text-decoration:none;">
                  ${escapeHtml(st.name)}
                </a>
              </td>
              <td style="white-space:nowrap;">${escapeHtml(st.kelas)}</td>
              ${cells}
            </tr>
          `;
        })
        .join("");
    }
  }

  function exportTransitCsv() {
    const kelasFilter = document.getElementById("tr-class").value || "ALL";
    const students = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);

    const headers = ["Bil", "ID Murid", "Nama Murid", "Kelas", ...CHAPTERS.map((c) => `${c.code} (${c.title})`), "Jumlah Eviden"];
    const rows = [headers.map(csvEscape).join(",")];

    students.forEach((st, idx) => {
      const stRecs = getStudentRecords(st.id, "ALL");
      const chapVals = CHAPTERS.map((c) => {
        const cRecs = stRecs.filter((r) => r.chapterId === c.id);
        return cRecs.length > 0 ? `TP${cRecs[cRecs.length - 1].tp}` : "-";
      });
      rows.push([idx + 1, st.id, st.name, st.kelas, ...chapVals, stRecs.length].map(csvEscape).join(","));
    });

    const csv = "\uFEFF" + rows.join("\r\n");
    downloadFile(`FizikTrack_Rekod_Transit_${todayIso()}.csv`, csv, "text/csv;charset=utf-8;");
    showToast("Rekod Transit PBD berjaya dieksport ke format CSV (Excel)!");
  }

  // ---------------------------------------------------------------------------
  // 4. TINDAKAN SUSULAN & BANK INTERVENSI (MODUL 3)
  // ---------------------------------------------------------------------------
  function renderInterventionView() {
    const guideChapId = document.getElementById("int-chapter-guide").value || CHAPTERS[0].id;
    const ch = getChapter(guideChapId);

    let lowCnt = 0;
    let midCnt = 0;
    let highCnt = 0;
    state.students.forEach((st) => {
      const recs = getStudentRecords(st.id, ch.id);
      if (recs.length > 0) {
        const tp = recs[recs.length - 1].tp;
        if (tp <= 2) lowCnt++;
        else if (tp <= 4) midCnt++;
        else highCnt++;
      }
    });

    const guideWrap = document.getElementById("intervention-guide-cards");
    guideWrap.innerHTML = `
      <div class="tier-card tier-low">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:#b91c1c;"><span class="tier-dot" style="background:#dc2626;"></span>Pemulihan · TP1–TP2</strong>
          <span class="tp-badge tp-low">${lowCnt} murid</span>
        </div>
        <ul class="tier-list">
          ${ch.interventions.pemulihan
            .map(
              (item) => `
              <li>
                ${escapeHtml(item)}
                <button type="button" class="btn btn-outline btn-sm btn-use-strategy" style="margin-left:6px; padding:2px 8px; font-size:11px;"
                  data-cat="Pemulihan" data-cid="${ch.id}" data-text="${escapeHtml(item)}">Guna</button>
              </li>`
            )
            .join("")}
        </ul>
      </div>

      <div class="tier-card tier-mid">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:#a65c00;"><span class="tier-dot" style="background:#d97706;"></span>Pengukuhan · TP3–TP4</strong>
          <span class="tp-badge tp-mid">${midCnt} murid</span>
        </div>
        <ul class="tier-list">
          ${ch.interventions.pengukuhan
            .map(
              (item) => `
              <li>
                ${escapeHtml(item)}
                <button type="button" class="btn btn-outline btn-sm btn-use-strategy" style="margin-left:6px; padding:2px 8px; font-size:11px;"
                  data-cat="Pengukuhan" data-cid="${ch.id}" data-text="${escapeHtml(item)}">Guna</button>
              </li>`
            )
            .join("")}
        </ul>
      </div>

      <div class="tier-card tier-high">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:#15803d;"><span class="tier-dot" style="background:#16a34a;"></span>Pengayaan · TP5–TP6</strong>
          <span class="tp-badge tp-high">${highCnt} murid</span>
        </div>
        <ul class="tier-list">
          ${ch.interventions.pengayaan
            .map(
              (item) => `
              <li>
                ${escapeHtml(item)}
                <button type="button" class="btn btn-outline btn-sm btn-use-strategy" style="margin-left:6px; padding:2px 8px; font-size:11px;"
                  data-cat="Pengayaan" data-cid="${ch.id}" data-text="${escapeHtml(item)}">Guna</button>
              </li>`
            )
            .join("")}
        </ul>
      </div>
    `;

    const tbody = document.getElementById("intervention-log-body");
    if (state.interventions.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="empty-state">Belum ada log tindakan susulan direkodkan.</td></tr>`;
      return;
    }

    const sorted = [...state.interventions].reverse();
    tbody.innerHTML = sorted
      .map((item) => {
        const st = getStudent(item.studentId);
        const chap = getChapter(item.chapterId);
        const statusCls =
          item.status === "Selesai"
            ? "tag-status-done"
            : item.status === "Sedang Dijalankan"
            ? "tag-status-prog"
            : "tag-status-plan";
        return `
          <tr>
            <td>
              <strong>${escapeHtml(st ? st.name : item.studentId)}</strong><br />
              <span style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(chap.code)} • ${escapeHtml(item.category)} • ${escapeHtml(item.date)}</span>
            </td>
            <td>
              <div>${escapeHtml(item.strategy)}</div>
              ${item.outcomeNote ? `<div style="font-size:11.5px; color:#15803d; margin-top:3px;">Impak: ${escapeHtml(item.outcomeNote)}</div>` : ""}
            </td>
            <td><span class="tag ${statusCls}">${escapeHtml(item.status)}</span></td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-outline btn-sm btn-cycle-int" data-iid="${item.id}" title="Tukar status">↻</button>
              <button type="button" class="btn btn-danger-soft btn-sm btn-del-int" data-iid="${item.id}">Padam</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // ---------------------------------------------------------------------------
  // 5. PERTIMBANGAN PROFESIONAL & EKSPORT PELAPORAN (OUTPUT 3)
  // ---------------------------------------------------------------------------
  function getEffectiveFinalReport(student, summary) {
    const saved = state.finalReports[student.id];
    if (saved) return saved;
    const suggestedTp = summary.latestTp || summary.modeTp || 3;
    return {
      tp: suggestedTp,
      comment: generateDescriptiveComment(student, suggestedTp, summary),
      verified: false
    };
  }

  function renderReportView() {
    const kelasFilter = document.getElementById("rep-class").value || "ALL";
    const students = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);

    let verifiedCount = 0;
    const tbody = document.getElementById("report-tbody");
    if (students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">Tiada murid untuk pelaporan.</td></tr>`;
      document.getElementById("report-verify-summary").textContent = "Status Pengesahan Guru: 0 / 0 Murid";
      return;
    }

    tbody.innerHTML = students
      .map((st, idx) => {
        const summary = computeStudentSummary(st.id);
        const rep = getEffectiveFinalReport(st, summary);
        if (rep.verified) verifiedCount++;

        let options = "";
        for (let tp = 1; tp <= 6; tp++) {
          options += `<option value="${tp}" ${rep.tp === tp ? "selected" : ""}>TP${tp}</option>`;
        }

        return `
          <tr>
            <td>${idx + 1}</td>
            <td>
              <a href="#" class="student-link" data-sid="${st.id}" style="color:var(--primary); font-weight:600; text-decoration:none;">
                ${escapeHtml(st.name)}
              </a>
              <div style="font-size:11px; color:var(--text-muted);">ID: ${escapeHtml(st.id)}${st.icMock ? " | KP: " + escapeHtml(st.icMock) : ""}</div>
            </td>
            <td style="white-space:nowrap;">${escapeHtml(st.kelas)}</td>
            <td style="font-size:12px;">
              <strong>${summary.count}</strong> eviden (${summary.methodsCount}/5 kaedah)<br />
              <span style="color:${summary.hasLab ? "#15803d" : "#b91c1c"};">${summary.hasLab ? "✓ Ada Amali" : "⚠ Tiada Amali"}</span>
            </td>
            <td style="font-size:12px; white-space:nowrap;">
              Mod: <strong>${summary.modeTp ? "TP" + summary.modeTp : "-"}</strong> | Kini: <strong>${summary.latestTp ? "TP" + summary.latestTp : "-"}</strong><br />
              <span style="color:var(--text-muted);">${escapeHtml(summary.trend)}</span>
            </td>
            <td>
              <select class="rep-tp-select" data-sid="${st.id}" style="font-weight:700;">
                ${options}
              </select>
            </td>
            <td style="min-width:240px;">
              <textarea class="rep-comment-input" data-sid="${st.id}" rows="2" style="width:100%; font-size:12px;">${escapeHtml(rep.comment)}</textarea>
            </td>
            <td class="no-print" style="white-space:nowrap;">
              <button type="button" class="btn btn-sm ${rep.verified ? "btn-success" : "btn-outline"} btn-toggle-verify" data-sid="${st.id}">
                ${rep.verified ? "✓ Disahkan" : "Sahkan"}
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    document.getElementById("report-verify-summary").textContent = `Status Pengesahan Guru: ${verifiedCount} / ${students.length} Murid Disahkan`;
  }

  function exportReportCsv() {
    const kelasFilter = document.getElementById("rep-class").value || "ALL";
    const students = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);

    const headers = [
      "Bil",
      "No. Kad Pengenalan / Rujukan",
      "ID Murid",
      "Nama Murid",
      "Kelas",
      "Mata Pelajaran",
      "Bil. Eviden",
      "Kepelbagaian Kaedah",
      "TP Keseluruhan (PBD)",
      "Status Pengesahan Guru",
      "Ulasan Guru"
    ];

    const rows = [headers.map(csvEscape).join(",")];
    students.forEach((st, idx) => {
      const summary = computeStudentSummary(st.id);
      const rep = getEffectiveFinalReport(st, summary);
      rows.push(
        [
          idx + 1,
          st.icMock || "",
          st.id,
          st.name,
          st.kelas,
          "Fizik Tingkatan 4",
          summary.count,
          `${summary.methodsCount}/5`,
          `TP${rep.tp}`,
          rep.verified ? "Disahkan" : "Draf Cadangan",
          rep.comment
        ]
          .map(csvEscape)
          .join(",")
      );
    });

    const csv = "\uFEFF" + rows.join("\r\n");
    downloadFile(`FizikTrack_Pelaporan_SPPB_IDME_${todayIso()}.csv`, csv, "text/csv;charset=utf-8;");
    showToast("Fail CSV Pelaporan (Format SPPB/IDME) berjaya dimuat turun!");
  }

  function copyReportToClipboard() {
    const kelasFilter = document.getElementById("rep-class").value || "ALL";
    const students = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);
    const lines = [["Bil", "ID Murid", "Nama Murid", "Kelas", "TP Keseluruhan", "Ulasan Guru"].join("\t")];
    students.forEach((st, idx) => {
      const summary = computeStudentSummary(st.id);
      const rep = getEffectiveFinalReport(st, summary);
      lines.push([idx + 1, st.id, st.name, st.kelas, `TP${rep.tp}`, rep.comment.replace(/\s+/g, " ")].join("\t"));
    });
    const text = lines.join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showToast("Jadual disalin! Anda boleh terus tampal (Ctrl+V) ke Google Sheets atau Excel.");
      });
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("Jadual disalin ke papan keratan!");
    }
  }

  // ---------------------------------------------------------------------------
  // 6. PENGURUSAN MURID (MODUL 5)
  // ---------------------------------------------------------------------------
  function renderStudentsView() {
    const kelasFilter = document.getElementById("st-filter-class").value || "ALL";
    const q = (document.getElementById("st-search").value || "").trim().toLowerCase();

    const filtered = state.students.filter((s) => {
      if (kelasFilter !== "ALL" && s.kelas !== kelasFilter) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.id.toLowerCase().includes(q)) return false;
      return true;
    });

    document.getElementById("students-total-count").textContent = filtered.length;
    const tbody = document.getElementById("students-table-body");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Tiada murid berdaftar ditemui. Tambah murid di atas atau muat data demo.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((st, idx) => {
        const recCount = state.records.filter((r) => r.studentId === st.id).length;
        return `
          <tr>
            <td>${idx + 1}</td>
            <td style="font-family:monospace; font-size:12px;">${escapeHtml(st.id)}</td>
            <td>
              <a href="#" class="student-link" data-sid="${st.id}" style="color:var(--primary); font-weight:600; text-decoration:none;">
                ${escapeHtml(st.name)}
              </a>
            </td>
            <td><span class="tag">${escapeHtml(st.kelas)}</span></td>
            <td>${escapeHtml(st.icMock || "—")}</td>
            <td><strong>${recCount}</strong></td>
            <td>
              <button type="button" class="btn btn-danger-soft btn-sm btn-del-student" data-sid="${st.id}">Padam</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Modal Profil Bukti Murid
  // ---------------------------------------------------------------------------
  function openStudentModal(studentId) {
    const st = getStudent(studentId);
    if (!st) return;
    const recs = getStudentRecords(studentId, "ALL").reverse();
    const summary = computeStudentSummary(studentId);
    const ints = state.interventions.filter((i) => i.studentId === studentId);

    document.getElementById("modal-student-name").textContent = st.name;
    document.getElementById("modal-student-meta").textContent = `${st.kelas} • ID: ${st.id} • ${summary.count} Rekod Eviden (${summary.methodsCount}/5 Kaedah) • Trend: ${summary.trend}`;

    const recHtml =
      recs.length === 0
        ? `<div class="empty-state">Belum ada rekod pentaksiran bagi murid ini.</div>`
        : `<div class="table-wrap"><table>
            <thead><tr><th>Tarikh</th><th>Bab & SP</th><th>Kaedah</th><th>TP</th><th>Catatan / Eviden</th></tr></thead>
            <tbody>
              ${recs
                .map((r) => {
                  const ch = getChapter(r.chapterId);
                  return `
                    <tr>
                      <td style="white-space:nowrap;">${escapeHtml(r.date)}</td>
                      <td><strong>${escapeHtml(ch.code)}</strong> (SP ${escapeHtml(r.spCode)})</td>
                      <td><span class="tag ${r.method === "Aktiviti Amali" ? "tag-lab" : ""}">${escapeHtml(r.method)}</span></td>
                      <td><span class="tp-badge ${tpClass(r.tp)}">TP${r.tp}</span></td>
                      <td>
                        ${escapeHtml(r.note || "—")}
                        ${r.photoData ? `<div><img src="${r.photoData}" class="eviden-thumb" alt="Foto eviden" /></div>` : ""}
                      </td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table></div>`;

    const intHtml =
      ints.length === 0
        ? `<p style="font-size:13px; color:var(--text-muted);">Belum ada log tindakan susulan direkodkan untuk murid ini.</p>`
        : `<ul style="font-size:13px; padding-left:18px;">
            ${ints
              .map(
                (i) =>
                  `<li style="margin-bottom:6px;"><strong>[${escapeHtml(i.status)}] ${escapeHtml(i.category)} (${escapeHtml(
                    getChapter(i.chapterId).code
                  )}):</strong> ${escapeHtml(i.strategy)} ${i.outcomeNote ? `<em>(${escapeHtml(i.outcomeNote)})</em>` : ""}</li>`
              )
              .join("")}
          </ul>`;

    document.getElementById("modal-student-body").innerHTML = `
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <span class="tp-badge ${tpClass(summary.modeTp)}">Mod: ${summary.modeTp ? "TP" + summary.modeTp : "—"}</span>
        <span class="tp-badge ${tpClass(summary.latestTp)}">Terkini: ${summary.latestTp ? "TP" + summary.latestTp : "—"}</span>
        <span class="tag">Purata: TP ${summary.avgTp.toFixed(2)}</span>
      </div>
      <h4 style="margin:0 0 8px;">Sejarah Lengkap Eviden Pentaksiran</h4>
      ${recHtml}
      <h4 style="margin:16px 0 6px;">Rekod Tindakan Susulan</h4>
      ${intHtml}
    `;

    document.getElementById("student-modal").classList.add("open");
  }

  // ---------------------------------------------------------------------------
  // Event Listeners
  // ---------------------------------------------------------------------------
  function bindEvents() {
    // Tukar tab Log Masuk <-> Daftar Guru Baharu
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.addEventListener("click", () => setAuthTab(btn.dataset.authTab));
    });

    // Log Masuk Guru (Username + Kata Laluan)
    document.getElementById("form-login").addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("login-username").value.trim();
      const password = document.getElementById("login-password").value;
      const errEl = document.getElementById("auth-error");
      const btn = document.getElementById("btn-login-submit");

      errEl.style.display = "none";
      btn.disabled = true;
      btn.textContent = "Menyemak akaun & menyambung Cloud...";

      try {
        const res = await apiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ username, password })
        });
        cloud.authenticated = true;
        cloud.localOverride = false;
        cloud.user = res.user;
        cloud.teacherName = res.user ? res.user.displayName : res.teacherName;
        offlineQueue = loadOfflineQueue();
        document.getElementById("login-password").value = "";
        hideAuthOverlay();
        if (cloud.dbBound) {
          await pullCloudState(true);
          startCloudPolling();
          showToast(`Selamat datang, ${cloud.teacherName}! Data kelas anda disegerakkan.`);
        }
      } catch (err) {
        errEl.style.display = "block";
        errEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = "🔐 Log Masuk ke Ruang Kerja Saya";
        updateSyncIndicators();
      }
    });

    // Daftar Akaun Guru Baharu (Cikgu Amirul, Cikgu Mia, Cikgu Huda, dll.)
    document.getElementById("form-register").addEventListener("submit", async (e) => {
      e.preventDefault();
      const displayName = document.getElementById("reg-display-name").value.trim();
      const username = document.getElementById("reg-username").value.trim();
      const password = document.getElementById("reg-password").value;
      const schoolCode = document.getElementById("reg-school-code").value.trim();
      const errEl = document.getElementById("auth-error");
      const btn = document.getElementById("btn-register-submit");

      errEl.style.display = "none";
      btn.disabled = true;
      btn.textContent = "Mendaftarkan akaun guru baharu...";

      try {
        const res = await apiFetch("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({ displayName, username, password, schoolCode })
        });
        cloud.authenticated = true;
        cloud.localOverride = false;
        cloud.user = res.user;
        cloud.teacherName = res.user ? res.user.displayName : displayName;
        cloud.totalUsers = (cloud.totalUsers || 0) + 1;
        offlineQueue = [];
        document.getElementById("reg-password").value = "";
        document.getElementById("reg-school-code").value = "";
        hideAuthOverlay();
        await pullCloudState(true);
        startCloudPolling();
        showToast(`Akaun ${cloud.teacherName} berjaya didaftarkan! Ruang kerja peribadi anda kini aktif.`);
      } catch (err) {
        errEl.style.display = "block";
        errEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = "✨ Daftar Akaun Guru & Mula Guna";
        updateSyncIndicators();
      }
    });

    // Pemulihan Akaun: Semak Senarai Username Guru Berdaftar
    document.getElementById("btn-lookup-users").addEventListener("click", async () => {
      const schoolCode = document.getElementById("rec-school-code").value.trim();
      const errEl = document.getElementById("auth-error");
      const okEl = document.getElementById("auth-success");
      const listEl = document.getElementById("rec-users-list");

      errEl.style.display = "none";
      okEl.style.display = "none";
      if (!schoolCode) {
        errEl.style.display = "block";
        errEl.textContent = "Sila masukkan Kod Akses Sekolah (TEACHER_PIN) terlebih dahulu.";
        return;
      }

      try {
        const res = await apiFetch("/api/auth/lookup-users", {
          method: "POST",
          body: JSON.stringify({ schoolCode })
        });
        const users = res.users || [];
        listEl.style.display = "block";
        if (users.length === 0) {
          listEl.innerHTML = "Belum ada akaun guru berdaftar lagi. Sila daftar di tab <strong>Daftar Guru</strong>.";
        } else {
          listEl.innerHTML =
            `<div style="font-weight:700; margin-bottom:6px; color:var(--navy);">Senarai Akaun Guru Berdaftar (Klik untuk pilih):</div>` +
            users
              .map(
                (u) => `
                <button type="button" class="btn btn-outline btn-sm btn-pick-rec-user" data-uname="${escapeHtml(u.username)}"
                  style="margin:2px 4px 2px 0;">
                  ${escapeHtml(u.displayName)} (<strong>@${escapeHtml(u.username)}</strong>)
                </button>`
              )
              .join("");
        }
      } catch (err) {
        errEl.style.display = "block";
        errEl.textContent = err.message;
      }
    });

    document.getElementById("rec-users-list").addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-pick-rec-user");
      if (!btn) return;
      const uname = btn.dataset.uname;
      document.getElementById("rec-username").value = uname;
      document.getElementById("login-username").value = uname;
      showToast(`Username "${uname}" dipilih! Anda boleh terus Log Masuk atau tetap semula kata laluan.`);
    });

    // Pemulihan Akaun: Tetap Semula Kata Laluan Baharu
    document.getElementById("form-reset-password").addEventListener("submit", async (e) => {
      e.preventDefault();
      const schoolCode = document.getElementById("rec-school-code").value.trim();
      const username = document.getElementById("rec-username").value.trim();
      const newPassword = document.getElementById("rec-new-password").value;
      const errEl = document.getElementById("auth-error");
      const okEl = document.getElementById("auth-success");
      const btn = document.getElementById("btn-reset-pw-submit");

      errEl.style.display = "none";
      okEl.style.display = "none";
      if (!schoolCode) {
        errEl.style.display = "block";
        errEl.textContent = "Sila masukkan Kod Akses Sekolah (TEACHER_PIN) pada ruangan 1 di atas.";
        return;
      }

      btn.disabled = true;
      btn.textContent = "Menetapkan semula kata laluan...";
      try {
        const res = await apiFetch("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ schoolCode, username, newPassword })
        });
        document.getElementById("rec-new-password").value = "";
        document.getElementById("login-username").value = username;
        setAuthTab("login");
        okEl.style.display = "block";
        okEl.textContent = res.message || "Kata laluan berjaya ditetapkan semula! Sila log masuk sekarang.";
      } catch (err) {
        errEl.style.display = "block";
        errEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = "🔑 Tetap Semula Kata Laluan";
      }
    });

    document.getElementById("btn-use-local-preview").addEventListener("click", () => {
      cloud.localOverride = true;
      cloud.user = null;
      cloud.teacherName = "Cikgu Farah (Demo)";
      state = loadLocalState(true);
      offlineQueue = [];
      hideAuthOverlay();
      refreshDynamicSelectors();
      renderAll();
      showToast("Berjalan dalam Mod Demo Tempatan (data disimpan di pelayar ini sahaja).");
    });

    async function performLogout() {
      try {
        await apiFetch("/api/auth/logout", { method: "POST" });
      } catch {
        // abaikan
      }
      cloud.authenticated = false;
      cloud.user = null;
      cloud.version = null;
      cloud.teacherName = "Guru Fizik";
      if (cloud.pollTimer) clearInterval(cloud.pollTimer);
      state = { version: "empty", students: [], records: [], interventions: [], finalReports: {} };
      offlineQueue = [];
      refreshDynamicSelectors();
      renderAll();
      showAuthOverlay(null, "login");
      showToast("Anda telah log keluar. Guru lain boleh log masuk sekarang.");
    }

    document.getElementById("btn-logout").addEventListener("click", performLogout);
    document.getElementById("btn-topbar-logout").addEventListener("click", performLogout);

    document.getElementById("teacher-chip").addEventListener("click", () => {
      if (cloud.detected && !cloud.authenticated) {
        showAuthOverlay();
      } else if (window.innerWidth <= 767) {
        switchView("menu");
      }
    });

    document.getElementById("btn-sync-now").addEventListener("click", async () => {
      if (isCloudActive()) {
        await pullCloudState(false);
      } else if (cloud.detected && !cloud.authenticated) {
        showAuthOverlay();
      } else {
        showToast("Aplikasi sedang berjalan dalam Mod Tempatan (Offline Ready).");
      }
    });

    document.getElementById("btn-seed-cloud-demo").addEventListener("click", async () => {
      const demo = buildFreshDemoState();
      state = demo;
      saveLocalState(state);
      refreshDynamicSelectors();
      renderAll();
      await pushMutation("/api/data/sync-all", "POST", state);
      showToast("Data demo 68 murid Fizik Tingkatan 4 telah dimuat naik ke Cloud D1!");
    });

    document.getElementById("btn-goto-students").addEventListener("click", () => switchView("students"));

    // Auto-sync apabila sambungan internet pulih atau tab aktif semula
    window.addEventListener("online", () => {
      updateSyncIndicators();
      if (isCloudActive()) {
        flushOfflineQueue().then(() => checkRemoteVersionAndSync());
        showToast("Sambungan internet pulih — menyegerakkan data dengan Cloud D1...");
      }
    });
    window.addEventListener("offline", updateSyncIndicators);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        checkRemoteVersionAndSync();
      }
    });

    // Navigasi sidebar, drawer backdrop & bar navigasi bawah telefon
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.querySelectorAll(".bottom-nav-btn[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.getElementById("sidebar-backdrop").addEventListener("click", closeSidebarDrawer);
    document.getElementById("sidebar-close-btn").addEventListener("click", closeSidebarDrawer);

    document.getElementById("menu-toggle").addEventListener("click", () => {
      const sb = document.getElementById("sidebar");
      if (sb.classList.contains("open")) closeSidebarDrawer();
      else openSidebarDrawer();
    });

    // Halaman Menu telefon
    document.querySelectorAll("[data-menu-nav]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.menuNav));
    });
    document.getElementById("menu-btn-backup").addEventListener("click", () => document.getElementById("btn-backup-json").click());
    document.getElementById("menu-btn-restore").addEventListener("click", () => document.getElementById("btn-restore-json").click());
    document.getElementById("menu-btn-reset").addEventListener("click", () => document.getElementById("btn-reset-demo").click());
    document.getElementById("menu-btn-logout").addEventListener("click", performLogout);

    // Suis Senarai / Matriks pada Rekod Transit telefon
    document.querySelectorAll("[data-tr-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-tr-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const transitSec = document.getElementById("view-transit");
        transitSec.classList.toggle("force-matrix", btn.dataset.trMode === "matrix");
      });
    });

    document.getElementById("btn-dash-to-transit").addEventListener("click", () => switchView("transit"));
    document.getElementById("btn-attention-action").addEventListener("click", () => switchView("intervention"));

    window.addEventListener("resize", updateSyncIndicators);

    document.getElementById("btn-jump-record").addEventListener("click", () => switchView("record"));
    document.getElementById("btn-go-interventions").addEventListener("click", () => switchView("intervention"));

    // Penapis Dashboard
    document.getElementById("dash-class").addEventListener("change", renderDashboard);
    document.getElementById("dash-chapter").addEventListener("change", renderDashboard);

    // Subtab Perekodan
    document.querySelectorAll("[data-rec-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-rec-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const mode = btn.dataset.recTab;
        document.getElementById("rec-panel-single").style.display = mode === "single" ? "block" : "none";
        document.getElementById("rec-panel-batch").style.display = mode === "batch" ? "block" : "none";
      });
    });

    // Quick-Log
    document.getElementById("ql-class").addEventListener("change", (e) => {
      populateStudentDropdown("ql-student", e.target.value);
    });
    document.getElementById("ql-chapter").addEventListener("change", (e) => {
      populateSpDropdown("ql-sp", e.target.value);
      updateDescriptorBox();
    });

    document.getElementById("form-quick-log").addEventListener("reset", () => {
      setTimeout(() => {
        document.getElementById("ql-date").value = todayIso();
        populateStudentDropdown("ql-student", document.getElementById("ql-class").value);
        populateSpDropdown("ql-sp", document.getElementById("ql-chapter").value);
        updateDescriptorBox();
      }, 0);
    });

    document.getElementById("form-quick-log").addEventListener("submit", (e) => {
      e.preventDefault();
      const studentId = document.getElementById("ql-student").value;
      if (!studentId) {
        showToast("Sila pilih murid terlebih dahulu.");
        return;
      }
      const chapterId = document.getElementById("ql-chapter").value;
      const spCode = document.getElementById("ql-sp").value;
      const date = document.getElementById("ql-date").value || todayIso();
      const note = document.getElementById("ql-note").value.trim();
      const photoInput = document.getElementById("ql-photo");

      const finishSave = (photoData) => {
        const newRec = {
          id: `REC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
          studentId,
          chapterId,
          spCode,
          method: selectedQuickMethod,
          tp: selectedQuickTP,
          date,
          note,
          photoData: photoData || ""
        };
        state.records.push(newRec);
        saveLocalState();
        document.getElementById("ql-note").value = "";
        photoInput.value = "";
        renderAll();
        pushMutation("/api/data/records", "POST", { record: newRec });
        const st = getStudent(studentId);
        showToast(`Rekod TP${selectedQuickTP} bagi ${st ? st.name : "murid"} disimpan!`);
      };

      if (photoInput.files && photoInput.files[0]) {
        compressImageToDataUrl(photoInput.files[0], finishSave);
      } else {
        finishSave("");
      }
    });

    // Batch Entry
    document.getElementById("bt-class").addEventListener("change", () => {
      batchSelections = {};
      renderBatchTable();
    });
    document.getElementById("bt-chapter").addEventListener("change", (e) => {
      populateSpDropdown("bt-sp", e.target.value);
    });

    document.querySelectorAll("[data-fill-tp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.fillTp);
        const kelas = document.getElementById("bt-class").value;
        state.students
          .filter((s) => s.kelas === kelas)
          .forEach((s) => {
            if (val === 0) delete batchSelections[s.id];
            else batchSelections[s.id] = val;
          });
        renderBatchTable();
      });
    });

    document.getElementById("batch-table-body").addEventListener("click", (e) => {
      const btn = e.target.closest(".mini-tp-btn");
      if (!btn) return;
      const sid = btn.dataset.bsid;
      const tp = Number(btn.dataset.btp);
      if (batchSelections[sid] === tp) delete batchSelections[sid];
      else batchSelections[sid] = tp;
      renderBatchTable();
    });

    document.getElementById("btn-save-batch").addEventListener("click", () => {
      const entries = Object.entries(batchSelections);
      if (entries.length === 0) {
        showToast("Sila pilih TP bagi sekurang-kurangnya seorang murid terlebih dahulu.");
        return;
      }
      const chapterId = document.getElementById("bt-chapter").value;
      const spCode = document.getElementById("bt-sp").value;
      const method = document.getElementById("bt-method").value;
      const date = document.getElementById("bt-date").value || todayIso();
      const note = document.getElementById("bt-note").value.trim() || `Perekodan berkelompok (${method})`;

      const created = entries.map(([studentId, tp], idx) => ({
        id: `REC-${Date.now().toString(36).toUpperCase()}-${idx}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
        studentId,
        chapterId,
        spCode,
        method,
        tp,
        date,
        note,
        photoData: ""
      }));

      state.records.push(...created);
      batchSelections = {};
      saveLocalState();
      renderAll();
      pushMutation("/api/data/records", "POST", { records: created });
      showToast(`${created.length} rekod murid berjaya disimpan serentak!`);
    });

    // Carian & padam rekod terkini
    document.getElementById("recent-search").addEventListener("input", renderRecentRecords);
    document.getElementById("recent-records-body").addEventListener("click", (e) => {
      const del = e.target.closest(".btn-del-rec");
      if (!del) return;
      const rid = del.dataset.rid;
      state.records = state.records.filter((r) => r.id !== rid);
      saveLocalState();
      renderAll();
      pushMutation(`/api/data/records/${encodeURIComponent(rid)}`, "DELETE");
      showToast("Rekod pentaksiran telah dipadam.");
    });

    // Transit
    document.getElementById("tr-class").addEventListener("change", renderTransit);
    document.getElementById("tr-scope").addEventListener("change", renderTransit);
    document.getElementById("tr-search").addEventListener("input", renderTransit);
    document.getElementById("btn-export-transit-csv").addEventListener("click", exportTransitCsv);

    // Intervensi
    document.getElementById("int-chapter-guide").addEventListener("change", renderInterventionView);
    document.getElementById("intervention-guide-cards").addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-use-strategy");
      if (!btn) return;
      document.getElementById("int-chapter").value = btn.dataset.cid;
      document.getElementById("int-category").value = btn.dataset.cat;
      document.getElementById("int-strategy").value = btn.dataset.text;
      document.getElementById("int-strategy").focus();
      showToast("Strategi dimasukkan ke borang tindakan susulan.");
    });

    document.getElementById("form-intervention").addEventListener("submit", (e) => {
      e.preventDefault();
      const studentId = document.getElementById("int-student").value;
      if (!studentId) return;
      const newItem = {
        id: `INT-${Date.now().toString(36).toUpperCase()}`,
        studentId,
        chapterId: document.getElementById("int-chapter").value,
        category: document.getElementById("int-category").value,
        status: document.getElementById("int-status").value,
        strategy: document.getElementById("int-strategy").value.trim(),
        outcomeNote: document.getElementById("int-outcome").value.trim(),
        date: todayIso()
      };
      state.interventions.push(newItem);
      saveLocalState();
      document.getElementById("int-strategy").value = "";
      document.getElementById("int-outcome").value = "";
      renderAll();
      pushMutation("/api/data/interventions", "POST", { intervention: newItem });
      showToast("Log tindakan susulan berjaya disimpan!");
    });

    document.getElementById("intervention-log-body").addEventListener("click", (e) => {
      const cyc = e.target.closest(".btn-cycle-int");
      if (cyc) {
        const order = ["Dirancang", "Sedang Dijalankan", "Selesai"];
        const item = state.interventions.find((i) => i.id === cyc.dataset.iid);
        if (item) {
          item.status = order[(order.indexOf(item.status) + 1) % order.length];
          saveLocalState();
          renderInterventionView();
          pushMutation(`/api/data/interventions/${encodeURIComponent(item.id)}`, "PATCH", { status: item.status });
          showToast(`Status dikemas kini kepada: ${item.status}`);
        }
        return;
      }
      const del = e.target.closest(".btn-del-int");
      if (del) {
        const iid = del.dataset.iid;
        state.interventions = state.interventions.filter((i) => i.id !== iid);
        saveLocalState();
        renderInterventionView();
        pushMutation(`/api/data/interventions/${encodeURIComponent(iid)}`, "DELETE");
        showToast("Log tindakan susulan dipadam.");
      }
    });

    // Pelaporan & Pertimbangan Profesional
    document.getElementById("rep-class").addEventListener("change", renderReportView);

    document.getElementById("report-tbody").addEventListener("change", (e) => {
      const sel = e.target.closest(".rep-tp-select");
      if (sel) {
        const sid = sel.dataset.sid;
        const st = getStudent(sid);
        const summary = computeStudentSummary(sid);
        const tp = Number(sel.value);
        const nextRep = {
          tp,
          comment: generateDescriptiveComment(st, tp, summary),
          verified: true
        };
        state.finalReports[sid] = nextRep;
        saveLocalState();
        renderReportView();
        pushMutation("/api/data/reports", "POST", { finalReports: { [sid]: nextRep } });
        return;
      }
      const ta = e.target.closest(".rep-comment-input");
      if (ta) {
        const sid = ta.dataset.sid;
        const st = getStudent(sid);
        const summary = computeStudentSummary(sid);
        const cur = getEffectiveFinalReport(st, summary);
        const nextRep = {
          tp: cur.tp,
          comment: ta.value.trim(),
          verified: cur.verified
        };
        state.finalReports[sid] = nextRep;
        saveLocalState();
        pushMutation("/api/data/reports", "POST", { finalReports: { [sid]: nextRep } });
      }
    });

    document.getElementById("report-tbody").addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-toggle-verify");
      if (!btn) return;
      const sid = btn.dataset.sid;
      const st = getStudent(sid);
      const summary = computeStudentSummary(sid);
      const cur = getEffectiveFinalReport(st, summary);
      const nextRep = {
        tp: cur.tp,
        comment: cur.comment,
        verified: !cur.verified
      };
      state.finalReports[sid] = nextRep;
      saveLocalState();
      renderReportView();
      pushMutation("/api/data/reports", "POST", { finalReports: { [sid]: nextRep } });
    });

    document.getElementById("btn-auto-suggest-tp").addEventListener("click", () => {
      const kelasFilter = document.getElementById("rep-class").value || "ALL";
      const students = state.students.filter((s) => kelasFilter === "ALL" || s.kelas === kelasFilter);
      const updates = {};
      students.forEach((st) => {
        const summary = computeStudentSummary(st.id);
        const tp = summary.latestTp || summary.modeTp || 3;
        const nextRep = {
          tp,
          comment: generateDescriptiveComment(st, tp, summary),
          verified: true
        };
        state.finalReports[st.id] = nextRep;
        updates[st.id] = nextRep;
      });
      saveLocalState();
      renderReportView();
      pushMutation("/api/data/reports", "POST", { finalReports: updates });
      showToast(`TP cadangan & ulasan dijana untuk ${students.length} murid.`);
    });

    document.getElementById("btn-export-report-csv").addEventListener("click", exportReportCsv);
    document.getElementById("btn-copy-report").addEventListener("click", copyReportToClipboard);

    // Modul Urus Murid
    document.getElementById("form-add-student").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("st-name").value.trim();
      const kelas = document.getElementById("st-kelas").value.trim();
      const icMock = document.getElementById("st-ic").value.trim();
      if (!name || !kelas) return;

      const prefix = kelas.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 4) || "F4";
      const newSt = {
        id: `${prefix}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
        name,
        kelas,
        icMock
      };
      state.students.push(newSt);
      state.students.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.name.localeCompare(b.name));
      saveLocalState();
      document.getElementById("st-name").value = "";
      document.getElementById("st-ic").value = "";
      refreshDynamicSelectors();
      renderAll();
      pushMutation("/api/data/students", "POST", { student: newSt });
      showToast(`Murid "${name}" (${kelas}) berjaya ditambah!`);
    });

    document.getElementById("form-bulk-students").addEventListener("submit", (e) => {
      e.preventDefault();
      const kelas = document.getElementById("bulk-kelas").value.trim();
      const rawLines = document.getElementById("bulk-names").value.split(/\r?\n/);
      const names = rawLines.map((l) => l.trim()).filter(Boolean);
      if (!kelas || names.length === 0) return;

      const prefix = kelas.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 4) || "F4";
      const baseTs = Date.now().toString(36).slice(-3).toUpperCase();
      const added = names.map((name, idx) => ({
        id: `${prefix}-${baseTs}${String(idx + 1).padStart(2, "0")}`,
        name,
        kelas,
        icMock: ""
      }));

      state.students.push(...added);
      state.students.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.name.localeCompare(b.name));
      saveLocalState();
      document.getElementById("bulk-names").value = "";
      refreshDynamicSelectors();
      renderAll();
      pushMutation("/api/data/students", "POST", { students: added });
      showToast(`${added.length} murid kelas ${kelas} berjaya diimport!`);
    });

    document.getElementById("st-filter-class").addEventListener("change", renderStudentsView);
    document.getElementById("st-search").addEventListener("input", renderStudentsView);
    document.getElementById("students-table-body").addEventListener("click", (e) => {
      const del = e.target.closest(".btn-del-student");
      if (!del) return;
      const sid = del.dataset.sid;
      const st = getStudent(sid);
      if (!confirm(`Padam murid "${st ? st.name : sid}" bersama semua rekod pentaksirannya?`)) return;
      state.students = state.students.filter((s) => s.id !== sid);
      state.records = state.records.filter((r) => r.studentId !== sid);
      state.interventions = state.interventions.filter((i) => i.studentId !== sid);
      delete state.finalReports[sid];
      saveLocalState();
      refreshDynamicSelectors();
      renderAll();
      pushMutation(`/api/data/students/${encodeURIComponent(sid)}`, "DELETE");
      showToast("Murid dan rekod berkaitan telah dipadam.");
    });

    // Delegasi klik global
    document.body.addEventListener("click", (e) => {
      const link = e.target.closest(".student-link, .cell-click");
      if (link && link.dataset.sid) {
        e.preventDefault();
        openStudentModal(link.dataset.sid);
        return;
      }
      const planBtn = e.target.closest(".btn-plan-int");
      if (planBtn) {
        const sid = planBtn.dataset.sid;
        const cid = planBtn.dataset.cid;
        switchView("intervention");
        document.getElementById("int-chapter-guide").value = cid;
        document.getElementById("int-chapter").value = cid;
        document.getElementById("int-student").value = sid;
        document.getElementById("int-category").value = "Pemulihan";
        renderInterventionView();
        showToast("Sila pilih strategi pemulihan di atas dan simpan log tindakan susulan.");
      }
    });

    // Modal tutup
    document.getElementById("modal-close").addEventListener("click", () => {
      document.getElementById("student-modal").classList.remove("open");
    });
    document.getElementById("student-modal").addEventListener("click", (e) => {
      if (e.target.id === "student-modal") {
        document.getElementById("student-modal").classList.remove("open");
      }
    });

    // Sandar / Pulih / Reset Demo
    document.getElementById("btn-backup-json").addEventListener("click", () => {
      downloadFile(`FizikTrack_Sandaran_${todayIso()}.json`, JSON.stringify(state, null, 2), "application/json");
      showToast("Fail sandaran JSON berjaya disimpan!");
    });

    document.getElementById("btn-restore-json").addEventListener("click", () => {
      document.getElementById("input-restore-json").click();
    });

    document.getElementById("input-restore-json").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!Array.isArray(parsed.students) || !Array.isArray(parsed.records)) {
            throw new Error("Format tidak sah");
          }
          parsed.interventions = Array.isArray(parsed.interventions) ? parsed.interventions : [];
          parsed.finalReports = parsed.finalReports || {};
          saveLocalState(parsed);
          refreshDynamicSelectors();
          renderAll();
          pushMutation("/api/data/sync-all", "POST", parsed);
          showToast("Data sandaran berjaya dipulihkan!");
        } catch {
          showToast("Gagal memulihkan fail: pastikan fail ialah sandaran JSON FizikTrack.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("btn-reset-demo").addEventListener("click", () => {
      if (confirm("Tetap semula kepada data demo asal 68 murid Fizik Tingkatan 4?")) {
        const fresh = buildFreshDemoState();
        saveLocalState(fresh);
        refreshDynamicSelectors();
        renderAll();
        pushMutation("/api/data/sync-all", "POST", fresh);
        showToast("Data demo 68 murid telah ditetapkan semula.");
      }
    });
  }

  // Mula aplikasi (selamat daripada TDZ — muat storan selepas semua deklarasi siap)
  state = loadLocalState(window.location.protocol === "file:");
  offlineQueue = loadOfflineQueue();
  initControls();
  bindEvents();
  renderAll();
  initCloudConnection();
})();
