'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Logos from '@/components/Logos';

const I = (d) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const ICON = {
  dash: I(<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>),
  ach: I(<><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>),
  map: I(<><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
  his: I(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  tem: I(<><path d="M12 3l10 18H2L12 3z" /><path d="M12 10v4M12 17.5v.01" /></>),
  qr: I(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4" /></>),
  pga: I(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M17 11l1.8 1.8L22 9.5" /></>),
  chk: I(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 9l2 2 3-3M8 16h8" /></>),
  uji: I(<><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>),
  xls: I(<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6z" /><path d="M14 3v6h6M9 14l4 4M13 14l-4 4" /></>),
};

const ITEMS = [
  ['/admin', 'Dashboard', 'Dashboard Summary SPIP', 'dash'],
  ['/admin/achievement', 'Achievement', 'Achievement SPIP', 'ach'],
  ['/admin/mapping', 'Mapping', 'Mapping Detail Jenis & Lokasi', 'map'],
  ['/admin/riwayat', 'Riwayat', 'Riwayat inspeksi', 'his'],
  ['/admin/temuan', 'Temuan', 'Temuan', 'tem'],
  ['/admin/pengawas', 'Pengawas', 'Pengawas', 'pga'],
  ['/admin/qr', 'QR', 'QR aset', 'qr'],
  ['/admin/checklist', 'Checklist', 'Daftar checklist', 'chk'],
  ['/admin/uji-riksa', 'Uji Riksa', 'Uji riksa peralatan', 'uji'],
  ['/admin/import', 'Data & Excel', 'Data & Excel', 'xls'],
];

export default function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  const navRef = useRef(null);

  // Menu aktif digeser ke tengah layar (penting di HP).
  useEffect(() => {
    const el = navRef.current && navRef.current.querySelector('.on');
    if (el && navRef.current.scrollWidth > navRef.current.clientWidth) {
      navRef.current.scrollTo({ left: el.offsetLeft - navRef.current.clientWidth / 2 + el.clientWidth / 2, behavior: 'auto' });
    }
  }, [path]);

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <header className="topbar tb2">
      <div className="tb2-in">
        <div className="tb2-left"><Logos size="xs" /></div>
        <nav className="tb2-nav" aria-label="Menu admin" ref={navRef}>
          {ITEMS.map(([href, label, title, ic]) => {
            const on = href === '/admin' ? path === href : path.startsWith(href);
            return (
              <Link key={href} href={href} title={title} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
                {ICON[ic]}<span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <button type="button" className="tb2-circle" onClick={logout} aria-label="Keluar" title="Keluar">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
        </button>
      </div>
    </header>
  );
}
