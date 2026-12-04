import Link from 'next/link';
import FilterForm from '@/components/FilterForm';
import KatBadge from '@/components/KatBadge';
import { filterOptions, parseFilters } from '@/lib/stats';
import { loadTemuan, temuanParams } from '@/lib/temuan';
import { fmtDate } from '@/lib/format';
import { qs } from '@/lib/qs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Temuan' };

const PAGE = 40;
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

function Bar({ v, max }) {
  return <span className="rk-bar"><i style={{ width: `${Math.max(4, Math.round((v / (max || 1)) * 100))}%` }} /></span>;
}

// Tabel peringkat berukuran sama (10 baris, kolom sama lebar) supaya dua tabel sejajar rapi.
function RankBox({ title, head, rows }) {
  const pad = Array.from({ length: Math.max(0, 10 - rows.length) });
  return (
    <div className="rk-box">
      <h2 className="sec">{title}</h2>
      <div className="tscroll">
        <table className="gt-fit rk-fixed">
          <colgroup><col style={{ width: 44 }} /><col /><col style={{ width: 76 }} /><col style={{ width: 92 }} /><col style={{ width: 100 }} /></colgroup>
          <thead><tr><th className="no">{head[0]}</th><th className="l">{head[1]}</th><th>{head[2]}</th><th>{head[3]}</th><th>{head[4]}</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}><td className="no">{r[0]}</td><td className="l">{r[1]}</td><td><b>{r[2]}</b></td><td>{r[3]}</td><td className="nowrap">{r[4]}</td></tr>
            ))}
            {pad.map((_, i) => <tr key={`p${i}`} className="rk-pad"><td className="no">&nbsp;</td><td className="l" /><td /><td /><td /></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const f = parseFilters(sp); // periode bawaan: year to date
  const tp = temuanParams(sp);
  const page = Math.max(1, parseInt(one(sp.page), 10) || 1);
  const [options, data] = await Promise.all([filterOptions(), loadTemuan({ start: f.start, end: f.end, ...tp, k: f.k || tp.k, j: f.j || tp.j, d: f.d || tp.d })]);

  const pages = Math.max(1, Math.ceil(data.detail.length / PAGE));
  const rows = data.detail.slice((page - 1) * PAGE, page * PAGE);
  const top = data.poinRank.slice(0, 15);
  const fuPct = data.total ? ((data.total - data.menunggu) / data.total) * 100 : 0;
  const maxP = top[0]?.jumlah || 1;
  const keep = { start: f.start, end: f.end, k: f.k, j: f.j, d: f.d, st: tp.st, q: tp.q };

  return (
    <>
      <FilterForm f={f} options={options} action="/admin/temuan">
        <label className="field">
          <span>Status</span>
          <select name="st" defaultValue={tp.st}>
            <option value="">Semua</option>
            <option value="menunggu">Menunggu tindak lanjut</option>
            <option value="selesai">Sudah ditindaklanjuti</option>
          </select>
        </label>
        <label className="field">
          <span>Cari</span>
          <input type="search" name="q" defaultValue={tp.q} placeholder="pemeriksa, kode unit, poin…" />
        </label>
      </FilterForm>

      <div className="row noprint" style={{ margin: '4px 0 10px' }}>
        <Link className="btn danger" href={`/admin/tag${qs({ all: 1, start: f.start, end: f.end, k: f.k, j: f.j, d: f.d, q: tp.q })}`} target="_blank">Cetak semua tag peralatan rusak (menunggu)</Link>
      </div>

      <section className="kpis kpis5">
        <div className="tile" style={{ '--tc': 'var(--c-tem)' }}><div className="tile-l">Total temuan</div><div className="tile-v">{data.total.toLocaleString('id-ID')}</div><div className="tile-s">poin berstatus Temuan</div></div>
        <div className="tile" style={{ '--tc': 'var(--teal)' }}><div className="tile-l">Unit terdampak</div><div className="tile-v">{data.unitCount.toLocaleString('id-ID')}</div><div className="tile-s">kode unit / item berbeda</div></div>
        <div className="tile" style={{ '--tc': 'var(--c-belum)' }}><div className="tile-l">Menunggu tindak lanjut</div><div className="tile-v">{data.menunggu.toLocaleString('id-ID')}</div><div className="tile-s">{(100 - fuPct).toFixed(1).replace('.', ',')}% dari {data.total.toLocaleString('id-ID')} temuan</div></div>
        <div className="tile" style={{ '--tc': '#0d9488' }}>
          <div className="tile-l">Persentase tindak lanjut</div>
          <div className="tile-v">{fuPct.toFixed(1).replace('.', ',')}%</div>
          <div className="tile-s">{(data.total - data.menunggu).toLocaleString('id-ID')} dari {data.total.toLocaleString('id-ID')} sudah ditindaklanjuti</div>
          <div className="fu-meter" aria-hidden="true"><i style={{ width: `${fuPct}%` }} /></div>
        </div>
        <div className="tile" style={{ '--tc': 'var(--lime-2)' }}><div className="tile-l">Temuan teratas</div><div className="tile-v tile-v-sm">{top[0] ? top[0].label : '–'}</div><div className="tile-s">{top[0] ? `${top[0].jumlah}× di ${top[0].unit} unit` : ''}</div></div>
      </section>

      {!data.total && <div className="card empty"><p className="muted">Tidak ada temuan pada periode dan filter ini.</p></div>}

      {data.total > 0 && (
        <>
          <h2 className="sec">Peringkat poin temuan (terbanyak dan tersering)</h2>
          <div className="tscroll">
            <table className="gt-fit">
              <thead>
                <tr>
                  <th className="no">Peringkat</th>
                  <th className="l">Poin temuan</th>
                  <th>Jumlah temuan</th>
                  <th>Unit terdampak</th>
                  <th>Menunggu</th>
                  <th>Terakhir</th>
                </tr>
              </thead>
              <tbody>
                {top.map((g) => (
                  <tr key={g.key}>
                    <td className="no">{g.rank}</td>
                    <td className="l"><b>{g.label}</b></td>
                    <td className="rk-cell"><b>{g.jumlah}</b><Bar v={g.jumlah} max={maxP} /></td>
                    <td>{g.unit}</td>
                    <td>{g.menunggu}</td>
                    <td className="nowrap">{fmtDate(g.terakhir)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rk-two">
            <RankBox title="Peringkat jenis / detail jenis" head={['No', 'Jenis (kategori)', 'Temuan', 'Unit', 'Terakhir']}
              rows={data.jenisRank.slice(0, 10).map((g) => [g.rank, g.label, g.jumlah, g.unit, fmtDate(g.terakhir)])} />
            <RankBox title="Unit paling sering temuan" head={['No', 'Kode unit · item', 'Temuan', 'Menunggu', 'Terakhir']}
              rows={data.unitRank.slice(0, 10).map((g) => [g.rank, <Link key={g.key} href={`/admin/riwayat/${g.key}`}>{g.label}</Link>, g.jumlah, g.menunggu, fmtDate(g.terakhir)])} />
          </div>

          <h2 className="sec">Daftar temuan ({data.detail.length.toLocaleString('id-ID')})</h2>
          <div className="tscroll">
            <table className="gt-fit">
              <thead>
                <tr>
                  <th className="no">No</th>
                  <th className="l">Tanggal temuan</th>
                  <th className="l">Kode unit</th>
                  <th className="l">Item</th>
                  <th className="l">Lokasi</th>
                  <th className="l">Poin temuan</th>
                  <th className="l">Keterangan</th>
                  <th className="l">Pemeriksa</th>
                  <th>Peringkat · frekuensi</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.slug}-${r.tgl}-${i}-${r.poin}`}>
                    <td className="no">{(page - 1) * PAGE + i + 1}</td>
                    <td className="l nowrap">{fmtDate(r.tgl)}</td>
                    <td className="l nowrap"><b>{r.kode_aset || '–'}</b></td>
                    <td className="l"><KatBadge kategori={r.kategori} /> <span className="cellname">{r.detail_jenis || r.jenis}</span></td>
                    <td className="l">{r.lokasi}</td>
                    <td className="l">{r.poin}</td>
                    <td className="l">{r.ket || '–'}</td>
                    <td className="l"><b>{r.pemeriksa}</b>{r.nrp && r.nrp !== '–' ? <><br /><span className="muted small">NRP {r.nrp}</span></> : null}</td>
                    <td className="nowrap">#{r.rank} · {r.frek}×</td>
                    <td><span className={`pill ${r.selesai ? 'ok' : 'warn'}`}>{r.selesai ? 'Selesai' : 'Menunggu'}</span></td>
                    <td className="nowrap">
                      <Link className="btn sm" href={`/i/${r.slug}`} target="_blank">Buka</Link>{' '}
                      {!r.selesai ? <Link className="btn sm danger" href={`/admin/tag?slug=${r.slug}`} target="_blank" title="Cetak tag peralatan rusak">Tag rusak</Link> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pager">
            {page > 1 ? <Link className="btn" href={`/admin/temuan${qs({ ...keep, page: page - 1 })}`}>Sebelumnya</Link> : <span />}
            <span className="muted small">Halaman {page} dari {pages}</span>
            {page < pages ? <Link className="btn" href={`/admin/temuan${qs({ ...keep, page: page + 1 })}`}>Berikutnya</Link> : <span />}
          </div>
        </>
      )}
    </>
  );
}
