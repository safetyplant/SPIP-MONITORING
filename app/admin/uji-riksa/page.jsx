import PdfLink from '@/components/PdfLink';
import Link from 'next/link';
import { loadLatest, loadJenisOptions, loadAllLatestCounts, sisaText, SOON_DAYS } from '@/lib/ujiriksa';
import { fmtDate } from '@/lib/format';
import { qs } from '@/lib/qs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Uji Riksa Peralatan' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const st = ['exp', 'soon', 'ok'].includes(one(sp.st)) ? one(sp.st) : '';
  const q = one(sp.q).slice(0, 80);
  const jenis = one(sp.jenis).slice(0, 120);
  const [rows, counts, jenisOpts] = await Promise.all([loadLatest({ st, q, jenis }), loadAllLatestCounts(), loadJenisOptions()]);
  const keep = { st, q, jenis };

  const tiles = [
    ['Total unit bersertifikat', counts.total, '', 'var(--c-plan)', ''],
    ['Berlaku', counts.ok, `sisa lebih dari ${SOON_DAYS} hari`, '#0d9488', 'ok'],
    ['Segera habis', counts.soon, `${SOON_DAYS} hari atau kurang`, '#f59e0b', 'soon'],
    ['Kedaluwarsa', counts.exp, 'perlu uji ulang', '#dc2626', 'exp'],
  ];

  return (
    <>
      <div className="page-h">
        <div className="row spread">
          <div>
            <h1>Uji riksa peralatan</h1>
            <p className="muted">Sertifikat terbaru tiap unit beserta masa berlakunya. Riwayat sertifikat sebelumnya ada di tombol Riwayat. Status dihitung otomatis dari tanggal berlaku.</p>
          </div>
          <div className="row noprint">
            <Link className="btn primary" href="/admin/import">Input, impor, dan unduh di Data &amp; Excel</Link>
          </div>
        </div>
      </div>

      <div className="kpis">
        {tiles.map(([l, v, s, c, key]) => (
          <Link key={l} className={`tile tile-link${st === key && key ? ' on' : ''}`} style={{ '--tc': c }} href={key ? `/admin/uji-riksa${qs({ st: st === key ? '' : key, q, jenis })}` : '/admin/uji-riksa'}>
            <div className="tile-l">{l}</div>
            <div className="tile-v">{v}</div>
            <div className="tile-s">{s || ' '}</div>
          </Link>
        ))}
      </div>

      <form className="filters" action="/admin/uji-riksa" method="get">
        <div className="filter-grid">
        <label className="field">
          <span>Status</span>
          <select name="st" defaultValue={st}>
            <option value="">Semua</option>
            <option value="exp">Kedaluwarsa</option>
            <option value="soon">Segera habis</option>
            <option value="ok">Berlaku</option>
          </select>
        </label>
        <label className="field">
          <span>Jenis alat</span>
          <select name="jenis" defaultValue={jenis}>
            <option value="">(Semua)</option>
            {jenisOpts.map((j) => <option key={j} value={j}>{j}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Cari</span>
          <input name="q" defaultValue={q} placeholder="kode unit, no. seri, no. surat, lokasi" />
        </label>
        <div className="row">
          <button className="btn primary">Terapkan</button>
          <Link className="btn" href="/admin/uji-riksa">Atur ulang</Link>
        </div>
        </div>
      </form>

      <div className="tscroll uji-list">
        <table>
          <thead>
            <tr>
              <th className="no">No</th><th>Kode unit</th><th>Jenis alat</th><th>Merk / type</th><th>No. seri</th><th>Kapasitas</th><th>Lokasi</th>
              <th>No. surat</th><th>Pemeriksaan</th><th>Tanggal uji</th><th>Berlaku sampai</th><th>Sisa</th><th>Status</th><th>Penerbit / PJK3</th><th>PDF</th><th>Riwayat</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className={r.st.key === 'exp' ? 'uji-row-exp' : r.st.key === 'soon' ? 'uji-row-soon' : ''}>
                <td className="no">{i + 1}</td>
                <td><b>{r.kode_unit || '–'}</b></td>
                <td>{r.jenis_alat}</td>
                <td>{r.merk_type || '–'}</td>
                <td>{r.no_seri || '–'}</td>
                <td>{r.kapasitas || '–'}</td>
                <td>{r.lokasi || '–'}</td>
                <td>{r.no_surat || '–'}</td>
                <td>{r.jenis_pemeriksaan || '–'}</td>
                <td>{r.tanggal_uji ? fmtDate(r.tanggal_uji) : '–'}</td>
                <td><b>{fmtDate(r.berlaku_sampai)}</b></td>
                <td>{sisaText(r.st.days)}</td>
                <td><span className={`pill st-${r.st.key}`}>{r.st.label}</span></td>
                <td>{r.penerbit || '–'}</td>
                <td>{r.file_id ? <PdfLink id={r.file_id} page={r.file_page || 1} /> : '–'}</td>
                <td>
                  <Link className="btn sm" href={`/admin/uji-riksa/unit?key=${encodeURIComponent(r.unit_key)}`}>{r.riwayat}× Riwayat</Link>
                  {r.slug && <Link className="btn sm" href={`/admin/riwayat/${r.slug}`}>Unit</Link>}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={16} className="muted" style={{ padding: 18 }}>
                {counts.total ? 'Tidak ada data pada filter ini.' : 'Belum ada data uji riksa. Isi lewat menu Data & Excel (terkunci dengan kata sandi login), atau muat draf dari dokumen sertifikat Anda.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="muted small">Status: Kedaluwarsa bila tanggal berlaku sudah lewat, Segera habis bila sisa {SOON_DAYS} hari atau kurang. Menunjukkan sertifikat terbaru per unit; sertifikat lama tersimpan di Riwayat.</p>
    </>
  );
}
