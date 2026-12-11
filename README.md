# Vortex Account Store

Website stok akun game dengan panel admin, Vercel Serverless Function, dan Upstash Redis.

## Struktur
- `index.html` — halaman publik.
- `admin.html` — panel admin.
- `api/accounts.js` — API untuk membaca dan mengelola stok.
- `package.json` — konfigurasi project.
- `.gitignore` — file yang tidak ikut di-commit.

## Environment Variables Vercel
Tambahkan tiga variabel berikut di Project Settings → Environment Variables:

- `UPSTASH_REDIS_REST_URL` — REST URL dari database Upstash Redis.
- `UPSTASH_REDIS_REST_TOKEN` — REST token dari database Upstash Redis.
- `ADMIN_PASSWORD` — password rahasia untuk login admin.

Isi value tanpa tanda kutip. Setelah menambah atau mengubah Environment Variables, lakukan redeploy.

## Deploy
1. Upload seluruh isi folder project ini ke repository GitHub.
2. Import repository ke Vercel.
3. Hubungkan / siapkan database Upstash Redis.
4. Tambahkan tiga Environment Variables di atas.
5. Deploy atau redeploy project.
6. Buka `/admin.html` untuk login dan mengelola stok.
7. Website publik tersedia di `/`.

## Catatan
- Pengunjung hanya dapat membaca stok melalui API.
- Semua perubahan data membutuhkan password admin di server.
- Password admin tidak ditulis di source code.
- Gambar akun menggunakan URL publik http/https dan ditampilkan dengan rasio asli.
- Tombol beli membuka WhatsApp admin yang nomornya diatur di `index.html`.
