import AdminNav from '@/components/AdminNav';
import UjiTicker from '@/components/UjiTicker';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

export default function AdminLayout({ children }) {
  return (
    <>
      <AdminNav />
      <UjiTicker />
      <main className="wrap page">{children}</main>
    </>
  );
}
