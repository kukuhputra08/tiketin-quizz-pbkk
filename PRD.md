# PRD — TIKETIN: Modul Tiket Seminar & Workshop

| Item | Keterangan |
|---|---|
| Produk | TIKETIN — platform pemesanan tiket berbasis web |
| Lingkup versi ini | **Tiket Seminar & Workshop** (MVP) |
| Frontend | React 18 + Vite + React Router |
| Backend (target produksi) | CodeIgniter 4 (REST API) + MySQL |
| Backend (prototipe) | Mock API di browser (`localStorage`) dengan kontrak yang sama dengan REST API |
| Versi dokumen | 1.0 — 3 Desember 2026 |

---

## 1. Latar Belakang

Pemesanan tiket seminar/workshop secara konvensional (formulir Google, transfer manual, konfirmasi via chat) menimbulkan masalah:

1. **Transaksi manual**: panitia mencocokkan bukti transfer satu per satu.
2. **Informasi kuota tidak real-time**: peserta tidak tahu sisa kursi, sehingga terjadi *overbooking*.
3. **Data pemesanan tersebar** di spreadsheet, chat, dan email, sehingga sulit direkap.
4. **Validasi di lokasi lambat**: panitia mencari nama peserta di daftar cetak.

TIKETIN menyelesaikan masalah tersebut dengan alur digital end-to-end: cari acara, pilih tiket, pesan, bayar, terima e-ticket, lalu check-in dengan kode/QR.

## 2. Tujuan & Metrik Keberhasilan

| Tujuan | Metrik | Target |
|---|---|---|
| Mempercepat pemesanan | Waktu dari buka detail acara sampai e-ticket terbit | < 3 menit |
| Menghilangkan overbooking | Tiket terjual melebihi kuota | 0 kasus |
| Mempercepat validasi di lokasi | Waktu check-in per peserta | < 10 detik |
| Rekap otomatis | Laporan penjualan tersedia tanpa olah data manual | 100% acara |

## 3. Persona

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| **Peserta** (mahasiswa, profesional) | Mencari seminar/workshop untuk belajar atau sertifikat | Info acara jelas, sisa kuota, bayar mudah, e-ticket langsung |
| **Admin / Panitia** | Penyelenggara acara | Kelola acara & kategori tiket, verifikasi pembayaran, check-in cepat, laporan |

## 4. Lingkup

### 4.1 Termasuk (In Scope)
- Katalog acara seminar & workshop dengan pencarian dan filter (jenis, kota, mode online/offline).
- Detail acara: pembicara, jadwal, lokasi/link, kategori tiket, sisa kuota.
- Pemesanan multi-kategori tiket dengan data pemesan.
- Pembayaran (simulasi: Transfer Bank / Virtual Account / E-Wallet) dengan batas waktu 30 menit.
- Penerbitan e-ticket per peserta (kode unik + QR code), bisa dicetak.
- Riwayat pesanan pengguna.
- Registrasi & login (peran: `user`, `admin`).
- Dashboard admin: ringkasan, CRUD acara, CRUD kategori tiket, daftar transaksi, verifikasi pembayaran, manajemen pengguna, check-in tiket, laporan penjualan (ekspor CSV).

### 4.2 Tidak Termasuk (Out of Scope v1)
- Integrasi payment gateway nyata (Midtrans/Xendit) karena hanya simulasi.
- Pengiriman email/WhatsApp e-ticket.
- Sertifikat otomatis, refund, kode promo, kursi bernomor.
- Jenis tiket lain (konser, pendidikan, festival, komunitas) untuk versi berikutnya.

## 5. User Stories

