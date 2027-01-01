// =============================================================================
// FizikTrack PBD — Cloudflare Worker API (Multi-User / Berbilang Guru + D1 Sync)
// Setiap guru mempunyai akaun & ruang data kelas/murid yang terasing sepenuhnya.
// =============================================================================

const COOKIE_NAME = "ft_pbd_session_v2";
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
// Utiliti Keselamatan (Web Crypto — PBKDF2-SHA256, Timing-Safe, HMAC-SHA256)
// -----------------------------------------------------------------------------
async function timingSafeCompare(provided, expected) {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(String(provided || ""))),
    crypto.subtle.digest("SHA-256", encoder.encode(String(expected || "")))
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

function bytesToHex(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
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

async function hashPassword(password, saltHex) {
  const saltBytes = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(password)),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return {
    salt: bytesToHex(saltBytes),
    hash: bytesToHex(bits)
  };
}

async function getSigningKey(env) {
  const secretSource = env.SESSION_SECRET || (env.TEACHER_PIN ? `ft-session::${env.TEACHER_PIN}` : "");
  if (!secretSource) {
    throw new Error("Rahsia sesi belum dikonfigurasi.");
  }
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretSource),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function createSessionToken(env, user) {
  const payloadObj = {
    uid: user.id,
    username: user.username,
    name: user.display_name,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    jti: crypto.randomUUID()
  };
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const key = await getSigningKey(env);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(sig)}`;
}

async function verifySessionToken(env, token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  try {
    const key = await getSigningKey(env);
    const expectedSig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
    const valid = await timingSafeCompare(sigB64, toBase64Url(expectedSig));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (!payload.uid || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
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

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

// -----------------------------------------------------------------------------
// Inisialisasi Skema Multi-User D1 Secara Automatik
// -----------------------------------------------------------------------------
async function ensureSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS user_students (
      user_id TEXT NOT NULL,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      kelas TEXT NOT NULL,
      ic_mock TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, id)
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_ustudents_user_kelas ON user_students (user_id, kelas)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS user_records (
      user_id TEXT NOT NULL,
      id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      sp_code TEXT NOT NULL,
      method TEXT NOT NULL,
      tp INTEGER NOT NULL CHECK (tp BETWEEN 1 AND 6),
      date TEXT NOT NULL,
      note TEXT DEFAULT '',
      photo_data TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, id)
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_urecords_user_student ON user_records (user_id, student_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_urecords_user_chapter ON user_records (user_id, chapter_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS user_interventions (
      user_id TEXT NOT NULL,
      id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      category TEXT NOT NULL,
      strategy TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL,
      outcome_note TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, id)
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_uinterventions_user ON user_interventions (user_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS user_final_reports (
      user_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      tp INTEGER NOT NULL CHECK (tp BETWEEN 1 AND 6),
      comment TEXT DEFAULT '',
      verified INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, student_id)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS user_meta (
      user_id TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      PRIMARY KEY (user_id, key)
    )`)
  ]);
}

async function bumpUserVersion(db, userId) {
  const now = new Date().toISOString();
  const ver = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  await db.batch([
    db.prepare(
      `INSERT INTO user_meta (user_id, key, value) VALUES (?, 'version', ?)
       ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value`
    ).bind(userId, ver),
    db.prepare(
      `INSERT INTO user_meta (user_id, key, value) VALUES (?, 'updated_at', ?)
       ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value`
    ).bind(userId, now)
  ]);
  return { version: ver, updatedAt: now };
}

async function readUserVersion(db, userId) {
  const res = await db
    .prepare(`SELECT key, value FROM user_meta WHERE user_id = ? AND key IN ('version', 'updated_at')`)
    .bind(userId)
    .all();
  const map = {};
  (res.results || []).forEach((r) => {
    map[r.key] = r.value;
  });
  return {
    version: map.version || "init",
    updatedAt: map.updated_at || null
  };
}

