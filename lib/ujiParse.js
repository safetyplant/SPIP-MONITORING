// Membaca isi teks satu halaman sertifikat uji riksa (suket Disnakertrans atau sertifikat PJK3) menjadi satu baris data.
// Hanya untuk PDF yang berisi teks. PDF hasil scan (gambar) tidak punya teks, jadi diisi manual dengan bantuan tampilan PDF.
const MONTHS = { januari: 1, january: 1, jan: 1, februari: 2, february: 2, feb: 2, maret: 3, march: 3, mar: 3, april: 4, apr: 4, mei: 5, may: 5, juni: 6, june: 6, jun: 6, juli: 7, july: 7, jul: 7, agustus: 8, august: 8, agu: 8, aug: 8, september: 9, sep: 9, sept: 9, oktober: 10, october: 10, okt: 10, oct: 10, november: 11, nopember: 11, nov: 11, desember: 12, december: 12, des: 12, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');

export function parseDateId(s) {
  const t = String(s || '').trim();
  let m = t.match(/(\d{1,2})[\s.\-/]+([A-Za-z]{3,10})[\s.\-/,]+(\d{4})/);
  if (m) {
    const mo = MONTHS[m[2].toLowerCase()];
    if (mo) return `${m[3]}-${pad(mo)}-${pad(+m[1])}`;
  }
  m = t.match(/(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})/);
  if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  return '';
}

const grab = (text, re) => {
  const m = text.match(re);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
};
const DATE = '(\\d{1,2}[ \\t.\\-/]+[A-Za-z]{3,10}[ \\t.\\-/,]+\\d{4}|\\d{1,2}[/.\\-]\\d{1,2}[/.\\-]\\d{4})';

export function parseCertText(raw) {
  const text = String(raw || '').replace(/ /g, ' ');
  const berlaku = parseDateId(grab(text, new RegExp(`(?:Berlaku[ \\t]+sampai|Tanggal[ \\t]+Pemeriksaan[ \\t]+Berikutnya|Pemeriksaan[ \\t]+Berikutnya)[ \\t]*:?[ \\t]*${DATE}`, 'i')));
  if (!berlaku) return null;

  let uji = parseDateId(grab(text, new RegExp(`Tanggal[ \\t]+Pemeriksaan[ \\t]*:[ \\t]*${DATE}`, 'i')));
  if (!uji) uji = parseDateId(grab(text, new RegExp(`pada[ \\t]+tanggal[ \\t]+${DATE}`, 'i')));

  const seriLine = grab(text, /No\.?[ \t]*Seri[ \t]*\/[ \t]*No\.?[ \t]*(?:Unit|Item)[ \t]*:[ \t]*([^\n]+)/i);
  let no_seri = '';
  let kode_unit = '';
  if (seriLine) {
    const parts = seriLine.split('/').map((x) => x.trim());
    no_seri = parts[0] && parts[0] !== '-' ? parts[0] : '';
    kode_unit = (parts.slice(1).join('/') || '').replace(/\s+/g, '');
    if (kode_unit === '-') kode_unit = '';
  } else {
    no_seri = grab(text, /No\.?[ \t]*Seri[ \t]*:[ \t]*([^\n]+)/i);
  }

  const pemeriksaanRaw = grab(text, /Jenis[ \t]+Pemeriksaan[ \t]*:[ \t]*([^\n]+)/i) || (/BERKALA/.test(text) ? 'Berkala' : '');
  const jp = /re-?\s?sertifikasi/i.test(pemeriksaanRaw) ? 'Re-sertifikasi' : /pertama/i.test(pemeriksaanRaw) ? 'Pertama' : /berkala/i.test(pemeriksaanRaw) ? 'Berkala' : '';

  const pjk3 = grab(text, /\(PJK3\)[ \t]+(PT\.?[ \t]+[A-Za-z][A-Za-z ]+?)(?:,|[ \t]+pada|[ \t]+terhadap|\n)/i)
    || grab(text, /(PT\.?[ \t]+(?:Ghani|Ghany)[ \t]+Riksa[ \t]+Darma[ \t]+Technology)/i);
  const dinas = /DINAS[ \t]+TENAGA[ \t]+KERJA/i.test(text) ? 'Disnakertrans' : '';
  const penerbit = [dinas, pjk3 && (dinas ? `PJK3 ${pjk3}` : pjk3)].filter(Boolean).join(' / ');

  return {
    kode_unit,
    jenis_alat: grab(text, /Jenis[ \t]+(?:Alat|objek[ \t]+K3)[ \t]*:[ \t]*([^\n]+)/i),
    merk_type: grab(text, /Merk[ \t]*\/?[ \t]*(?:Type|Model)?[ \t]*:[ \t]*([^\n]+)/i) || grab(text, /Merek[ \t]*\/[ \t]*Type[ \t]*:[ \t]*([^\n]+)/i),
    no_seri,
    kapasitas: grab(text, /Kapasitas[^:\n]*:[ \t]*([^\n]+)/i),
    lokasi: grab(text, /Lokasi(?:[ \t]+Unit)?[ \t]*:[ \t]*([^\n]+)/i),
    no_surat: grab(text, /No\.?[ \t]*(?:Sertifikat|Ket\.?)[ \t]*:?[ \t]*([^\n]+)/i),
    jenis_pemeriksaan: jp,
    tanggal_uji: uji,
    berlaku_sampai: berlaku,
    penerbit,
    catatan: '',
  };
}
