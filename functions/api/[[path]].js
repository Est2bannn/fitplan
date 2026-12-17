// FitPlan : API des comptes (Cloudflare Pages Function + D1). Aucune dépendance.
const ITER = 100000, SESSION_DAYS = 90, MAX_BODY = 1000000, MAX_DOC = 900000, MAX_PROFILE = 20000;
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const ERR = (code, s = 400) => J({ error: code }, s);

async function pbkdf2(pw, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, key, 256));
}
async function sha(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const normEmail = e => String(e || '').trim().toLowerCase();
const okEmail = e => e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

async function newSession(db, uid) {
  const tok = rnd(32);
  await db.prepare('INSERT INTO sessions (th,uid,exp) VALUES (?,?,?)').bind(await sha(tok), uid, Date.now() + SESSION_DAYS * 864e5).run();
  return tok;
}
async function auth(db, request) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') || '');
  if (!m) return null;
  const r = await db.prepare('SELECT uid,exp FROM sessions WHERE th=?').bind(await sha(m[1])).first();
  if (!r || r.exp < Date.now()) return null;
  return r.uid;
}
async function tooMany(db, k) {
  const r = await db.prepare('SELECT n,ts FROM attempts WHERE k=?').bind(k).first();
  return !!r && r.n >= 8 && Date.now() - r.ts < 15 * 60000;
}
async function fail(db, k) {
  const r = await db.prepare('SELECT n,ts FROM attempts WHERE k=?').bind(k).first(), now = Date.now();
  const n = r && now - r.ts < 15 * 60000 ? r.n + 1 : 1;
  await db.prepare('INSERT INTO attempts (k,n,ts) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, ts=excluded.ts').bind(k, n, now).run();
}
async function fail3(db, k) {
  const r = await db.prepare('SELECT n,ts FROM attempts WHERE k=?').bind(k).first(), now = Date.now();
  const inWin = r && now - r.ts < 3600000;
  await db.prepare('INSERT INTO attempts (k,n,ts) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, ts=excluded.ts').bind(k, inWin ? r.n + 1 : 1, inWin ? r.ts : now).run();
}
const clear = (db, k) => db.prepare('DELETE FROM attempts WHERE k=?').bind(k).run();