### Peserta
| ID | Sebagai peserta, saya ingin… | Kriteria penerimaan |
|---|---|---|
| U-01 | mencari seminar/workshop berdasarkan kata kunci, jenis, dan mode | Daftar langsung terfilter; acara yang sudah lewat tidak ditampilkan |
| U-02 | melihat detail acara & sisa kuota per kategori | Kuota = kuota − tiket terjual − tiket *pending*; kategori habis tidak bisa dipilih |
| U-03 | memesan beberapa tiket sekaligus | Maks 5 tiket per kategori per pesanan; total harga dihitung otomatis |
| U-04 | membayar pesanan | Status `PENDING` lalu `PAID`; lewat 30 menit otomatis `EXPIRED` dan kuota dikembalikan |
| U-05 | mendapatkan e-ticket | Satu e-ticket per kursi, berisi kode unik `TKT-XXXXXX` dan QR; bisa dicetak |
| U-06 | melihat riwayat pesanan | Daftar pesanan dengan status dan tautan ke e-ticket |

### Admin
| ID | Sebagai admin, saya ingin… | Kriteria penerimaan |
|---|---|---|
| A-01 | melihat ringkasan penjualan | Kartu: pendapatan, tiket terjual, transaksi pending, jumlah acara aktif |
| A-02 | menambah/mengubah/menghapus acara | Validasi field wajib; acara yang sudah punya transaksi tidak bisa dihapus (hanya di-*unpublish*) |
| A-03 | mengelola kategori tiket per acara | Nama, harga, kuota, periode penjualan; kuota tidak boleh < tiket terjual |
| A-04 | melihat & memfilter transaksi | Filter status; detail pesanan |
| A-05 | memverifikasi pembayaran manual | Tombol *Konfirmasi* atau *Tolak* untuk pesanan `PENDING` (transfer bank) |
| A-06 | mengelola pengguna | Daftar pengguna, ubah peran, nonaktifkan akun |
| A-07 | check-in peserta | Input kode tiket, lalu hasil *Valid*, *Sudah digunakan*, *Tidak ditemukan*, atau *Belum lunas* |
| A-08 | melihat laporan penjualan | Per acara & kategori: terjual, pendapatan, hadir; ekspor CSV |

## 6. Alur Utama

```
Peserta: Beranda → Cari/Filter → Detail Acara → Pilih Kategori & Jumlah
       → (Login bila belum) → Isi Data Pemesan → Pesanan dibuat [PENDING, hold kuota 30 mnt]
       → Pilih Metode Bayar → Bayar
            ├─ E-Wallet/VA (simulasi) → otomatis PAID
            └─ Transfer Bank          → menunggu verifikasi admin → PAID / REJECTED
       → E-Ticket terbit (QR) → Hari-H: Admin scan/input kode → CHECKED_IN
```

### Status Pesanan
`PENDING` → `PAID` | `EXPIRED` | `REJECTED`

### Status Tiket
`ACTIVE` (setelah PAID) → `USED` (setelah check-in)

## 7. Kebutuhan Fungsional Rinci

| Kode | Kebutuhan |
|---|---|
| F-01 | Sistem menampilkan acara berstatus `published` dengan tanggal ≥ hari ini |
| F-02 | Sisa kuota dihitung real-time dan mencegah pemesanan melebihi kuota |
| F-03 | Pesanan `PENDING` menahan kuota maksimal 30 menit |
| F-04 | Kode pesanan format `INV-YYYYMMDD-XXXX`; kode tiket `TKT-XXXXXX` (unik) |
| F-05 | Hanya pemilik pesanan dan admin yang dapat melihat e-ticket |
| F-06 | Tiket hanya bisa di-check-in sekali, dengan waktu check-in tercatat |
| F-07 | Route admin hanya bisa diakses peran `admin` |
| F-08 | Laporan dapat diekspor ke CSV |

## 8. Kebutuhan Non-Fungsional

- **Responsif**: nyaman di ponsel (peserta) dan desktop (admin).
- **Kinerja**: halaman utama tampil < 2 detik pada koneksi 4G.
- **Keamanan (produksi)**: password di-hash (`password_hash`), autentikasi JWT/session CI4, validasi input di server, proteksi CSRF, query builder untuk mencegah SQL injection.
- **Konsistensi data (produksi)**: pemesanan memakai transaksi database + `SELECT … FOR UPDATE` pada kategori tiket untuk mencegah *race condition* kuota.

