import { db } from '@/lib/db';
import Link from 'next/link';
import ImportClient from './ImportClient';
import { isUnlocked } from '@/lib/guard';
import DownloadCenter from '@/components/DownloadCenter';
import { filterOptions } from '@/lib/stats';
import { baseUrl } from '@/lib/url';
import { jakartaToday } from '@/lib/format';
import { LockScreen, RelockButton } from '@/components/MappingLock';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Data & Excel' };

export default async function Page() {
  if (!(await isUnlocked())) return <LockScreen title="Data & Excel terkunci" hint="Masukkan kata sandi yang sama dengan kata sandi login untuk membuka impor dan unduhan data." />;
  const options = await filterOptions();
  const today = jakartaToday();
  const [c] = await db()`
    SELECT COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE is_active)::int AS aktif,
           (SELECT COUNT(*)::int FROM inspections WHERE kind = 'inspeksi') AS inspeksi
      FROM assets`;

  return (
    <>
      <div className="page-h row spread">
        <div>
        <h1>Data &amp; Excel</h1>
        <p className="muted">
          {c.aktif.toLocaleString('id-ID')} aset aktif dari {c.total.toLocaleString('id-ID')} aset · {c.inspeksi.toLocaleString('id-ID')} inspeksi tersimpan.
        </p>
        </div>
        <RelockButton />
      </div>

      <section className="card">
        <h2>Impor dari Excel</h2>
        <p className="muted">
          Pakai ekspor dari dashboard Tableau (tab Mapping Detail Jenis &amp; Lokasi) atau template di bawah. Header dikenali otomatis. Setiap aset baru otomatis mendapat link dan QR sendiri.
        </p>
        <ImportClient />
      </section>

      <section className="card">
        <h2>Uji riksa peralatan</h2>
        <p className="muted">Riwayat sertifikat dan masa berlaku uji riksa. Impor Excel dan upload PDF selalu tampil di pratinjau yang bisa diedit sebelum disimpan.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/uji-riksa/tambah">+ Tambah / impor / upload PDF</Link>
          <Link className="btn" href="/admin/uji-riksa">Lihat status expired</Link>
        </div>
      </section>

      <DownloadCenter options={options} base={baseUrl()} year={Number(today.slice(0, 4))} today={today} />
    </>
  );
}
