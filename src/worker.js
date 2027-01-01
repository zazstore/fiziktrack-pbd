// =============================================================================
// FizikTrack PBD — Cloudflare Worker API + D1 Cloud Sync + Auth Selamat
// =============================================================================

const COOKIE_NAME = "ft_pbd_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

const VALID_METHODS = new Set([
  "Latihan",
  "Ujian",
  "Pemerhatian",
  "Aktiviti Amali",
  "Hasil Kerja Murid"
]);

const VALID_CHAPTERS = new Set(["B1", "B2", "B3", "B4", "B5", "B6"]);
const VALID_INT_STATUS = new Set(["Dirancang", "Sedang Dijalankan", "Selesai"]);
const VALID_INT_CAT = new Set(["Pemulihan", "Pengukuhan", "Pengayaan"]);

// -----------------------------------------------------------------------------
// Utiliti Keselamatan (Web Crypto — Timing-Safe & HMAC-SHA256)
// -----------------------------------------------------------------------------
async function timingSafeCompare(provided, expected) {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(String(provided || ""))),
    crypto.subtle.digest("SHA-256", encoder.encode(String(expected || "")))
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

function toBase64Url(bytes) {
  let binary = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function getSigningKey(env) {
  const secretSource = env.SESSION_SECRET || (env.TEACHER_PIN ? `ft-session::${env.TEACHER_PIN}` : "");
  if (!secretSource) {
    throw new Error("Rahsia sesi belum dikonfigurasi.");
  }
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secretSource),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function createSessionToken(env, teacherName) {
  const payloadObj = {
    sub: teacherName || "Cikgu Farah",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    jti: crypto.randomUUID()
  };
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const key = await getSigningKey(env);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  const sigB64 = toBase64Url(sig);
  return `${payloadB64}.${sigB64}`;
}

async function verifySessionToken(env, token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  try {
    const key = await getSigningKey(env);
    const expectedSig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
    const expectedB64 = toBase64Url(expectedSig);
    const valid = await timingSafeCompare(sigB64, expectedB64);
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(request) {
  const header = request.headers.get("Cookie") || "";
  const map = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      map[k] = decodeURIComponent(v);
    }
  });
  return map;
}

