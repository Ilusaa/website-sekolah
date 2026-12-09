import { useCallback, useEffect, useState } from 'react';
import { Check, X, RefreshCw } from 'lucide-react';
import './AdminPendaftar.css';

const header = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
});

export default function AdminPendaftar() {
  const [daftar, setDaftar] = useState([]);
  const [peran, setPeran] = useState({});
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [info, setInfo] = useState('');
  const [sibuk, setSibuk] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat('');
    try {
      const res = await fetch('/api/admin/pendaftar', { headers: header() });
      const data = await res.json();
      if (!res.ok) return setGalat(data.pesan || 'Gagal memuat data.');
      setDaftar(data);
    } catch {
      setGalat('Tidak dapat terhubung ke server.');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const peranDipilih = (p) => peran[p.id] || p.role || 'siswa';

  async function proses(p, jenis) {
    setSibuk(p.id);
    setGalat('');
    setInfo('');
    try {
      const res = await fetch(`/api/admin/pendaftar/${p.id}/${jenis}`, {
        method: 'POST',
        headers: header(),
        body: JSON.stringify({ role: peranDipilih(p) }),
      });
      const data = await res.json();
      if (!res.ok) return setGalat(data.pesan || 'Gagal memproses.');
      setInfo(data.pesan);
      await muat();
      window.dispatchEvent(new Event('pendaftar-berubah'));
    } catch {
      setGalat('Tidak dapat terhubung ke server.');
    } finally {
      setSibuk(null);
    }
  }

  return (
    <section className="adm">
      <div className="adm-atas">
        <div>
          <h1>Persetujuan Pendaftaran</h1>
          <p className="adm-ket">Akun baru baru bisa login setelah disetujui di sini.</p>
        </div>
        <button type="button" className="adm-segar" onClick={muat} disabled={memuat}>
          <RefreshCw size={16} /> Muat ulang
        </button>
      </div>

      {info && <p className="adm-pesan info" role="status">{info}</p>}
      {galat && <p className="adm-pesan galat" role="alert">{galat}</p>}

      {memuat && <p className="adm-kosong">Memuat...</p>}
      {!memuat && !galat && daftar.length === 0 && (
        <p className="adm-kosong">Tidak ada pendaftar yang menunggu persetujuan.</p>
      )}

      {daftar.map((p) => (
        <article className="adm-kartu" key={p.id}>
          <div>
            <strong>{p.nama}</strong>
            <dl>
              <dt>Mendaftar sebagai</dt><dd>{p.role === 'guru' ? 'Guru / Tendik' : 'Siswa'}</dd>
              <dt>NIS/NIY</dt><dd>{p.nis_niy || '-'}</dd>
              <dt>Email</dt><dd>{p.email}</dd>
              <dt>No. HP</dt><dd>{p.no_hp || '-'}</dd>
              <dt>Mendaftar</dt><dd>{new Date(p.created_at).toLocaleString('id-ID')}</dd>
            </dl>
          </div>
          <div className="adm-aksi">
            <select
              value={peranDipilih(p)}
              onChange={(e) => setPeran({ ...peran, [p.id]: e.target.value })}
              aria-label={`Peran untuk ${p.nama}`}
            >
              <option value="siswa">Setujui sebagai Siswa</option>
              <option value="guru">Setujui sebagai Guru</option>
            </select>
            <button type="button" className="adm-setuju" disabled={sibuk === p.id}
                    onClick={() => proses(p, 'setujui')}>
              <Check size={16} /> Setujui
            </button>
            <button type="button" className="adm-tolak" disabled={sibuk === p.id}
                    onClick={() => proses(p, 'tolak')}>
              <X size={16} /> Tolak
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}