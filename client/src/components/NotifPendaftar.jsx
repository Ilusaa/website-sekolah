import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import '../pages/AdminPendaftar.css';

export default function NotifPendaftar() {
  const { user } = useAuth();
  const [jumlah, setJumlah] = useState(0);
  const admin = user?.role === 'admin';

  useEffect(() => {
    if (!admin) return undefined;
    let batal = false;
    const ambil = async () => {
      try {
        const res = await fetch('/api/admin/pendaftar/jumlah', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!batal) setJumlah(data.jumlah);
      } catch {
        // abaikan, coba lagi pada putaran berikutnya
      }
    };
    ambil();
    const timer = setInterval(ambil, 30000);
    window.addEventListener('pendaftar-berubah', ambil);
    return () => {
      batal = true;
      clearInterval(timer);
      window.removeEventListener('pendaftar-berubah', ambil);
    };
  }, [admin]);

  if (!admin) return null;
  return (
    <Link to="/admin/pendaftar" className="notif-pendaftar"
          title={jumlah ? `${jumlah} pendaftar menunggu persetujuan` : 'Persetujuan pendaftaran'}>
      <Bell size={20} />
      {jumlah > 0 && <span>{jumlah}</span>}
    </Link>
  );
}