function buildCookieHeader(value, maxAge, isHttps) {
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Lax"
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

// -----------------------------------------------------------------------------
// Inisialisasi Skema D1 Secara Automatik & Idempotent
// -----------------------------------------------------------------------------
async function ensureSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      kelas TEXT NOT NULL,
      ic_mock TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_students_kelas ON students (kelas)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      sp_code TEXT NOT NULL,
      method TEXT NOT NULL,
      tp INTEGER NOT NULL CHECK (tp BETWEEN 1 AND 6),
      date TEXT NOT NULL,
      note TEXT DEFAULT '',
      photo_data TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_records_student ON records (student_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_records_chapter ON records (chapter_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS interventions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      category TEXT NOT NULL,
      strategy TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL,
      outcome_note TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_interventions_student ON interventions (student_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS final_reports (
      student_id TEXT PRIMARY KEY,
      tp INTEGER NOT NULL CHECK (tp BETWEEN 1 AND 6),
      comment TEXT DEFAULT '',
      verified INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`)
  ]);
}

async function bumpVersion(db) {
  const now = new Date().toISOString();
  const ver = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  await db.batch([
    db.prepare(`INSERT INTO app_meta (key, value) VALUES ('version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(ver),
    db.prepare(`INSERT INTO app_meta (key, value) VALUES ('updated_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(now)
  ]);
  return { version: ver, updatedAt: now };
}

async function readVersion(db) {
  const res = await db.prepare(`SELECT key, value FROM app_meta WHERE key IN ('version', 'updated_at')`).all();
  const map = {};
  (res.results || []).forEach((r) => {
    map[r.key] = r.value;
  });
  return {
    version: map.version || "init",
    updatedAt: map.updated_at || null
  };
}

async function readFullState(db) {
  const [stRes, recRes, intRes, repRes, meta] = await Promise.all([
    db.prepare(`SELECT id, name, kelas, ic_mock FROM students ORDER BY kelas ASC, name ASC`).all(),
    db.prepare(`SELECT id, student_id, chapter_id, sp_code, method, tp, date, note, photo_data FROM records ORDER BY date ASC, id ASC`).all(),
    db.prepare(`SELECT id, student_id, chapter_id, category, strategy, date, status, outcome_note FROM interventions ORDER BY date ASC, id ASC`).all(),
    db.prepare(`SELECT student_id, tp, comment, verified FROM final_reports`).all(),
    readVersion(db)
  ]);

  const students = (stRes.results || []).map((r) => ({
    id: r.id,
    name: r.name,
    kelas: r.kelas,
    icMock: r.ic_mock || ""
  }));

  const records = (recRes.results || []).map((r) => ({
    id: r.id,
    studentId: r.student_id,
    chapterId: r.chapter_id,
    spCode: r.sp_code,
    method: r.method,
    tp: Number(r.tp),
    date: r.date,
    note: r.note || "",
    photoData: r.photo_data || ""
  }));

  const interventions = (intRes.results || []).map((r) => ({
    id: r.id,
    studentId: r.student_id,
    chapterId: r.chapter_id,
    category: r.category,
    strategy: r.strategy,
    date: r.date,
    status: r.status,
    outcomeNote: r.outcome_note || ""
  }));

  const finalReports = {};
  (repRes.results || []).forEach((r) => {
    finalReports[r.student_id] = {
      tp: Number(r.tp),
      comment: r.comment || "",
      verified: Boolean(r.verified)
    };
  });

  return {
    version: meta.version,
    updatedAt: meta.updatedAt,
    students,
    records,
    interventions,
    finalReports
  };
}

// -----------------------------------------------------------------------------
// Pengendali Utama Permintaan API
// -----------------------------------------------------------------------------
async function handleApi(request, env, url) {
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === "https:";
  const dbBound = Boolean(env.DB);
  const pinConfigured = Boolean(env.TEACHER_PIN && String(env.TEACHER_PIN).trim().length > 0);

  // 1. Semakan kesihatan sistem (tiada rahsia didedahkan)
  if (path === "/api/health" && method === "GET") {
    return jsonResponse({
      ok: true,
      mode: "cloudflare-workers",
      dbBound,
      pinConfigured
    });
  }

  // 2. Semak status log masuk semasa
  if (path === "/api/auth/me" && method === "GET") {
    const cookies = parseCookies(request);
    const session = pinConfigured ? await verifySessionToken(env, cookies[COOKIE_NAME]) : null;
    return jsonResponse({
      authenticated: Boolean(session),
      teacherName: session ? session.sub : null,
      dbBound,
      pinConfigured
    });
  }

  // 3. Log masuk guru menggunakan PIN rahsia (TEACHER_PIN)
  if (path === "/api/auth/login" && method === "POST") {
    if (!pinConfigured) {
      return jsonResponse(
        {
          error:
            "Secret TEACHER_PIN belum ditetapkan di Cloudflare Dashboard (Settings → Variables and Secrets). Sila tetapkan dahulu."
        },
        503
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Format permintaan JSON tidak sah." }, 400);
    }

    const providedPin = String(body.pin || "").trim();
    const teacherName = String(body.teacherName || "Cikgu Farah").trim().slice(0, 80) || "Cikgu Farah";
    const ok = await timingSafeCompare(providedPin, String(env.TEACHER_PIN).trim());

    if (!ok) {
      console.log(JSON.stringify({ event: "auth_failed", path }));
      return jsonResponse({ error: "Kod akses (PIN) guru tidak tepat. Sila cuba lagi." }, 401);
    }

    const token = await createSessionToken(env, teacherName);
    console.log(JSON.stringify({ event: "auth_success", teacherName }));
    return jsonResponse(
      { authenticated: true, teacherName },
      200,
      { "Set-Cookie": buildCookieHeader(token, SESSION_TTL_SECONDS, isHttps) }
    );
  }

  // 4. Log keluar
  if (path === "/api/auth/logout" && method === "POST") {
    return jsonResponse(
      { authenticated: false },
      200,
      { "Set-Cookie": buildCookieHeader("", 0, isHttps) }
    );
  }

  // --- Semua laluan /api/data/* memerlukan pengesahan sesi & binding D1 ---
  if (path.startsWith("/api/data")) {
    if (!dbBound) {
      return jsonResponse(
        {
          error:
            "Pangkalan data Cloudflare D1 (binding DB) belum disambungkan. Sila rujuk panduan persediaan D1."
        },
        503
      );
    }

    if (!pinConfigured) {
      return jsonResponse(
        { error: "Secret TEACHER_PIN belum ditetapkan di Cloudflare Dashboard." },
        503
      );
    }

    const cookies = parseCookies(request);
    const session = await verifySessionToken(env, cookies[COOKIE_NAME]);
    if (!session) {
      return jsonResponse({ error: "Sesi tamat atau belum log masuk." }, 401);
    }

    await ensureSchema(env.DB);
    const now = new Date().toISOString();

    // GET /api/data/version — semak versi pantas untuk auto-refresh lintas peranti
    if (path === "/api/data/version" && method === "GET") {
      const meta = await readVersion(env.DB);
      return jsonResponse(meta);
    }

    // GET /api/data/state — ambil keseluruhan state terkini daripada D1
    if (path === "/api/data/state" && method === "GET") {
      const fullState = await readFullState(env.DB);
      return jsonResponse(fullState);
    }

    // POST /api/data/records — tambah 1 atau banyak rekod pentaksiran
    if (path === "/api/data/records" && method === "POST") {
      const body = await request.json();
      const items = Array.isArray(body.records) ? body.records : body.record ? [body.record] : [];
      if (items.length === 0) return jsonResponse({ error: "Tiada rekod dihantar." }, 400);

      const stmts = [];
      for (const r of items) {
        const tp = Number(r.tp);
        if (!r.studentId || !VALID_CHAPTERS.has(r.chapterId) || !VALID_METHODS.has(r.method) || !(tp >= 1 && tp <= 6)) {
          return jsonResponse({ error: "Data rekod pentaksiran tidak sah." }, 400);
        }
        const id = String(r.id || `REC-${crypto.randomUUID().slice(0, 12).toUpperCase()}`);
        stmts.push(
          env.DB.prepare(
            `INSERT INTO records (id, student_id, chapter_id, sp_code, method, tp, date, note, photo_data, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               student_id = excluded.student_id,
               chapter_id = excluded.chapter_id,
               sp_code = excluded.sp_code,
               method = excluded.method,
               tp = excluded.tp,
               date = excluded.date,
               note = excluded.note,
               photo_data = excluded.photo_data,
               updated_at = excluded.updated_at`
          ).bind(
            id,
            String(r.studentId),
            String(r.chapterId),
            String(r.spCode || ""),
            String(r.method),
            tp,
            String(r.date || now.slice(0, 10)),
            String(r.note || "").slice(0, 1000),
            String(r.photoData || "").slice(0, 350000),
            now
          )
        );
      }

      await env.DB.batch(stmts);
      const meta = await bumpVersion(env.DB);
      console.log(JSON.stringify({ event: "records_saved", count: stmts.length }));
      return jsonResponse({ ok: true, count: stmts.length, ...meta });
    }

    // DELETE /api/data/records/:id
    if (path.startsWith("/api/data/records/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/data/records/".length));
      await env.DB.prepare(`DELETE FROM records WHERE id = ?`).bind(id).run();
      const meta = await bumpVersion(env.DB);
      return jsonResponse({ ok: true, ...meta });
    }

    // POST /api/data/students — tambah/kemas kini 1 atau banyak murid
    if (path === "/api/data/students" && method === "POST") {
      const body = await request.json();
      const items = Array.isArray(body.students) ? body.students : body.student ? [body.student] : [];
      if (items.length === 0) return jsonResponse({ error: "Tiada data murid dihantar." }, 400);

      const stmts = [];
      for (const s of items) {
        const name = String(s.name || "").trim();
        const kelas = String(s.kelas || "").trim();
        if (!name || !kelas) {
          return jsonResponse({ error: "Nama dan kelas murid wajib diisi." }, 400);
        }
        const id = String(s.id || `MURID-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
        stmts.push(
          env.DB.prepare(
            `INSERT INTO students (id, name, kelas, ic_mock, updated_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               name = excluded.name,
               kelas = excluded.kelas,
               ic_mock = excluded.ic_mock,
               updated_at = excluded.updated_at`
          ).bind(id, name.slice(0, 120), kelas.slice(0, 40), String(s.icMock || "").slice(0, 40), now)
        );
      }

      await env.DB.batch(stmts);
      const meta = await bumpVersion(env.DB);
      console.log(JSON.stringify({ event: "students_saved", count: stmts.length }));
      return jsonResponse({ ok: true, count: stmts.length, ...meta });
    }

    // DELETE /api/data/students/:id
    if (path.startsWith("/api/data/students/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/data/students/".length));
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM students WHERE id = ?`).bind(id),
        env.DB.prepare(`DELETE FROM records WHERE student_id = ?`).bind(id),
        env.DB.prepare(`DELETE FROM interventions WHERE student_id = ?`).bind(id),
        env.DB.prepare(`DELETE FROM final_reports WHERE student_id = ?`).bind(id)
      ]);
      const meta = await bumpVersion(env.DB);
      return jsonResponse({ ok: true, ...meta });
    }

    // POST /api/data/interventions — tambah tindakan susulan
    if (path === "/api/data/interventions" && method === "POST") {
      const body = await request.json();
      const item = body.intervention || body;
      const category = VALID_INT_CAT.has(item.category) ? item.category : "Pemulihan";
      const status = VALID_INT_STATUS.has(item.status) ? item.status : "Dirancang";
      if (!item.studentId || !VALID_CHAPTERS.has(item.chapterId) || !String(item.strategy || "").trim()) {
        return jsonResponse({ error: "Maklumat tindakan susulan tidak lengkap." }, 400);
      }
      const id = String(item.id || `INT-${crypto.randomUUID().slice(0, 10).toUpperCase()}`);
      await env.DB.prepare(
        `INSERT INTO interventions (id, student_id, chapter_id, category, strategy, date, status, outcome_note, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           category = excluded.category,
           strategy = excluded.strategy,
           status = excluded.status,
           outcome_note = excluded.outcome_note,
           updated_at = excluded.updated_at`
      )
        .bind(
          id,
          String(item.studentId),
          String(item.chapterId),
          category,
          String(item.strategy).trim().slice(0, 1000),
          String(item.date || now.slice(0, 10)),
          status,
          String(item.outcomeNote || "").slice(0, 1000),
          now
        )
        .run();
      const meta = await bumpVersion(env.DB);
      return jsonResponse({ ok: true, id, ...meta });
    }

    // PATCH /api/data/interventions/:id — tukar status
    if (path.startsWith("/api/data/interventions/") && method === "PATCH") {
      const id = decodeURIComponent(path.slice("/api/data/interventions/".length));
      const body = await request.json();
      if (!VALID_INT_STATUS.has(body.status)) {
        return jsonResponse({ error: "Status tindakan susulan tidak sah." }, 400);
      }
      await env.DB.prepare(`UPDATE interventions SET status = ?, updated_at = ? WHERE id = ?`)
        .bind(body.status, now, id)
        .run();
      const meta = await bumpVersion(env.DB);
      return jsonResponse({ ok: true, ...meta });
    }

    // DELETE /api/data/interventions/:id
    if (path.startsWith("/api/data/interventions/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/data/interventions/".length));
      await env.DB.prepare(`DELETE FROM interventions WHERE id = ?`).bind(id).run();
      const meta = await bumpVersion(env.DB);
      return jsonResponse({ ok: true, ...meta });
    }

    // POST /api/data/reports — simpan 1 atau banyak pengesahan pelaporan guru
    if (path === "/api/data/reports" && method === "POST") {
      const body = await request.json();
      const entries = body.finalReports || {};
      const stmts = [];
      for (const [studentId, rep] of Object.entries(entries)) {
        const tp = Number(rep.tp);
        if (!(tp >= 1 && tp <= 6)) continue;
        stmts.push(
          env.DB.prepare(
            `INSERT INTO final_reports (student_id, tp, comment, verified, updated_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(student_id) DO UPDATE SET
               tp = excluded.tp,
               comment = excluded.comment,
               verified = excluded.verified,
               updated_at = excluded.updated_at`
          ).bind(studentId, tp, String(rep.comment || "").slice(0, 1000), rep.verified ? 1 : 0, now)
        );
      }
      if (stmts.length > 0) {
        await env.DB.batch(stmts);
      }
      const meta = await bumpVersion(env.DB);
      return jsonResponse({ ok: true, count: stmts.length, ...meta });
    }

    // POST /api/data/sync-all — gantikan / muat naik penuh (Seed Demo / Pulih JSON)
    if (path === "/api/data/sync-all" && method === "POST") {
      const body = await request.json();
      const students = Array.isArray(body.students) ? body.students : [];
      const records = Array.isArray(body.records) ? body.records : [];
      const interventions = Array.isArray(body.interventions) ? body.interventions : [];
      const finalReports = body.finalReports || {};

      // Kosongkan jadual dahulu secara atomik
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM records`),
        env.DB.prepare(`DELETE FROM interventions`),
        env.DB.prepare(`DELETE FROM final_reports`),
        env.DB.prepare(`DELETE FROM students`)
      ]);

      // Masukkan secara berperingkat (chunk 80 kenyataan setiap batch agar selamat dengan had D1)
      const allStmts = [];
      for (const s of students) {
        allStmts.push(
          env.DB.prepare(`INSERT INTO students (id, name, kelas, ic_mock, updated_at) VALUES (?, ?, ?, ?, ?)`).bind(
            String(s.id),
            String(s.name),
            String(s.kelas),
            String(s.icMock || ""),
            now
          )
        );
      }
      for (const r of records) {
        allStmts.push(
          env.DB.prepare(
            `INSERT INTO records (id, student_id, chapter_id, sp_code, method, tp, date, note, photo_data, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            String(r.id),
            String(r.studentId),
            String(r.chapterId),
            String(r.spCode || ""),
            String(r.method),
            Number(r.tp),
            String(r.date || now.slice(0, 10)),
            String(r.note || ""),
            String(r.photoData || ""),
            now
          )
        );
      }
      for (const i of interventions) {
        allStmts.push(
          env.DB.prepare(
            `INSERT INTO interventions (id, student_id, chapter_id, category, strategy, date, status, outcome_note, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            String(i.id),
            String(i.studentId),
            String(i.chapterId),
            String(i.category || "Pemulihan"),
            String(i.strategy || ""),
            String(i.date || now.slice(0, 10)),
            String(i.status || "Dirancang"),
            String(i.outcomeNote || ""),
            now
          )
        );
      }
      for (const [studentId, rep] of Object.entries(finalReports)) {
        allStmts.push(
          env.DB.prepare(
            `INSERT INTO final_reports (student_id, tp, comment, verified, updated_at) VALUES (?, ?, ?, ?, ?)`
          ).bind(studentId, Number(rep.tp), String(rep.comment || ""), rep.verified ? 1 : 0, now)
        );
      }

      const CHUNK_SIZE = 80;
      for (let i = 0; i < allStmts.length; i += CHUNK_SIZE) {
        await env.DB.batch(allStmts.slice(i, i + CHUNK_SIZE));
      }

      const meta = await bumpVersion(env.DB);
      console.log(
        JSON.stringify({
          event: "sync_all_complete",
          students: students.length,
          records: records.length,
          interventions: interventions.length
        })
      );
      return jsonResponse({ ok: true, ...meta });
    }
  }

  return jsonResponse({ error: "Laluan API tidak ditemui." }, 404);
}

// -----------------------------------------------------------------------------
// Entrypoint Cloudflare Worker
// -----------------------------------------------------------------------------
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) {
        return await handleApi(request, env, url);
      }
      // Hidangkan aset statik aplikasi web FizikTrack PBD
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }
      return new Response("FizikTrack PBD Worker aktif.", { status: 200 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "unhandled_error", path: url.pathname, error: message }));
      return jsonResponse({ error: "Ralat pelayan dalaman. Sila cuba lagi sebentar." }, 500);
    }
  }
};