async function readUserState(db, userId) {
  const [stRes, recRes, intRes, repRes, meta] = await Promise.all([
    db.prepare(`SELECT id, name, kelas, ic_mock FROM user_students WHERE user_id = ? ORDER BY kelas ASC, name ASC`).bind(userId).all(),
    db.prepare(`SELECT id, student_id, chapter_id, sp_code, method, tp, date, note, photo_data FROM user_records WHERE user_id = ? ORDER BY date ASC, id ASC`).bind(userId).all(),
    db.prepare(`SELECT id, student_id, chapter_id, category, strategy, date, status, outcome_note FROM user_interventions WHERE user_id = ? ORDER BY date ASC, id ASC`).bind(userId).all(),
    db.prepare(`SELECT student_id, tp, comment, verified FROM user_final_reports WHERE user_id = ?`).bind(userId).all(),
    readUserVersion(db, userId)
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

  // 1. Semakan kesihatan sistem
  if (path === "/api/health" && method === "GET") {
    return jsonResponse({ ok: true, mode: "cloudflare-workers-multiuser", dbBound, pinConfigured });
  }

  // 2. Semak status log masuk semasa
  if (path === "/api/auth/me" && method === "GET") {
    const cookies = parseCookies(request);
    const session = pinConfigured ? await verifySessionToken(env, cookies[COOKIE_NAME]) : null;
    let totalUsers = 0;
    if (dbBound) {
      await ensureSchema(env.DB);
      const cntRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first();
      totalUsers = Number(cntRow ? cntRow.cnt : 0);
    }
    return jsonResponse({
      authenticated: Boolean(session),
      user: session ? { id: session.uid, username: session.username, displayName: session.name } : null,
      teacherName: session ? session.name : null,
      dbBound,
      pinConfigured,
      totalUsers
    });
  }

  // 3. Daftar akaun guru baharu (memerlukan Kod Sekolah = TEACHER_PIN)
  if (path === "/api/auth/register" && method === "POST") {
    if (!dbBound) return jsonResponse({ error: "Pangkalan data Cloudflare D1 (DB) belum disambungkan." }, 503);
    if (!pinConfigured) return jsonResponse({ error: "Secret TEACHER_PIN belum ditetapkan di Cloudflare Dashboard." }, 503);

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Format permintaan tidak sah." }, 400);
    }

    const displayName = String(body.displayName || "").trim().slice(0, 80);
    const username = normalizeUsername(body.username);
    const password = String(body.password || "");
    const schoolCode = String(body.schoolCode || "").trim();

    if (!displayName || displayName.length < 2) {
      return jsonResponse({ error: "Sila masukkan Nama Guru (sekurang-kurangnya 2 aksara)." }, 400);
    }
    if (!username || username.length < 3 || username.length > 32) {
      return jsonResponse({ error: "Username mestilah 3–32 aksara (huruf/nombor sahaja, tanpa ruang)." }, 400);
    }
    if (password.length < 4) {
      return jsonResponse({ error: "Kata laluan mestilah sekurang-kurangnya 4 aksara." }, 400);
    }

    const codeValid = await timingSafeCompare(schoolCode, String(env.TEACHER_PIN).trim());
    if (!codeValid) {
      return jsonResponse({ error: "Kod Akses Sekolah (TEACHER_PIN) tidak tepat. Sila semak dengan pentadbir/kumpulan anda." }, 401);
    }

    await ensureSchema(env.DB);
    const existing = await env.DB.prepare(`SELECT id FROM users WHERE username = ?`).bind(username).first();
    if (existing) {
      return jsonResponse({ error: `Username "${username}" sudah digunakan. Sila pilih username lain atau terus Log Masuk.` }, 409);
    }

    const userId = `USR-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
    const { salt, hash } = await hashPassword(password);
    const now = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO users (id, username, display_name, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(userId, username, displayName, hash, salt, now)
      .run();

    const user = { id: userId, username, display_name: displayName };
    const token = await createSessionToken(env, user);
    console.log(JSON.stringify({ event: "user_registered", userId, username }));

    return jsonResponse(
      { authenticated: true, user: { id: userId, username, displayName }, teacherName: displayName },
      201,
      { "Set-Cookie": buildCookieHeader(token, SESSION_TTL_SECONDS, isHttps) }
    );
  }

  // 4. Log masuk guru menggunakan Username + Kata Laluan peribadi
  if (path === "/api/auth/login" && method === "POST") {
    if (!dbBound) return jsonResponse({ error: "Pangkalan data Cloudflare D1 (DB) belum disambungkan." }, 503);
    if (!pinConfigured) return jsonResponse({ error: "Secret TEACHER_PIN belum ditetapkan di Cloudflare Dashboard." }, 503);

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Format permintaan tidak sah." }, 400);
    }

    const username = normalizeUsername(body.username);
    const password = String(body.password || "");
    if (!username || !password) {
      return jsonResponse({ error: "Sila masukkan Username dan Kata Laluan anda." }, 400);
    }

    await ensureSchema(env.DB);
    const userRow = await env.DB.prepare(
      `SELECT id, username, display_name, password_hash, salt FROM users WHERE username = ?`
    )
      .bind(username)
      .first();

    if (!userRow) {
      return jsonResponse({ error: "Username tidak ditemui. Jika anda pengguna baharu, klik tab 'Daftar Guru Baharu'." }, 401);
    }

    const computed = await hashPassword(password, userRow.salt);
    const valid = await timingSafeCompare(computed.hash, userRow.password_hash);
    if (!valid) {
      console.log(JSON.stringify({ event: "login_failed", username }));
      return jsonResponse({ error: "Kata laluan tidak tepat. Sila cuba lagi." }, 401);
    }

    const token = await createSessionToken(env, userRow);
    console.log(JSON.stringify({ event: "login_success", userId: userRow.id, username }));
    return jsonResponse(
      {
        authenticated: true,
        user: { id: userRow.id, username: userRow.username, displayName: userRow.display_name },
        teacherName: userRow.display_name
      },
      200,
      { "Set-Cookie": buildCookieHeader(token, SESSION_TTL_SECONDS, isHttps) }
    );
  }

  // 5. Log keluar
  if (path === "/api/auth/logout" && method === "POST") {
    return jsonResponse(
      { authenticated: false },
      200,
      { "Set-Cookie": buildCookieHeader("", 0, isHttps) }
    );
  }

  // 5b. Semak senarai username berdaftar (Lupa Username — memerlukan Kod Akses Sekolah)
  if (path === "/api/auth/lookup-users" && method === "POST") {
    if (!dbBound || !pinConfigured) {
      return jsonResponse({ error: "Konfigurasi Cloud D1 atau TEACHER_PIN belum lengkap." }, 503);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Format permintaan tidak sah." }, 400);
    }
    const schoolCode = String(body.schoolCode || "").trim();
    const validCode = await timingSafeCompare(schoolCode, String(env.TEACHER_PIN).trim());
    if (!validCode) {
      return jsonResponse({ error: "Kod Akses Sekolah tidak tepat." }, 401);
    }
    await ensureSchema(env.DB);
    const res = await env.DB.prepare(
      `SELECT username, display_name, created_at FROM users ORDER BY display_name ASC`
    ).all();
    const users = (res.results || []).map((u) => ({
      username: u.username,
      displayName: u.display_name,
      createdAt: u.created_at
    }));
    console.log(JSON.stringify({ event: "users_lookup", count: users.length }));
    return jsonResponse({ ok: true, users });
  }

  // 5c. Tetap semula kata laluan guru (Lupa Kata Laluan — memerlukan Kod Akses Sekolah)
  if (path === "/api/auth/reset-password" && method === "POST") {
    if (!dbBound || !pinConfigured) {
      return jsonResponse({ error: "Konfigurasi Cloud D1 atau TEACHER_PIN belum lengkap." }, 503);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Format permintaan tidak sah." }, 400);
    }
    const username = normalizeUsername(body.username);
    const newPassword = String(body.newPassword || "");
    const schoolCode = String(body.schoolCode || "").trim();

    if (!username) return jsonResponse({ error: "Sila masukkan Username akaun anda." }, 400);
    if (newPassword.length < 4) return jsonResponse({ error: "Kata laluan baharu mestilah sekurang-kurangnya 4 aksara." }, 400);

    const validCode = await timingSafeCompare(schoolCode, String(env.TEACHER_PIN).trim());
    if (!validCode) {
      return jsonResponse({ error: "Kod Akses Sekolah tidak tepat. Sila rujuk pentadbir/ketua panitia." }, 401);
    }

    await ensureSchema(env.DB);
    const userRow = await env.DB.prepare(`SELECT id, username, display_name FROM users WHERE username = ?`)
      .bind(username)
      .first();
    if (!userRow) {
      return jsonResponse({ error: `Username "${username}" tidak ditemui dalam sistem.` }, 404);
    }

    const { salt, hash } = await hashPassword(newPassword);
    await env.DB.prepare(`UPDATE users SET password_hash = ?, salt = ? WHERE id = ?`)
      .bind(hash, salt, userRow.id)
      .run();

    console.log(JSON.stringify({ event: "password_reset", userId: userRow.id, username }));
    return jsonResponse({
      ok: true,
      message: `Kata laluan bagi ${userRow.display_name} (@${userRow.username}) berjaya ditetapkan semula! Semua rekod murid anda kekal selamat.`
    });
  }

  // --- Semua laluan /api/data/* diasingkan sepenuhnya mengikut session.uid ---
  if (path.startsWith("/api/data")) {
    if (!dbBound || !pinConfigured) {
      return jsonResponse({ error: "Konfigurasi Cloud D1 atau Secret belum lengkap." }, 503);
    }

    const cookies = parseCookies(request);
    const session = await verifySessionToken(env, cookies[COOKIE_NAME]);
    if (!session) {
      return jsonResponse({ error: "Sesi tamat atau belum log masuk." }, 401);
    }

    const userId = session.uid;
    await ensureSchema(env.DB);
    const now = new Date().toISOString();

    // GET /api/data/version
    if (path === "/api/data/version" && method === "GET") {
      const meta = await readUserVersion(env.DB, userId);
      return jsonResponse(meta);
    }

    // GET /api/data/state
    if (path === "/api/data/state" && method === "GET") {
      const fullState = await readUserState(env.DB, userId);
      return jsonResponse(fullState);
    }

    // POST /api/data/records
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
            `INSERT INTO user_records (user_id, id, student_id, chapter_id, sp_code, method, tp, date, note, photo_data, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(user_id, id) DO UPDATE SET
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
            userId,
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
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, count: stmts.length, ...meta });
    }

    // DELETE /api/data/records/:id
    if (path.startsWith("/api/data/records/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/data/records/".length));
      await env.DB.prepare(`DELETE FROM user_records WHERE user_id = ? AND id = ?`).bind(userId, id).run();
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, ...meta });
    }

    // POST /api/data/students
    if (path === "/api/data/students" && method === "POST") {
      const body = await request.json();
      const items = Array.isArray(body.students) ? body.students : body.student ? [body.student] : [];
      if (items.length === 0) return jsonResponse({ error: "Tiada data murid dihantar." }, 400);

      const stmts = [];
      for (const s of items) {
        const name = String(s.name || "").trim();
        const kelas = String(s.kelas || "").trim();
        if (!name || !kelas) return jsonResponse({ error: "Nama dan kelas murid wajib diisi." }, 400);
        const id = String(s.id || `MURID-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
        stmts.push(
          env.DB.prepare(
            `INSERT INTO user_students (user_id, id, name, kelas, ic_mock, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(user_id, id) DO UPDATE SET
               name = excluded.name,
               kelas = excluded.kelas,
               ic_mock = excluded.ic_mock,
               updated_at = excluded.updated_at`
          ).bind(userId, id, name.slice(0, 120), kelas.slice(0, 40), String(s.icMock || "").slice(0, 40), now)
        );
      }

      await env.DB.batch(stmts);
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, count: stmts.length, ...meta });
    }

    // DELETE /api/data/students/:id
    if (path.startsWith("/api/data/students/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/data/students/".length));
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM user_students WHERE user_id = ? AND id = ?`).bind(userId, id),
        env.DB.prepare(`DELETE FROM user_records WHERE user_id = ? AND student_id = ?`).bind(userId, id),
        env.DB.prepare(`DELETE FROM user_interventions WHERE user_id = ? AND student_id = ?`).bind(userId, id),
        env.DB.prepare(`DELETE FROM user_final_reports WHERE user_id = ? AND student_id = ?`).bind(userId, id)
      ]);
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, ...meta });
    }

    // POST /api/data/interventions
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
        `INSERT INTO user_interventions (user_id, id, student_id, chapter_id, category, strategy, date, status, outcome_note, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           category = excluded.category,
           strategy = excluded.strategy,
           status = excluded.status,
           outcome_note = excluded.outcome_note,
           updated_at = excluded.updated_at`
      )
        .bind(
          userId,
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
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, id, ...meta });
    }

    // PATCH /api/data/interventions/:id
    if (path.startsWith("/api/data/interventions/") && method === "PATCH") {
      const id = decodeURIComponent(path.slice("/api/data/interventions/".length));
      const body = await request.json();
      if (!VALID_INT_STATUS.has(body.status)) {
        return jsonResponse({ error: "Status tindakan susulan tidak sah." }, 400);
      }
      await env.DB.prepare(`UPDATE user_interventions SET status = ?, updated_at = ? WHERE user_id = ? AND id = ?`)
        .bind(body.status, now, userId, id)
        .run();
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, ...meta });
    }

    // DELETE /api/data/interventions/:id
    if (path.startsWith("/api/data/interventions/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/data/interventions/".length));
      await env.DB.prepare(`DELETE FROM user_interventions WHERE user_id = ? AND id = ?`).bind(userId, id).run();
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, ...meta });
    }

    // POST /api/data/reports
    if (path === "/api/data/reports" && method === "POST") {
      const body = await request.json();
      const entries = body.finalReports || {};
      const stmts = [];
      for (const [studentId, rep] of Object.entries(entries)) {
        const tp = Number(rep.tp);
        if (!(tp >= 1 && tp <= 6)) continue;
        stmts.push(
          env.DB.prepare(
            `INSERT INTO user_final_reports (user_id, student_id, tp, comment, verified, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(user_id, student_id) DO UPDATE SET
               tp = excluded.tp,
               comment = excluded.comment,
               verified = excluded.verified,
               updated_at = excluded.updated_at`
          ).bind(userId, studentId, tp, String(rep.comment || "").slice(0, 1000), rep.verified ? 1 : 0, now)
        );
      }
      if (stmts.length > 0) {
        await env.DB.batch(stmts);
      }
      const meta = await bumpUserVersion(env.DB, userId);
      return jsonResponse({ ok: true, count: stmts.length, ...meta });
    }

    // POST /api/data/sync-all — hanya menggantikan data milik userId ini sahaja!
    if (path === "/api/data/sync-all" && method === "POST") {
      const body = await request.json();
      const students = Array.isArray(body.students) ? body.students : [];
      const records = Array.isArray(body.records) ? body.records : [];
      const interventions = Array.isArray(body.interventions) ? body.interventions : [];
      const finalReports = body.finalReports || {};

      await env.DB.batch([
        env.DB.prepare(`DELETE FROM user_records WHERE user_id = ?`).bind(userId),
        env.DB.prepare(`DELETE FROM user_interventions WHERE user_id = ?`).bind(userId),
        env.DB.prepare(`DELETE FROM user_final_reports WHERE user_id = ?`).bind(userId),
        env.DB.prepare(`DELETE FROM user_students WHERE user_id = ?`).bind(userId)
      ]);

      const allStmts = [];
      for (const s of students) {
        allStmts.push(
          env.DB.prepare(
            `INSERT INTO user_students (user_id, id, name, kelas, ic_mock, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
          ).bind(userId, String(s.id), String(s.name), String(s.kelas), String(s.icMock || ""), now)
        );
      }
      for (const r of records) {
        allStmts.push(
          env.DB.prepare(
            `INSERT INTO user_records (user_id, id, student_id, chapter_id, sp_code, method, tp, date, note, photo_data, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            userId,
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
            `INSERT INTO user_interventions (user_id, id, student_id, chapter_id, category, strategy, date, status, outcome_note, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            userId,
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
            `INSERT INTO user_final_reports (user_id, student_id, tp, comment, verified, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
          ).bind(userId, studentId, Number(rep.tp), String(rep.comment || ""), rep.verified ? 1 : 0, now)
        );
      }

      const CHUNK_SIZE = 80;
      for (let i = 0; i < allStmts.length; i += CHUNK_SIZE) {
        await env.DB.batch(allStmts.slice(i, i + CHUNK_SIZE));
      }

      const meta = await bumpUserVersion(env.DB, userId);
      console.log(JSON.stringify({ event: "user_sync_all", userId, students: students.length, records: records.length }));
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
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }
      return new Response("FizikTrack PBD Multi-User Worker aktif.", { status: 200 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "unhandled_error", path: url.pathname, error: message }));
      return jsonResponse({ error: "Ralat pelayan dalaman. Sila cuba lagi sebentar." }, 500);
    }
  }
};
