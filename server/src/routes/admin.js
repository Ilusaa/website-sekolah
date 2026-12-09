import { Router } from 'express';
import { pool } from '../db.js';
import { wajibLogin, wajibAdmin } from '../middleware/auth.js';

const router = Router();
router.use(wajibLogin, wajibAdmin);

// Bungkus supaya kegagalan database tidak mematikan server
const aman = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error('ERROR admin:', err);
    res.status(500).json({ pesan: 'Terjadi kesalahan pada server.' });
  }
};

// Jumlah pendaftar yang menunggu (untuk lencana notifikasi)
router.get('/pendaftar/jumlah', aman(async (_req, res) => {
  const [[r]] = await pool.query("SELECT COUNT(*) AS jumlah FROM users WHERE status = 'menunggu'");
  res.json({ jumlah: r.jumlah });
}));

// Daftar pendaftar yang menunggu
router.get('/pendaftar', aman(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT id, nama, nis_niy, email, no_hp, role, created_at FROM users WHERE status = 'menunggu' ORDER BY created_at ASC"
  );
  res.json(rows);
}));

function ambilId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ pesan: 'ID tidak valid.' });
    return null;
  }
  return id;
}

// Setujui: status jadi aktif, peran dipilih admin (siswa atau guru)
router.post('/pendaftar/:id/setujui', aman(async (req, res) => {
  const id = ambilId(req, res);
  if (id === null) return;
  const role = ['siswa', 'guru'].includes(req.body?.role) ? req.body.role : 'siswa';
  const [hasil] = await pool.query(
    "UPDATE users SET status = 'aktif', role = ? WHERE id = ? AND status = 'menunggu'",
    [role, id]
  );
  if (!hasil.affectedRows)
    return res.status(404).json({ pesan: 'Pendaftar tidak ditemukan atau sudah diproses.' });
  res.json({ pesan: 'Akun disetujui.' });
}));

// Tolak: status jadi nonaktif
router.post('/pendaftar/:id/tolak', aman(async (req, res) => {
  const id = ambilId(req, res);
  if (id === null) return;
  const [hasil] = await pool.query(
    "UPDATE users SET status = 'nonaktif' WHERE id = ? AND status = 'menunggu'",
    [id]
  );
  if (!hasil.affectedRows)
    return res.status(404).json({ pesan: 'Pendaftar tidak ditemukan atau sudah diproses.' });
  res.json({ pesan: 'Pendaftaran ditolak.' });
}));

export default router;