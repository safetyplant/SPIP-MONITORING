import Link from 'next/link';
import PrintButton from '@/components/PrintButton';
import ChecklistEditor from '@/components/ChecklistEditor';
import { LockScreen, RelockButton } from '@/components/MappingLock';
import { isUnlocked } from '@/lib/guard';
import { loadTemplates } from '@/lib/checklistStore';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Daftar checklist' };

export default async function Page({ searchParams }) {
  const edit = String((searchParams && searchParams.edit) || '') === '1';
  if (edit && !(await isUnlocked())) {
    return <LockScreen title="Edit checklist terkunci" hint="Masukkan kata sandi yang sama dengan kata sandi login untuk mengubah atau menambah checklist." />;
  }
  const list = await loadTemplates({ withHidden: edit });

  if (edit) {
    return (
      <>
        <div className="page-h row spread">
          <h1>Edit checklist</h1>
          <div className="row">
            <Link className="btn" href="/admin/checklist">Selesai edit</Link>
            <RelockButton />
          </div>
        </div>
        <ChecklistEditor templates={list.map((t) => ({ k: t.k, n: t.n, ref: t.ref || '', q: t.q, kw: t.kw || '', src: t.src, hidden: !!t.hidden, ver: t.ver || '' }))} />
        <p className="muted small">Perubahan langsung berlaku di halaman checklist yang dibuka lewat QR. Inspeksi yang sudah tersimpan tidak berubah. Poin berupa draf acuan, cocokkan dengan SOP perusahaan.</p>
      </>
    );
  }

  return (
    <>
      <div className="page-h">
        <div className="row spread">
          <div>
            <h1>Daftar checklist per item</h1>
            <p className="muted">{list.length} checklist. Dipilih otomatis sesuai jenis aset, dan bisa diganti saat inspeksi.</p>
          </div>
          <div className="row noprint">
            <Link className="btn primary" href="/admin/checklist?edit=1">Mode edit / tambah</Link>
            <PrintButton label="Cetak" />
          </div>
        </div>
      </div>
      <div className="stack">
        {list.map((t) => (
          <details className="card tpl" key={t.k}>
            <summary>
              <span>{t.n}</span>
              <span className="muted small">{t.q.length} poin</span>
            </summary>
            {t.ref ? <p className="muted small"><b>Dasar regulasi / acuan:</b> {t.ref}</p> : null}
            <ol>
              {t.q.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </details>
        ))}
      </div>
      <p className="muted small">Poin pemeriksaan ini draf awal. Cocokkan dengan SOP, standar pabrikan, dan ketentuan perusahaan sebelum dijadikan acuan resmi. Untuk mengubahnya, buka Mode edit (kata sandi login).</p>
    </>
  );
}
