
// ZYRO database + auth server. Pure Node, no extra packages.
// Data is saved in server/data.json (users, hashed passwords, OTPs).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(dir, "data.json");
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || "zyro-local-dev-secret-change-me";
let db = { users: [], otps: [] };
try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch {}
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
const hash = (text, salt = crypto.randomBytes(16).toString("hex")) =>
  salt + ":" + crypto.scryptSync(text, salt, 64).toString("hex");
const verifyHash = (text, stored) => {
  const [salt, expected] = String(stored).split(":");
  return crypto.timingSafeEqual(Buffer.from(hash(text, salt).split(":")[1]), Buffer.from(expected));
};
const tokenFor = (user) => {
  const payload = Buffer.from(JSON.stringify({ id: user.id, exp: Date.now() + 7 * 864e5 })).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
  return payload + "." + sig;
};
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email || "", mobile: u.mobile || "" });
function findOrCreate(field, value, name) {
  let user = db.users.find((u) => u[field] === value);
  if (!user) {
    user = { id: crypto.randomUUID(), name, email: "", mobile: "", passwordHash: "", createdAt: new Date().toISOString() };
    user[field] = value;
    db.users.push(user);
  }
  return user;
}
const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.end();
  const url = new URL(req.url, "http://localhost");
  const send = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
  let body = {};
  if (req.method === "POST") {
    const chunks = []; for await (const c of req) chunks.push(c);
    try { body = JSON.parse(Buffer.concat(chunks).toString() || "{}"); } catch {}
  }
  try {
    if (url.pathname === "/api/health") return send(200, { ok: true, app: "ZYRO", users: db.users.length });
    if (url.pathname === "/api/auth/email" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(400, { error: "Enter a valid email." });
      if (password.length < 6) return send(400, { error: "Password must be at least 6 characters." });
      const existing = db.users.find((u) => u.email === email);
      if (existing?.passwordHash) {
        if (!verifyHash(password, existing.passwordHash)) return send(401, { error: "Wrong password for this email." });
        return send(200, { token: tokenFor(existing), user: publicUser(existing) });
      }
      const user = existing || findOrCreate("email", email, email.split("@")[0]);
      user.passwordHash = hash(password); save();
      return send(200, { token: tokenFor(user), user: publicUser(user), created: true });
    }
    if (url.pathname === "/api/auth/otp/send" && req.method === "POST") {
      const mobile = String(body.mobile || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
      if (!/^\d{10}$/.test(mobile)) return send(400, { error: "Enter a 10-digit mobile number." });
      const otp = String(crypto.randomInt(100000, 1000000));
      db.otps = db.otps.filter((o) => o.mobile !== mobile);
      db.otps.push({ mobile, otpHash: hash(otp), expiresAt: Date.now() + 5 * 60e3, tries: 0 });
      save();
      // TODO real SMS: add MSG91/Twilio keys in .env and send `otp` here.
      console.log(`[ZYRO OTP] ${mobile}: ${otp}`);
      return send(200, { ok: true, devOtp: process.env.NODE_ENV === "production" ? undefined : otp });
    }
    if (url.pathname === "/api/auth/otp/verify" && req.method === "POST") {
      const mobile = String(body.mobile || "").replace(/\D/g, "");
      const record = db.otps.find((o) => o.mobile === mobile);
      if (!record || record.expiresAt < Date.now()) return send(400, { error: "OTP expired. Send a new OTP." });
      if (++record.tries > 5) return send(429, { error: "Too many tries. Send a new OTP." });
      if (!verifyHash(String(body.otp || ""), record.otpHash)) { save(); return send(401, { error: "Wrong OTP." }); }
      db.otps = db.otps.filter((o) => o.mobile !== mobile);
      const user = findOrCreate("mobile", mobile, "Zyro User");
      save();
      return send(200, { token: tokenFor(user), user: publicUser(user) });
    }
    if (url.pathname === "/api/auth/google") {
      const id = process.env.GOOGLE_CLIENT_ID;
      if (!id) return send(501, { error: "Gmail login needs GOOGLE_CLIENT_ID in server/.env (Google Cloud Console)." });
      const redirect = encodeURIComponent("http://localhost:4000/api/auth/google/callback");
      res.writeHead(302, { Location: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${id}&redirect_uri=${redirect}&response_type=code&scope=openid%20email%20profile` });
      return res.end();
    }
    if (url.pathname === "/api/auth/google/callback") {
      const code = url.searchParams.get("code");
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: "http://localhost:4000/api/auth/google/callback", grant_type: "authorization_code" }) });
      const tokens = await tokenRes.json();
      const info = await (await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: "Bearer " + tokens.access_token } })).json();
      const user = findOrCreate("email", info.email, info.name || info.email.split("@")[0]);
      save();
      res.writeHead(302, { Location: "http://localhost:5173/?token=" + tokenFor(user) + "&name=" + encodeURIComponent(user.name || "") + "&email=" + encodeURIComponent(user.email || "") });
      return res.end();
    }
    return send(404, { error: "Not found" });
  } catch (e) { console.error(e); return send(500, { error: "Server error" }); }
});
server.listen(PORT, () => console.log(`ZYRO server + database running: http://localhost:${PORT}/api/health`));
