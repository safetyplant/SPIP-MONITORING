// Unggah dan ambil PDF per potongan supaya file besar (scan) tidak terhalang batas body 6 MB.
export const MAX_PDF = 25 * 1024 * 1024;
const CHUNK = 3 * 1024 * 1024;

export async function uploadPdf(file) {
  let id = null;
  for (let off = 0, part = 0; off < file.size || part === 0; off += CHUNK, part += 1) {
    const headers = { 'x-filename': encodeURIComponent(file.name), 'x-part': String(part) };
    if (id) headers['x-id'] = String(id);
    const res = await fetch('/api/admin/uji-riksa/pdf', { method: 'POST', headers, body: file.slice(off, off + CHUNK) });
    if (res.status === 423) return { locked: true };
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'Gagal mengunggah PDF.');
    id = d.id;
  }
  return { id };
}

// Mengembalikan blob URL PDF (diambil per potongan).
export async function fetchPdfUrl(id) {
  const m = await (await fetch(`/api/admin/uji-riksa/pdf?id=${id}&meta=1`, { cache: 'no-store' })).json();
  if (!m.size) throw new Error('File tidak ditemukan.');
  const parts = [];
  for (let i = 0; i * m.chunk < m.size; i += 1) {
    const r = await fetch(`/api/admin/uji-riksa/pdf?id=${id}&part=${i}`, { cache: 'no-store' });
    if (!r.ok) throw new Error('Gagal mengambil PDF.');
    parts.push(await r.arrayBuffer());
  }
  return URL.createObjectURL(new Blob(parts, { type: 'application/pdf' }));
}
