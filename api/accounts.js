const KEY = "vortex_account_store";
const ALLOWED_TYPES = new Set(["freefire", "mobilelegend", "roblox"]);

function json(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify(data));
}

function isValidHttpUrl(value, optional = false) {
  if (!value && optional) return true;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Konfigurasi database belum lengkap. Periksa Environment Variables Vercel.");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error(result.error || "Database Redis gagal diakses.");
  return result.result;
}

async function readAccounts() {
  const raw = await redis(["GET", KEY]);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAccounts(accounts) {
  await redis(["SET", KEY, JSON.stringify(accounts)]);
}

function authorized(req) {
  const expected = process.env.ADMIN_PASSWORD;
  const supplied = req.headers["x-admin-password"];
  return Boolean(expected && supplied && supplied === expected);
}

function cleanAccount(body, existing = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const type = typeof body.type === "string" ? body.type.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const price = typeof body.price === "string" || typeof body.price === "number" ? String(body.price).trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";

  if (!title || title.length > 100) throw new Error("Nama akun wajib diisi (maksimal 100 karakter).");
  if (!ALLOWED_TYPES.has(type)) throw new Error("Jenis akun tidak valid.");
  if (!description || description.length > 3000) throw new Error("Deskripsi wajib diisi (maksimal 3000 karakter).");
  if (!price || price.length > 40) throw new Error("Harga wajib diisi (maksimal 40 karakter).");
  if (!isValidHttpUrl(image, true)) throw new Error("URL gambar harus menggunakan http atau https.");

  return { ...existing, title, type, description, price, image };
}

module.exports = async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      res.setHeader("Allow", "GET, POST, PUT, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-admin-password");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      return res.status(204).end();
    }

    if (!["GET", "POST", "PUT", "DELETE"].includes(req.method)) {
      res.setHeader("Allow", "GET, POST, PUT, DELETE");
      return json(res, 405, { success: false, message: "Method tidak diizinkan." });
    }

    // GET tanpa password dipakai halaman publik. GET dengan password dipakai untuk validasi login admin.
    if (req.method !== "GET" && !authorized(req)) {
      return json(res, 401, { success: false, message: "Password admin salah atau belum diatur." });
    }
    if (req.method === "GET" && req.headers["x-admin-password"] && !authorized(req)) {
      return json(res, 401, { success: false, message: "Password admin salah atau belum diatur." });
    }

    const accounts = await readAccounts();

    if (req.method === "GET") {
      return json(res, 200, { success: true, accounts });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};

    if (req.method === "POST") {
      const account = cleanAccount(body);
      account.id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      account.createdAt = new Date().toISOString();
      accounts.unshift(account);
      await writeAccounts(accounts);
      return json(res, 201, { success: true, account });
    }

    if (req.method === "PUT") {
      const index = accounts.findIndex(item => item.id === body.id);
      if (index < 0) return json(res, 404, { success: false, message: "Akun tidak ditemukan." });
      accounts[index] = cleanAccount(body, accounts[index]);
      await writeAccounts(accounts);
      return json(res, 200, { success: true, account: accounts[index] });
    }

    if (req.method === "DELETE") {
      const next = accounts.filter(item => item.id !== body.id);
      if (next.length === accounts.length) return json(res, 404, { success: false, message: "Akun tidak ditemukan." });
      await writeAccounts(next);
      return json(res, 200, { success: true });
    }
  } catch (error) {
    console.error("Vortex Account API:", error);
    return json(res, 500, { success: false, message: error.message || "Terjadi kesalahan server." });
  }
};
