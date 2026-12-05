import { db } from './db';

// Riwayat inspeksi per pengawas (NRP) dan peringkatnya. Sumber: tabel inspections (checklist lewat QR) dan finding_log (perbaikan).
export async function loadPengawas({ from, to, d = '', k = '', j = '', q = '', n = '' }) {
  const params = [from, to];
  const cond = [];
  const add = (sql, v) => { params.push(v); cond.push(sql.replace('?', `$${params.length}`)); };
  if (d) add('a.distrik = ?', d);
  if (k) add('a.kategori = ?', k);
  if (j) add('a.jenis = ?', j);
  const filt = cond.length ? ` AND ${cond.join(' AND ')}` : '';
  const sql = db();

  const rows = await sql.query(
    `SELECT i.id, i.inspected_on::text AS tgl, i.nrp, i.inspector_name AS nama, i.result,
            (SELECT COUNT(*)::int FROM jsonb_array_elements(i.items) e WHERE e->>'r' = 'tem') AS tem,
            a.slug, a.kode_aset, a.kategori, a.jenis, a.detail_jenis, a.lokasi, i.template_key
       FROM inspections i JOIN assets a ON a.id = i.asset_id
      WHERE i.kind = 'inspeksi' AND i.inspected_on BETWEEN $1::date AND $2::date${filt}
      ORDER BY i.inspected_on DESC, i.id DESC
      LIMIT 20000`,
    params
  );
  const fl = await sql.query(
    `SELECT nrp, COUNT(*) FILTER (WHERE status = 'progres')::int AS prog, COUNT(*) FILTER (WHERE status = 'closing')::int AS clos
       FROM finding_log WHERE logged_on BETWEEN $1::date AND $2::date GROUP BY nrp`, [from, to]);
  const act = new Map(fl.map((x) => [x.nrp, x]));

  const needle = String(q || '').trim().toLowerCase();
  const by = new Map();
  rows.forEach((r) => {
    const key = String(r.nrp || '').toUpperCase();
    if (!by.has(key)) by.set(key, { nrp: key, nama: r.nama, inspeksi: 0, unit: new Set(), hari: new Set(), tem: 0, dgTem: 0, terakhir: '' });
    const g = by.get(key);
    g.inspeksi += 1;
    g.unit.add(r.slug);
    g.hari.add(r.tgl);
    g.tem += r.tem;
    if (r.tem > 0) g.dgTem += 1;
    if (r.tgl > g.terakhir) { g.terakhir = r.tgl; g.nama = r.nama; }
  });
  let rank = Array.from(by.values()).map((g) => ({ ...g, unit: g.unit.size, hari: g.hari.size, prog: (act.get(g.nrp) || {}).prog || 0, clos: (act.get(g.nrp) || {}).clos || 0 }));
  if (needle) rank = rank.filter((g) => `${g.nama} ${g.nrp}`.toLowerCase().includes(needle));
  rank.sort((a, b) => b.inspeksi - a.inspeksi || b.unit - a.unit || b.hari - a.hari || (a.terakhir < b.terakhir ? 1 : -1) || a.nama.localeCompare(b.nama, 'id'));
  rank = rank.map((g, i) => ({ ...g, rank: i + 1 }));

  const nrp = String(n || '').toUpperCase();
  let hist = rows.filter((r) => (nrp ? String(r.nrp).toUpperCase() === nrp : true));
  if (needle && !nrp) hist = hist.filter((r) => `${r.nama} ${r.nrp}`.toLowerCase().includes(needle));
  return { rank, hist, total: rows.length, pengawas: by.size };
}
