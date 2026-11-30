'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import { JENIS_PEMERIKSAAN, rowErrors, statusOf, sisaText } from '@/lib/ujiShared';
import { SAMPLE } from '@/lib/ujiSample';

const pad = (n) => String(n).padStart(2, '0');
const HEADS = {
  kode_unit: ['kodeunit', 'kodeaset', 'kodealat', 'nounit', 'kode'],
  jenis_alat: ['jenisalat', 'jenisobjekk3', 'jenisobjek', 'jenispesawat', 'jenis', 'equipment', 'alat'],
  merk_type: ['merktype', 'merkmodel', 'merk', 'merek', 'type', 'merekdantype'],
  no_seri: ['noseri', 'noserinounit', 'serialnumber', 'sn'],
  kapasitas: ['kapasitas', 'kapasitasswl', 'swl', 'kapasitasbobotkerja'],
  lokasi: ['lokasi', 'location'],
  no_surat: ['nosurat', 'nosertifikat', 'noket', 'nosuratketerangan', 'nosuket'],
  jenis_pemeriksaan: ['jenispemeriksaan', 'pemeriksaan'],
  tanggal_uji: ['tanggaluji', 'tglujii', 'tanggalpemeriksaan', 'tglpemeriksaan', 'tanggalinspeksi', 'dateinsp'],
  berlaku_sampai: ['berlakusampai', 'masaberlaku', 'expired', 'expdate', 'tanggalpemeriksaanberikutnya', 'nextinsp', 'berlaku'],
  penerbit: ['penerbit', 'pjk3', 'lembaga', 'diterbitkanoleh', 'instansi'],
  catatan: ['catatan', 'keterangan'],
};
const COLS = [
  ['kode_unit', 'Kode unit', 90], ['jenis_alat', 'Jenis alat', 150], ['merk_type', 'Merk / type', 150], ['no_seri', 'No. seri', 120],
  ['kapasitas', 'Kapasitas', 100], ['lokasi', 'Lokasi', 130], ['no_surat', 'No. surat / sertifikat', 170],
];
const norm = (h) => String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
const blank = () => ({ kode_unit: '', jenis_alat: '', merk_type: '', no_seri: '', kapasitas: '', lokasi: '', no_surat: '', jenis_pemeriksaan: 'Berkala', tanggal_uji: '', berlaku_sampai: '', penerbit: '', catatan: '' });

function toIso(v) {
  if (v === '' || v == null) return '';
  if (typeof v === 'number') {
    if (v > 20000 && v < 80000) {
      const d = new Date(Math.round((v - 25569) * 864e5));
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }
    return '';
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})/);
  if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  return '';
}

function mapHeader(h) {
  const n = norm(h);
  if (!n) return null;
  for (const f of Object.keys(HEADS)) if (HEADS[f].includes(n)) return f;
  return null;
}

function parseSheet(wb) {
  const ws = wb.Sheets[wb.SheetNames[0]];
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  let hi = aoa.findIndex((r) => r.filter((c) => mapHeader(c)).length >= 3);
  if (hi < 0) return { rows: [], note: 'Header tidak dikenali. Pakai template dari tombol "Template Excel".' };
  const map = aoa[hi].map(mapHeader);
  const rows = [];
  aoa.slice(hi + 1).forEach((r) => {
    if (!r.some((c) => String(c).trim())) return;
    const o = blank();
    o.jenis_pemeriksaan = '';
    map.forEach((f, i) => {
      if (!f) return;
      o[f] = f === 'tanggal_uji' || f === 'berlaku_sampai' ? toIso(r[i]) : String(r[i] ?? '').trim();
    });
    rows.push(o);
  });
  return { rows, note: '' };
}

