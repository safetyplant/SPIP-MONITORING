import Link from 'next/link';
import FilterForm from '@/components/FilterForm';
import KatBadge from '@/components/KatBadge';
import { filterOptions, parseFilters } from '@/lib/stats';
import { loadPengawas } from '@/lib/pengawas';
import { fmtDate } from '@/lib/format';
import { qs } from '@/lib/qs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Pengawas' };

const PAGE = 40;
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const MEDAL = ['🥇', '🥈', '🥉'];

export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const f = parseFilters(sp);
  const q = one(sp.q).trim().slice(0, 60);
  const n = one(sp.n).trim().toUpperCase().slice(0, 20);
  const page = Math.max(1, parseInt(one(sp.page), 10) || 1);
  const [options, data] = await Promise.all([filterOptions(), loadPengawas({ from: f.from, to: f.to, d: f.d, k: f.k, j: f.j, q, n })]);

  const keep = { start: f.start, end: f.end, d: f.d, k: f.k, j: f.j, q, n };
  const pages = Math.max(1, Math.ceil(data.hist.length / PAGE));
  const rows = data.hist.slice((page - 1) * PAGE, page * PAGE);
  const max = data.rank[0]?.inspeksi || 1;
  const sel = n ? data.rank.find((g) => g.nrp === n) : null;

  return (
    <>
      <FilterForm f={f} options={options} action="/admin/pengawas">
        <label className="field">
          <span>Cari pengawas</span>
          <input type="search" name="q" defaultValue={q} placeholder="nama atau NRP…" />
        </label>
      </FilterForm>

      <section className="kpis">
        <div className="tile" style={{ '--tc': 'var(--teal)' }}><div className="tile-l">Pengawas aktif</div><div className="tile-v">{data.pengawas.toLocaleString('id-ID')}</div><div className="tile-s">NRP berbeda yang menginspeksi</div></div>
        <div className="tile" style={{ '--tc': 'var(--lime-2)' }}><div className="tile-l">Total inspeksi</div><div className="tile-v">{data.total.toLocaleString('id-ID')}</div><div className="tile-s">pengisian checklist</div></div>
        <div className="tile" style={{ '--tc': 'var(--c-tem)' }}><div className="tile-l">Peringkat 1</div><div className="tile-v tile-v-sm">{data.rank[0] ? data.rank[0].nama : '–'}</div><div className="tile-s">{data.rank[0] ? `${data.rank[0].inspeksi} inspeksi · ${data.rank[0].unit} unit` : ''}</div></div>
      </section>

      <h2 className="sec">Peringkat pengawas (jumlah inspeksi)</h2>
      {data.rank.length ? (
        <div className="tscroll">
          <table className="gt-fit">
            <thead>
              <tr>
                <th className="no">Peringkat</th><th className="l">Pengawas</th><th>Inspeksi</th><th>Unit berbeda</th><th>Hari inspeksi</th>
                <th>Inspeksi bertemuan</th><th>Poin temuan</th><th>Progres dicatat</th><th>Closing dicatat</th><th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {data.rank.slice(0, 30).map((g) => (
                <tr key={g.nrp} className={g.nrp === n ? 'row-on' : ''}>
                  <td className="no"><span className="rk-medal">{MEDAL[g.rank - 1] || g.rank}</span></td>
                  <td className="l"><Link href={`/admin/pengawas${qs({ ...keep, n: g.nrp, page: '' })}`}><b>{g.nama}</b></Link><br /><span className="muted small">NRP {g.nrp}</span></td>
                  <td className="rk-cell"><b>{g.inspeksi}</b><span className="pg-bar"><i style={{ width: `${Math.max(4, Math.round((g.inspeksi / max) * 100))}%` }} /></span></td>
                  <td>{g.unit}</td><td>{g.hari}</td><td>{g.dgTem}</td><td>{g.tem}</td><td>{g.prog}</td><td>{g.clos}</td>
                  <td className="nowrap">{fmtDate(g.terakhir)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="card empty"><p className="muted">Belum ada inspeksi pada filter ini.</p></div>}

      <h2 className="sec">
        Riwayat inspeksi{sel ? ` · ${sel.nama}` : ''} ({data.hist.length.toLocaleString('id-ID')})
        {n ? <> <Link className="chip-x" href={`/admin/pengawas${qs({ ...keep, n: '', page: '' })}`}>NRP {n} ✕ tampilkan semua</Link></> : null}
      </h2>
      {rows.length ? (
        <div className="tscroll">
          <table className="gt-fit">
            <thead>
              <tr><th className="no">No</th><th className="l">Tanggal</th><th className="l">Pengawas</th><th className="l">Kode unit</th><th className="l">Item</th><th className="l">Lokasi</th><th>Hasil</th><th>Temuan</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id}>
                  <td className="no">{(page - 1) * PAGE + i + 1}</td>
                  <td className="l nowrap">{fmtDate(r.tgl)}</td>
                  <td className="l"><Link href={`/admin/pengawas${qs({ ...keep, n: String(r.nrp).toUpperCase(), page: '' })}`}><b>{r.nama}</b></Link><br /><span className="muted small">NRP {r.nrp}</span></td>
                  <td className="l nowrap"><b>{r.kode_aset || '–'}</b></td>
                  <td className="l"><KatBadge kategori={r.kategori} /> <Link href={`/admin/riwayat/${r.slug}`}>{r.detail_jenis || r.jenis}</Link></td>
                  <td className="l">{r.lokasi}</td>
                  <td><span className={`pill ${r.tem ? 'warn' : 'ok'}`}>{r.tem ? 'Temuan' : 'Sesuai'}</span></td>
                  <td>{r.tem || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="pager">
        {page > 1 ? <Link className="btn" href={`/admin/pengawas${qs({ ...keep, page: page - 1 })}`}>Sebelumnya</Link> : <span />}
        <span className="muted small">Halaman {page} dari {pages}</span>
        {page < pages ? <Link className="btn" href={`/admin/pengawas${qs({ ...keep, page: page + 1 })}`}>Berikutnya</Link> : <span />}
      </div>
    </>
  );
}
