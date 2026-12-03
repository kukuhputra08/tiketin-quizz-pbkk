// Data awal demo. Tanggal dibuat relatif terhadap hari ini agar demo selalu "aktif".
// Akun demo (hanya untuk prototipe, password tidak di-hash di mock):
//   admin@tiketin.id / admin123   (admin)
//   budi@mail.com    / user123    (peserta)

function local(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function day(offset, hour = 9, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(hour, minute, 0, 0);
  return local(d);
}

export function seed() {
  const users = [
    { id: 1, name: 'Admin Tiketin', email: 'admin@tiketin.id', phone: '081200000001', password: 'admin123', role: 'admin', is_active: true, created_at: day(-60) },
    { id: 2, name: 'Budi Santoso', email: 'budi@mail.com', phone: '081234567890', password: 'user123', role: 'user', is_active: true, created_at: day(-30) },
    { id: 3, name: 'Siti Rahma', email: 'siti@mail.com', phone: '081298765432', password: 'user123', role: 'user', is_active: true, created_at: day(-20) },
  ];

  const events = [
    {
      id: 1, title: 'Seminar Nasional: AI untuk Transformasi Digital UMKM', type: 'seminar',
      description: 'Seminar satu hari membahas pemanfaatan kecerdasan buatan untuk pemasaran, layanan pelanggan, dan analisis penjualan UMKM. Peserta mendapatkan e-sertifikat, materi, dan snack.',
      speaker: 'Dr. Andi Wijaya, Rina Kartika, M.Kom', organizer: 'Himpunan Mahasiswa Informatika',
      mode: 'offline', venue: 'Auditorium Gedung A, Universitas Nusantara', city: 'Yogyakarta',
      start_at: day(10, 8), end_at: day(10, 15), banner_color: '#4f46e5', status: 'published', created_at: day(-14),
    },
    {
      id: 2, title: 'Workshop React JS: Membangun Web App dari Nol', type: 'workshop',
      description: 'Workshop hands-on 2 sesi: dasar React, komponen, state, routing, hingga deploy. Wajib membawa laptop. Kursi terbatas untuk menjaga kualitas pendampingan mentor.',
      speaker: 'Fajar Nugroho (Senior Frontend Engineer)', organizer: 'Komunitas Developer Jogja',
      mode: 'offline', venue: 'Coworking Space Tumbuh, Jl. Kaliurang Km 5', city: 'Yogyakarta',
      start_at: day(17, 9), end_at: day(17, 16), banner_color: '#0891b2', status: 'published', created_at: day(-10),
    },
    {
      id: 3, title: 'Webinar Karier: Siap Kerja di Industri Teknologi', type: 'seminar',
      description: 'Diskusi daring bersama praktisi HR dan engineering manager tentang CV, portofolio, dan proses interview di perusahaan teknologi.',
      speaker: 'Maya Putri (HR Lead), Yoga Pratama (Engineering Manager)', organizer: 'Career Center Tiketin',
      mode: 'online', venue: 'Zoom (link dikirim di e-ticket)', city: 'Online',
      start_at: day(6, 19), end_at: day(6, 21), banner_color: '#16a34a', status: 'published', created_at: day(-7),
    },
    {
      id: 4, title: 'Workshop UI/UX Design dengan Figma', type: 'workshop',
      description: 'Belajar riset pengguna, wireframe, hingga prototipe interaktif di Figma. Studi kasus aplikasi pemesanan tiket.',
      speaker: 'Dewi Lestari (Product Designer)', organizer: 'Design Club Bandung',
      mode: 'offline', venue: 'Gedung Kreatif, Jl. Braga 12', city: 'Bandung',
      start_at: day(24, 9), end_at: day(24, 15), banner_color: '#db2777', status: 'published', created_at: day(-5),
    },
    {
      id: 5, title: 'Seminar Keamanan Siber untuk Mahasiswa', type: 'seminar',
      description: 'Pengenalan ancaman siber, praktik keamanan akun, dan jalur karier di bidang cyber security.',
      speaker: 'Hendra Saputra, CISSP', organizer: 'BEM Fakultas Teknik',
      mode: 'offline', venue: 'Aula Utama Kampus B', city: 'Jakarta',
      start_at: day(31, 13), end_at: day(31, 17), banner_color: '#ea580c', status: 'draft', created_at: day(-2),
    },
  ];

  const categories = [
    { id: 1, event_id: 1, name: 'Early Bird', price: 35000, quota: 50, sale_start: day(-14, 0), sale_end: day(2, 23, 59) },
    { id: 2, event_id: 1, name: 'Reguler', price: 50000, quota: 150, sale_start: day(-14, 0), sale_end: day(9, 23, 59) },
    { id: 3, event_id: 1, name: 'VIP (Kursi depan + Makan Siang)', price: 125000, quota: 20, sale_start: day(-14, 0), sale_end: day(9, 23, 59) },
    { id: 4, event_id: 2, name: 'Peserta Umum', price: 150000, quota: 30, sale_start: day(-10, 0), sale_end: day(16, 23, 59) },
    { id: 5, event_id: 2, name: 'Mahasiswa', price: 100000, quota: 20, sale_start: day(-10, 0), sale_end: day(16, 23, 59) },
    { id: 6, event_id: 3, name: 'Gratis', price: 0, quota: 500, sale_start: day(-7, 0), sale_end: day(6, 18) },
    { id: 7, event_id: 4, name: 'Reguler', price: 200000, quota: 25, sale_start: day(-5, 0), sale_end: day(23, 23, 59) },
    { id: 8, event_id: 5, name: 'Reguler', price: 25000, quota: 200, sale_start: day(0, 0), sale_end: day(30, 23, 59) },
  ];

  const orders = [];
  const tickets = [];
  let tid = 1;
  const addPaid = (id, code, user, event_id, items, daysAgo, method = 'ewallet', usedCount = 0) => {
    const created = day(-daysAgo, 10);
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    orders.push({
      id, code, user_id: user.id, event_id,
      buyer_name: user.name, buyer_email: user.email, buyer_phone: user.phone, holders: [],
      items, total, status: 'PAID',
      payment: { method, amount: total, status: 'success', paid_at: created },
      created_at: created, expires_at: created, paid_at: created,
    });
    let used = 0;
    items.forEach((i) => {
      for (let n = 0; n < i.qty; n++) {
        tickets.push({
          id: tid, code: `TKT-DEMO${String(tid).padStart(2, '0')}`, order_id: id,
          ticket_category_id: i.ticket_category_id, category_name: i.name, holder_name: user.name,
          status: used < usedCount ? 'USED' : 'ACTIVE', checked_in_at: used < usedCount ? created : null,
        });
        tid++;
        used++;
      }
    });
  };

  addPaid(1, 'INV-DEMO-0001', users[1], 1, [{ ticket_category_id: 1, name: 'Early Bird', qty: 2, price: 35000 }], 8);
  addPaid(2, 'INV-DEMO-0002', users[2], 1, [{ ticket_category_id: 3, name: 'VIP (Kursi depan + Makan Siang)', qty: 1, price: 125000 }], 6, 'va');
  addPaid(3, 'INV-DEMO-0003', users[2], 2, [{ ticket_category_id: 5, name: 'Mahasiswa', qty: 1, price: 100000 }], 4, 'bank_transfer');
  addPaid(4, 'INV-DEMO-0004', users[1], 3, [{ ticket_category_id: 6, name: 'Gratis', qty: 1, price: 0 }], 3, 'free');

  // Satu pesanan transfer bank yang menunggu verifikasi admin
  const now = new Date();
  orders.push({
    id: 5, code: 'INV-DEMO-0005', user_id: 3, event_id: 4,
    buyer_name: users[2].name, buyer_email: users[2].email, buyer_phone: users[2].phone, holders: [],
    items: [{ ticket_category_id: 7, name: 'Reguler', qty: 2, price: 200000 }], total: 400000,
    status: 'PENDING',
    payment: { method: 'bank_transfer', amount: 400000, status: 'waiting', paid_at: now.toISOString() },
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + 24 * 3600 * 1000).toISOString(),
    paid_at: null,
  });

  return { users, events, categories, orders, tickets };
}
