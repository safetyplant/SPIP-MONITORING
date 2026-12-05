// Dijalankan sekali saat server Next.js mulai. Memastikan kolom baru ada di database lama,
// sehingga pembaruan aplikasi tidak gagal bila migrasi SQL lupa dijalankan.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.DATABASE_URL) return;
  try {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    await sql.query("ALTER TABLE assets ADD COLUMN IF NOT EXISTS kode_aset TEXT NOT NULL DEFAULT ''");
    await sql.query('CREATE INDEX IF NOT EXISTS assets_kode_idx ON assets (kode_aset)');
    await sql.query(`CREATE TABLE IF NOT EXISTS uji_riksa (
      id BIGSERIAL PRIMARY KEY, unit_key TEXT NOT NULL,
      asset_id BIGINT REFERENCES assets(id) ON DELETE SET NULL,
      kode_unit TEXT NOT NULL DEFAULT '', jenis_alat TEXT NOT NULL DEFAULT '', merk_type TEXT NOT NULL DEFAULT '',
      no_seri TEXT NOT NULL DEFAULT '', kapasitas TEXT NOT NULL DEFAULT '', lokasi TEXT NOT NULL DEFAULT '',
      no_surat TEXT NOT NULL DEFAULT '', jenis_pemeriksaan TEXT NOT NULL DEFAULT '',
      tanggal_uji DATE, berlaku_sampai DATE NOT NULL, penerbit TEXT NOT NULL DEFAULT '', catatan TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await sql.query('CREATE UNIQUE INDEX IF NOT EXISTS uji_riksa_uniq ON uji_riksa (unit_key, berlaku_sampai)');
    await sql.query('CREATE INDEX IF NOT EXISTS uji_riksa_asset_idx ON uji_riksa (asset_id)');
    await sql.query('CREATE INDEX IF NOT EXISTS uji_riksa_exp_idx ON uji_riksa (berlaku_sampai)');
    await sql.query('CREATE TABLE IF NOT EXISTS uji_riksa_file (id BIGSERIAL PRIMARY KEY, filename TEXT NOT NULL, size_bytes INTEGER NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())');
    await sql.query('ALTER TABLE uji_riksa ADD COLUMN IF NOT EXISTS file_id BIGINT REFERENCES uji_riksa_file(id) ON DELETE SET NULL');
    await sql.query('ALTER TABLE uji_riksa ADD COLUMN IF NOT EXISTS file_page INTEGER');
    await sql.query(`CREATE TABLE IF NOT EXISTS checklist_custom (
      k TEXT PRIMARY KEY, n TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', q JSONB NOT NULL DEFAULT '[]', kw TEXT NOT NULL DEFAULT '',
      hidden BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await sql.query(`CREATE TABLE IF NOT EXISTS finding_log (
      id BIGSERIAL PRIMARY KEY, fid TEXT NOT NULL, asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      status TEXT NOT NULL, logged_on DATE NOT NULL, nrp TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await sql.query('CREATE INDEX IF NOT EXISTS finding_log_fid_idx ON finding_log (fid, logged_on)');
    await sql.query('CREATE INDEX IF NOT EXISTS finding_log_asset_idx ON finding_log (asset_id)');
    await sql.query('CREATE INDEX IF NOT EXISTS finding_log_nrp_idx ON finding_log (nrp)');
    // Indeks untuk mempercepat dashboard, riwayat, dan temuan.
    await sql.query('CREATE INDEX IF NOT EXISTS inspections_kind_date_idx ON inspections (kind, inspected_on)');
    await sql.query('CREATE INDEX IF NOT EXISTS inspections_asset_kind_idx ON inspections (asset_id, kind, inspected_on DESC)');
  } catch (e) {
    console.error('Migrasi otomatis gagal (jalankan db/migrations/002 dan 003 manual):', e && e.message);
  }
}