const PKEYS = ['n', 'ln', 'g', 'lv', 'st', 'n7', 'v7', 'tot', 'p', 't', 'hidden'];
function cleanProfile(o) {
  const out = {};
  if (!o || typeof o !== 'object') return null;
  for (const k of PKEYS) if (o[k] !== undefined && o[k] !== null) {
    const v = o[k];
    if (typeof v === 'string') out[k] = v.slice(0, k === 'p' ? 12000 : 60);
    else if (typeof v === 'number' && isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
  }
  return out;
}

export async function onRequest({ request, env }) {
  const db = env.DB;
  if (!db) return ERR('NO_DB', 500);
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const method = request.method;
  if (path === 'ping') return J({ ok: 1 });
  if (method !== 'GET' && method !== 'DELETE') {
    if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return ERR('TOO_BIG', 413);
  }
  let body = null;
  if (method === 'POST' || method === 'PUT') {
    try { const t = await request.text(); if (t.length > MAX_BODY) return ERR('TOO_BIG', 413); body = JSON.parse(t || '{}'); } catch (e) { return ERR('BAD_JSON'); }
  }

  try {
    // ---------- sans connexion ----------
    if (path === 'signup' && method === 'POST') {
      const email = normEmail(body.email), pw = String(body.password || '');
      if (!okEmail(email)) return ERR('INVALID_EMAIL');
      if (pw.length < 6 || pw.length > 200) return ERR('WEAK_PASSWORD');
      if (await db.prepare('SELECT 1 FROM users WHERE email=?').bind(email).first()) return ERR('EMAIL_EXISTS', 409);
      const uid = rnd(12), salt = rnd(16);
      const hash = await pbkdf2(pw, salt);
      try { await db.prepare('INSERT INTO users (id,email,salt,hash,rsalt,rhash,created) VALUES (?,?,?,?,?,?,?)').bind(uid, email, salt, hash, '', '', Date.now()).run(); }
      catch (e) { return ERR('EMAIL_EXISTS', 409); }
      return J({ uid, tok: await newSession(db, uid) });
    }
    if (path === 'login' && method === 'POST') {
      const email = normEmail(body.email), pw = String(body.password || ''), k = 'l:' + email;
      if (await tooMany(db, k)) return ERR('TOO_MANY', 429);
      const u = await db.prepare('SELECT id,salt,hash FROM users WHERE email=?').bind(email).first();
      const calc = await pbkdf2(pw.slice(0, 200), u ? u.salt : '00'.repeat(16));
      if (!u || !same(calc, u.hash)) { await fail(db, k); return ERR('INVALID_LOGIN', 401); }
      await clear(db, k);
      return J({ uid: u.id, tok: await newSession(db, u.id) });
    }
    if (path === 'forgot' && method === 'POST') {
      const email = normEmail(body.email), k = 'f:' + email;
      if (!env.BREVO_KEY || !env.MAIL_FROM) return ERR('MAIL_OFF', 503);
      if (!okEmail(email)) return J({ ok: 1 });
      const r = await db.prepare('SELECT n,ts FROM attempts WHERE k=?').bind(k).first();
      if (r && r.n >= 3 && Date.now() - r.ts < 3600000) return ERR('TOO_MANY', 429);
      await fail3(db, k);
      const u = await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
      if (u) {
        const tok = rnd(32);
        await db.batch([
          db.prepare('DELETE FROM resets WHERE uid=?').bind(u.id),
          db.prepare('INSERT INTO resets (th,uid,exp) VALUES (?,?,?)').bind(await sha(tok), u.id, Date.now() + 3600000)
        ]);
        const link = url.origin + '/#reset=' + tok;
        const html = '<div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:420px;margin:auto"><h2>FitPlan</h2><p>Tu as demandé à changer ton mot de passe. Clique sur le bouton (valable 1 heure) :</p><p><a href="' + link + '" style="display:inline-block;background:#0a84ff;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:700">Choisir un nouveau mot de passe</a></p><p style="color:#666;font-size:13px">Si ce n\u2019est pas toi, ignore cet email : ton mot de passe ne change pas.</p></div>';
        try {
          const m = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': env.BREVO_KEY, 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ sender: { name: 'FitPlan', email: env.MAIL_FROM }, to: [{ email }], subject: 'Change ton mot de passe FitPlan', htmlContent: html, textContent: 'Change ton mot de passe FitPlan (valable 1 heure) : ' + link }) });
          if (!m.ok) return ERR('MAIL_FAIL', 502);
        } catch (e) { return ERR('MAIL_FAIL', 502); }
      }
      return J({ ok: 1 });
    }
    if (path === 'reset' && method === 'POST') {
      const tok = String(body.token || ''), pw = String(body.password || '');
      if (!/^[0-9a-f]{64}$/.test(tok)) return ERR('INVALID_LINK', 401);
      if (pw.length < 6 || pw.length > 200) return ERR('WEAK_PASSWORD');
      const th = await sha(tok);
      const r = await db.prepare('SELECT uid,exp FROM resets WHERE th=?').bind(th).first();
      if (!r || r.exp < Date.now()) return ERR('INVALID_LINK', 401);
      const salt = rnd(16);
      await db.batch([
        db.prepare('UPDATE users SET salt=?, hash=? WHERE id=?').bind(salt, await pbkdf2(pw, salt), r.uid),
        db.prepare('DELETE FROM sessions WHERE uid=?').bind(r.uid),
        db.prepare('DELETE FROM resets WHERE uid=?').bind(r.uid)
      ]);
      return J({ uid: r.uid, tok: await newSession(db, r.uid) });
    }

    // ---------- connecté ----------
    const uid = await auth(db, request);
    if (!uid) return ERR('UNAUTHENTICATED', 401);

    if (path === 'logout' && method === 'POST') {
      const m = /^Bearer (\w+)$/.exec(request.headers.get('authorization') || '');
      await db.prepare('DELETE FROM sessions WHERE th=?').bind(await sha(m[1])).run();
      return J({ ok: 1 });
    }
    if (path === 'doc') {
      if (method === 'GET') {
        const r = await db.prepare('SELECT j,t FROM docs WHERE uid=?').bind(uid).first();
        return r ? J({ exists: true, j: r.j, t: r.t }) : J({ exists: false });
      }
      if (method === 'PUT') {
        const j = body.j, t = Number(body.t);
        if (typeof j !== 'string' || j.length > MAX_DOC || !isFinite(t)) return ERR('BAD_DOC');
        await db.prepare('INSERT INTO docs (uid,j,t) VALUES (?,?,?) ON CONFLICT(uid) DO UPDATE SET j=excluded.j, t=excluded.t').bind(uid, j, Math.round(t)).run();
        return J({ ok: 1 });
      }
      if (method === 'DELETE') { await db.prepare('DELETE FROM docs WHERE uid=?').bind(uid).run(); return J({ ok: 1 }); }
    }
    if (path === 'profile') {
      if (method === 'PUT') {
        const p = cleanProfile(body);
        if (!p || JSON.stringify(p).length > MAX_PROFILE) return ERR('BAD_PROFILE');
        const ql = ((p.n || '') + ' ' + (p.ln || '')).trim().toLowerCase();
        await db.prepare('INSERT INTO profiles (uid,data,ql,t) VALUES (?,?,?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data, ql=excluded.ql, t=excluded.t').bind(uid, JSON.stringify(p), ql, Date.now()).run();
        return J({ ok: 1 });
      }
      if (method === 'DELETE') { await db.prepare('DELETE FROM profiles WHERE uid=?').bind(uid).run(); return J({ ok: 1 }); }
    }
    const pm = /^profile\/([0-9a-f]{24})$/.exec(path);
    if (pm && method === 'GET') {
      const r = await db.prepare('SELECT data FROM profiles WHERE uid=?').bind(pm[1]).first();
      return r ? J({ exists: true, data: JSON.parse(r.data) }) : J({ exists: false });
    }
    if (path === 'search' && method === 'GET') {
      const q = String(url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 40);
      if (q.length < 2) return J({ results: [] });
      const esc = q.replace(/[\\%_]/g, c => '\\' + c);
      const r = await db.prepare("SELECT uid,data FROM profiles WHERE (ql LIKE ? ESCAPE '\\' OR ql LIKE ? ESCAPE '\\') AND uid<>? LIMIT 10").bind(esc + '%', '% ' + esc + '%', uid).all();
      return J({ results: (r.results || []).map(x => { const d = JSON.parse(x.data); return { id: x.uid, name: ((d.n || '') + ' ' + (d.ln || '')).trim() }; }) });
    }
    if (path === 'account' && method === 'DELETE') {
      await db.batch([
        db.prepare('DELETE FROM docs WHERE uid=?').bind(uid), db.prepare('DELETE FROM profiles WHERE uid=?').bind(uid),
        db.prepare('DELETE FROM sessions WHERE uid=?').bind(uid), db.prepare('DELETE FROM users WHERE id=?').bind(uid)
      ]);
      return J({ ok: 1 });
    }
    return ERR('NOT_FOUND', 404);
  } catch (e) {
    return ERR('SERVER', 500);
  }
}