## 9. Model Data (MySQL)

```
users            (id, name, email UNIQUE, phone, password_hash, role ENUM('user','admin'), is_active, created_at)
events           (id, title, slug, type ENUM('seminar','workshop'), description, speaker, organizer,
                  mode ENUM('offline','online'), venue, city, start_at, end_at, banner_url,
                  status ENUM('draft','published'), created_at)
ticket_categories(id, event_id FK, name, price, quota, sale_start, sale_end)
orders           (id, code UNIQUE, user_id FK, event_id FK, buyer_name, buyer_email, buyer_phone,
                  total, status ENUM('PENDING','PAID','EXPIRED','REJECTED'),
                  expires_at, created_at, paid_at)
order_items      (id, order_id FK, ticket_category_id FK, qty, price)
payments         (id, order_id FK, method ENUM('bank_transfer','va','ewallet'), amount,
                  status ENUM('waiting','success','failed'), verified_by FK users NULL, paid_at)
tickets          (id, code UNIQUE, order_id FK, ticket_category_id FK, holder_name,
                  status ENUM('ACTIVE','USED'), checked_in_at NULL)
```

## 10. Kontrak API (CodeIgniter 4)

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/api/auth/register` | publik | Registrasi |
| POST | `/api/auth/login` | publik | Login, kembalikan token |
| GET | `/api/events?q=&type=&mode=` | publik | Daftar acara |
| GET | `/api/events/{id}` | publik | Detail + kategori + sisa kuota |
| POST | `/api/orders` | user | Buat pesanan |
| GET | `/api/orders/me` | user | Riwayat pesanan |
| POST | `/api/orders/{code}/pay` | user | Bayar |
| GET | `/api/orders/{code}/tickets` | user/admin | E-ticket |
| GET/POST/PUT/DELETE | `/api/admin/events[/{id}]` | admin | CRUD acara |
| GET/POST/PUT/DELETE | `/api/admin/events/{id}/categories[/{cid}]` | admin | CRUD kategori |
| GET | `/api/admin/orders?status=` | admin | Transaksi |
| POST | `/api/admin/orders/{code}/verify` | admin | Konfirmasi/tolak pembayaran |
| GET/PUT | `/api/admin/users[/{id}]` | admin | Manajemen pengguna |
| POST | `/api/admin/checkin` | admin | Check-in dengan kode tiket |
| GET | `/api/admin/reports/sales` | admin | Laporan penjualan |

> Di prototipe, semua endpoint di atas diimplementasikan di `src/api/mockApi.js` dengan nama fungsi yang sama, jadi penggantian ke REST API cukup dilakukan di satu file tersebut.

## 11. Halaman (Sitemap)

**Publik/Peserta**: `/` Beranda & katalog · `/events/:id` Detail · `/checkout/:id` Checkout · `/orders/:code/pay` Pembayaran · `/orders/:code/tickets` E-ticket · `/my-orders` Riwayat · `/login` · `/register`

**Admin**: `/admin` Dashboard · `/admin/events` Acara & kategori · `/admin/orders` Transaksi & verifikasi · `/admin/users` Pengguna · `/admin/checkin` Check-in · `/admin/reports` Laporan

## 12. Rencana Rilis

| Fase | Isi |
|---|---|
| v1.0 (MVP ini) | Seminar & workshop, pembayaran simulasi, e-ticket QR, dashboard admin |
| v1.1 | Integrasi Midtrans, email e-ticket, scan QR via kamera |
| v2.0 | Jenis tiket konser, pendidikan, festival, komunitas; kode promo; sertifikat |

## 13. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Race condition kuota saat ramai | Transaksi DB + row lock; hold kuota dengan `expires_at` |
| Pesanan pending menumpuk | Job terjadwal (CI4 `spark` command/cron) untuk set `EXPIRED` |
| Pemalsuan e-ticket | Kode acak tidak berurutan, validasi selalu ke server, status `USED` sekali pakai |
