'use client';

import { useState } from 'react';
import PptExport from '@/components/PptExport';

const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};

// Pusat unduhan: laporan PPT dan Excel dikumpulkan di satu tempat. QR per unit diunduh dari menu QR.
export default function DownloadCenter({ options, year, today }) {
  const [f, setF] = useState({ start: `${year}-01-01`, end: today, d: '', k: '', j: '', y: String(year) });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const base3 = { d: f.d, k: f.k, j: f.j };
  const period = { ...base3, start: f.start, end: f.end };

  return (
    <section className="card dl">
      <h2>Pusat unduhan</h2>
      <p className="muted">Semua unduhan laporan ada di sini. Atur filter, lalu pilih laporan. PPT tampil di pratinjau yang bisa diedit sebelum diunduh.</p>

      <div className="filter-grid" style={{ margin: '10px 0' }}>
        <label className="field"><span>Mulai</span><input type="date" value={f.start} onChange={set('start')} /></label>
        <label className="field"><span>Sampai</span><input type="date" value={f.end} onChange={set('end')} /></label>
        <label className="field"><span>Distrik</span>
          <select value={f.d} onChange={set('d')}><option value="">Semua</option>{options.d.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label className="field"><span>Kelompok</span>
          <select value={f.k} onChange={set('k')}><option value="">Semua</option>{options.k.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label className="field"><span>Jenis</span>
          <select value={f.j} onChange={set('j')}><option value="">Semua</option>{options.j.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label className="field"><span>Tahun riwayat</span><input type="number" min="2000" max="2100" value={f.y} onChange={set('y')} /></label>
      </div>

      <h3>Laporan PPT</h3>
      <div className="row">
        <PptExport query={qs({ type: 'dashboard', ...period })} label="Dashboard" />
        <PptExport query={qs({ type: 'achievement', ...period })} label="Achievement" />
        <PptExport query={qs({ type: 'temuan', ...period })} label="Temuan" />
        <PptExport query={qs({ type: 'riwayat', ...base3, y: f.y })} label="Riwayat inspeksi" />
        <PptExport query={qs({ type: 'mapping', ...base3 })} label="Mapping aset" />
        <PptExport query={qs({ type: 'qr', ...base3 })} label="QR semua aset (PPT)" />
        <PptExport query="?type=checklist" label="Daftar checklist" />
        <PptExport query="?type=ujiriksa" label="Uji riksa" />
      </div>

      <h3>Excel</h3>
      <div className="row">
        <a className="btn" href="/api/admin/export?type=template">Template impor</a>
        <a className="btn" href="/api/admin/export?type=assets">Data aset + link checklist</a>
        <a className="btn" href="/api/admin/export?type=inspections">Riwayat inspeksi (dengan NRP)</a>
        <a className="btn" href="/api/admin/export?type=checklists">Daftar checklist</a>
        <a className="btn" href="/api/admin/export?type=ujiriksa">Uji riksa</a>
        <a className="btn" href="/api/admin/export?type=ujiriksa-template">Template uji riksa</a>
      </div>
    </section>
  );
}
