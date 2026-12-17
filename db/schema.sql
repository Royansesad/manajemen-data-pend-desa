-- ============================================================================
-- Sistem Informasi Desa Sukamaju - Skema Database PostgreSQL (Neon)
-- Semua data pribadi disimpan dalam kolom *_enc (AES-256-GCM, format teks
-- "v1.<iv>.<tag>.<ciphertext>"). Gambar berita disimpan terenkripsi di Neon
-- Object Storage bucket gambar; tabel media_files hanya menyimpan metadatanya.
-- Kolom *_bidx adalah blind index (HMAC-SHA256) untuk pencarian/filter tanpa
-- membuka data asli. Kolom search_tokens adalah indeks trigram ter-HMAC (GIN).
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_enc text NOT NULL,
  email_enc text NOT NULL,
  email_bidx text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin', 'admin', 'petugas')),
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  ip_hash text,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS login_attempts (
  id bigserial PRIMARY KEY,
  identifier text NOT NULL,
  success boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_lookup ON login_attempts(identifier, created_at DESC);

CREATE TABLE IF NOT EXISTS media_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stored_name text NOT NULL,
  original_name_enc text,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  purpose text NOT NULL DEFAULT 'news',
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_media_purpose ON media_files(purpose, created_at DESC);

CREATE TABLE IF NOT EXISTS residents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nik_enc text NOT NULL,
  nik_bidx text NOT NULL UNIQUE,
  name_enc text NOT NULL,
  family_card_enc text NOT NULL,
  family_card_bidx text NOT NULL,
  gender_enc text NOT NULL,
  gender_bidx text NOT NULL,
  birth_place_enc text NOT NULL,
  birth_date_enc text NOT NULL,
  birth_year smallint NOT NULL CHECK (birth_year BETWEEN 1900 AND 2100),
  religion_enc text NOT NULL,
  religion_bidx text NOT NULL,
  marital_status_enc text NOT NULL,
  marital_status_bidx text NOT NULL,
  education_enc text NOT NULL,
  education_bidx text NOT NULL,
  occupation_enc text NOT NULL,
  occupation_bidx text NOT NULL,
  blood_type_enc text NOT NULL,
  phone_enc text NOT NULL,
  email_enc text NOT NULL,
  address_enc text NOT NULL,
  rt_enc text NOT NULL,
  rw_enc text NOT NULL,
  hamlet_enc text NOT NULL,
  hamlet_bidx text NOT NULL,
  postal_code_enc text NOT NULL,
  residency_status_enc text NOT NULL,
  residency_status_bidx text NOT NULL,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  search_tokens text[] NOT NULL DEFAULT '{}',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_residents_family_card ON residents(family_card_bidx);
CREATE INDEX IF NOT EXISTS idx_residents_gender ON residents(gender_bidx);
CREATE INDEX IF NOT EXISTS idx_residents_occupation ON residents(occupation_bidx);
CREATE INDEX IF NOT EXISTS idx_residents_hamlet ON residents(hamlet_bidx);
CREATE INDEX IF NOT EXISTS idx_residents_birth_year ON residents(birth_year);
CREATE INDEX IF NOT EXISTS idx_residents_religion ON residents(religion_bidx);
CREATE INDEX IF NOT EXISTS idx_residents_education ON residents(education_bidx);
CREATE INDEX IF NOT EXISTS idx_residents_created ON residents(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_residents_search ON residents USING GIN (search_tokens);

CREATE SEQUENCE IF NOT EXISTS letter_number_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS asset_code_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text NOT NULL UNIQUE,
  type_bidx text NOT NULL,
  applicant_name_enc text NOT NULL,
  applicant_nik_enc text NOT NULL,
  applicant_nik_bidx text NOT NULL,
  applicant_address_enc text NOT NULL,
  applicant_phone_enc text NOT NULL,
  purpose_enc text NOT NULL,
  notes_enc text NOT NULL,
  status text NOT NULL DEFAULT 'diajukan' CHECK (status IN ('diajukan', 'diproses', 'disetujui', 'ditolak')),
  letter_number_enc text,
  rejection_reason_enc text,
  search_tokens text[] NOT NULL DEFAULT '{}',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_letters_status ON letters(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_letters_type ON letters(type_bidx);
CREATE INDEX IF NOT EXISTS idx_letters_nik ON letters(applicant_nik_bidx);
CREATE INDEX IF NOT EXISTS idx_letters_created ON letters(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_letters_search ON letters USING GIN (search_tokens);

CREATE TABLE IF NOT EXISTS news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_enc text NOT NULL,
  excerpt_enc text NOT NULL,
  content_enc text NOT NULL,
  category_bidx text NOT NULL,
  cover_media_id uuid REFERENCES media_files(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_pinned boolean NOT NULL DEFAULT false,
  author_id uuid REFERENCES users(id) ON DELETE SET NULL,
  published_at timestamptz,
  search_tokens text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_news_status ON news(status, published_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_category ON news(category_bidx);
CREATE INDEX IF NOT EXISTS idx_news_search ON news USING GIN (search_tokens);

CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_enc text NOT NULL,
  code_bidx text NOT NULL UNIQUE,
  name_enc text NOT NULL,
  category_bidx text NOT NULL,
  condition_bidx text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_enc text NOT NULL,
  location_name_enc text NOT NULL,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  acquisition_date_enc text NOT NULL,
  notes_enc text NOT NULL,
  search_tokens text[] NOT NULL DEFAULT '{}',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category_bidx);
CREATE INDEX IF NOT EXISTS idx_assets_condition ON assets(condition_bidx);
CREATE INDEX IF NOT EXISTS idx_assets_created ON assets(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_assets_search ON assets USING GIN (search_tokens);
SELECT setval(
  'asset_code_seq',
  GREATEST((SELECT last_value FROM asset_code_seq), (SELECT COUNT(*) FROM assets), 1),
  EXISTS (SELECT 1 FROM assets) OR (SELECT is_called FROM asset_code_seq)
);

CREATE TABLE IF NOT EXISTS asset_history (
  id bigserial PRIMARY KEY,
  asset_id uuid REFERENCES assets(id) ON DELETE SET NULL,
  asset_code_enc text NOT NULL,
  asset_name_enc text NOT NULL,
  action text NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  changes_enc text NOT NULL,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_name_enc text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_asset_history_asset ON asset_history(asset_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_asset_history_created ON asset_history(created_at DESC);

CREATE TABLE IF NOT EXISTS activity_logs (
  id bigserial PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_name_enc text NOT NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  detail_enc text,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