export default function UjiEditor({ knownCodes = [], unlocked = true }) {
  const router = useRouter();
  const [rows, setRows] = useState([blank()]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const fileRef = useRef(null);
  const known = useMemo(() => new Set(knownCodes.map((c) => String(c).toUpperCase())), [knownCodes]);

  const view = rows.map((r) => ({ r, err: rowErrors(r), st: statusOf(r.berlaku_sampai) }));
  const nErr = view.filter((v) => v.err.length).length;
  const cnt = { ok: 0, soon: 0, exp: 0 };
  view.forEach((v) => { if (cnt[v.st.key] !== undefined) cnt[v.st.key] += 1; });

  const set = (i, k) => (e) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)));
  const del = (i) => setRows((rs) => (rs.length > 1 ? rs.filter((_, j) => j !== i) : [blank()]));

  async function onFile(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: false });
      const { rows: got, note } = parseSheet(wb);
      if (!got.length) return setMsg({ type: 'err', text: note || 'Tidak ada baris data pada file.' });
      setRows(got.slice(0, 300));
      setMsg({ type: 'ok', text: `${got.length} baris dibaca dari ${f.name}. Periksa dan edit di pratinjau, lalu simpan.` });
    } catch {
      setMsg({ type: 'err', text: 'File tidak bisa dibaca. Pakai .xlsx atau .xls.' });
    }
  }

  async function save() {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/uji-riksa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows }) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 423) {
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan.');
      setMsg({ type: 'ok', text: `${data.saved} sertifikat tersimpan (${data.linked} terhubung ke aset berdasarkan kode unit).` });
      setTimeout(() => router.push('/admin/uji-riksa'), 900);
    } catch (e) {
      setMsg({ type: 'err', text: e.message });
    }
    setBusy(false);
  }

  return (
    <div className="uji-ed">
      <div className="row uji-bar noprint">
        <button type="button" className="btn" onClick={() => setRows((r) => [...r, blank()])}>+ Tambah baris</button>
        <button type="button" className="btn" onClick={() => fileRef.current && fileRef.current.click()}>Impor Excel</button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={onFile} />
        <a className="btn" href="/api/admin/export?type=ujiriksa-template">Template Excel</a>
        <button type="button" className="btn" onClick={() => { setRows(SAMPLE.map((s) => ({ ...s }))); setMsg({ type: 'ok', text: `${SAMPLE.length} draf dari dokumen terlampir dimuat. Periksa semua isian sebelum disimpan, terutama nomor surat dan kode unit.` }); }}>Muat draf dari dokumen terlampir</button>
        <Link className="btn" href="/admin/uji-riksa">Batal</Link>
      </div>

      <div className="uji-sum" aria-live="polite">
        <b>Pratinjau {rows.length} baris</b>
        <span className="pill st-ok">Berlaku {cnt.ok}</span>
        <span className="pill st-soon">Segera habis {cnt.soon}</span>
        <span className="pill st-exp">Kedaluwarsa {cnt.exp}</span>
        {nErr > 0 && <span className="pill st-err">{nErr} baris perlu diperbaiki</span>}
      </div>
      {msg.text && <p className={msg.type === 'ok' ? 'uji-ok' : 'ck-err'} role="status">{msg.text}</p>}

      <div className="tscroll uji-tbl">
        <table>
          <thead>
            <tr>
              <th className="no">No</th>
              {COLS.map(([k, l]) => <th key={k}>{l}</th>)}
              <th>Jenis pemeriksaan</th>
              <th>Tanggal uji</th>
              <th>Berlaku sampai</th>
              <th>Penerbit / PJK3</th>
              <th>Catatan</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {view.map(({ r, err, st }, i) => (
              <tr key={i} className={err.length ? 'uji-bad' : ''}>
                <td className="no">{i + 1}</td>
                {COLS.map(([k, , w]) => (
                  <td key={k}><input style={{ minWidth: w }} value={r[k]} onChange={set(i, k)} aria-label={`${k} baris ${i + 1}`} list={k === 'kode_unit' ? 'uji-codes' : undefined} /></td>
                ))}
                <td>
                  <select value={r.jenis_pemeriksaan} onChange={set(i, 'jenis_pemeriksaan')} aria-label={`jenis pemeriksaan baris ${i + 1}`}>
                    {!JENIS_PEMERIKSAAN.includes(r.jenis_pemeriksaan) && <option value={r.jenis_pemeriksaan}>{r.jenis_pemeriksaan || '(pilih)'}</option>}
                    {JENIS_PEMERIKSAAN.map((j) => <option key={j} value={j}>{j}</option>)}
                  </select>
                </td>
                <td><input type="date" value={r.tanggal_uji} onChange={set(i, 'tanggal_uji')} aria-label={`tanggal uji baris ${i + 1}`} /></td>
                <td><input type="date" value={r.berlaku_sampai} onChange={set(i, 'berlaku_sampai')} aria-label={`berlaku sampai baris ${i + 1}`} /></td>
                <td><input style={{ minWidth: 190 }} value={r.penerbit} onChange={set(i, 'penerbit')} aria-label={`penerbit baris ${i + 1}`} /></td>
                <td><input style={{ minWidth: 170 }} value={r.catatan} onChange={set(i, 'catatan')} aria-label={`catatan baris ${i + 1}`} /></td>
                <td className="uji-st">
                  {err.length ? <span className="pill st-err" title={err.join('. ')}>{err[0]}</span> : (
                    <>
                      <span className={`pill st-${st.key}`}>{st.label}</span>
                      <small>{sisaText(st.days)}</small>
                      {r.kode_unit && !known.has(r.kode_unit.toUpperCase()) && <small className="muted">Kode unit belum ada di Mapping</small>}
                    </>
                  )}
                </td>
                <td><button type="button" className="btn sm" onClick={() => del(i)} aria-label={`Hapus baris ${i + 1}`}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <datalist id="uji-codes">{knownCodes.slice(0, 2000).map((c) => <option key={c} value={c} />)}</datalist>

      <div className="row noprint" style={{ marginTop: 12 }}>
        <button type="button" className="btn primary" disabled={busy || nErr > 0 || !rows.length} onClick={save}>{busy ? 'Menyimpan…' : `Simpan ${rows.length} sertifikat`}</button>
        <span className="muted small">Data baru belum tersimpan sebelum tombol ini ditekan. Baris dengan unit dan tanggal berlaku yang sama diperbarui, tidak digandakan.</span>
      </div>
    </div>
  );
}
