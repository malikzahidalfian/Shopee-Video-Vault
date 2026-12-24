-- ============================================================================
-- SHOPEE VIDEO VAULT - SUPABASE DATABASE & STORAGE SETUP
-- Jalankan seluruh script ini sekali saja di Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Tabel Akun Shopee
create table if not exists public.shopee_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  username text default '',
  color text not null default '#ee4d2d',
  operator_email text default '',
  created_at timestamptz not null default now()
);

-- 2. Tabel Jadwal Video
create table if not exists public.scheduled_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.shopee_accounts(id) on delete cascade,
  scheduled_date date not null,
  title text not null,
  caption text default '',
  product_link text default '',
  video_path text,
  file_name text,
  file_size bigint not null default 0,
  thumbnail_data text,
  status text not null default 'pending' check (status in ('pending', 'posted')),
  posted_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2b. Tabel Video Facebook Ads (Video + Link Shopee)
create table if not exists public.fb_ads_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  shopee_link text not null default '',
  notes text default '',
  video_path text,
  file_name text,
  file_size bigint not null default 0,
  thumbnail_data text,
  created_at timestamptz not null default now()
);

-- Index untuk mempercepat query kalender, akun, dan FB Ads
create index if not exists idx_shopee_accounts_user_id on public.shopee_accounts(user_id);
create index if not exists idx_shopee_accounts_operator_email on public.shopee_accounts(lower(operator_email));
create index if not exists idx_scheduled_videos_user_date on public.scheduled_videos(user_id, scheduled_date);
create index if not exists idx_scheduled_videos_account_date on public.scheduled_videos(account_id, scheduled_date);
create index if not exists idx_fb_ads_videos_user_created on public.fb_ads_videos(user_id, created_at desc);

-- 3. Berikan izin akses tabel ke role authenticated & aktifkan Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.shopee_accounts to authenticated;
grant select, insert, update, delete on table public.scheduled_videos to authenticated;
grant select, insert, update, delete on table public.fb_ads_videos to authenticated;

alter table public.shopee_accounts enable row level security;
alter table public.scheduled_videos enable row level security;
alter table public.fb_ads_videos enable row level security;

-- Policy untuk shopee_accounts (Admin pemilik ATAU Operator yang ditugaskan)
drop policy if exists "Users can view own shopee accounts" on public.shopee_accounts;
create policy "Users can view own shopee accounts"
  on public.shopee_accounts for select
  using (
    auth.uid() = user_id
    or lower(nullif(operator_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "Users can insert own shopee accounts" on public.shopee_accounts;
create policy "Users can insert own shopee accounts"
  on public.shopee_accounts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own shopee accounts" on public.shopee_accounts;
create policy "Users can update own shopee accounts"
  on public.shopee_accounts for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own shopee accounts" on public.shopee_accounts;
create policy "Users can delete own shopee accounts"
  on public.shopee_accounts for delete
  using (auth.uid() = user_id);

-- Policy untuk scheduled_videos (Admin pemilik ATAU Operator akun terkait)
drop policy if exists "Users can view own scheduled videos" on public.scheduled_videos;
create policy "Users can view own scheduled videos"
  on public.scheduled_videos for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.shopee_accounts sa
      where sa.id = scheduled_videos.account_id
        and lower(nullif(sa.operator_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

drop policy if exists "Users can insert own scheduled videos" on public.scheduled_videos;
create policy "Users can insert own scheduled videos"
  on public.scheduled_videos for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own scheduled videos" on public.scheduled_videos;
create policy "Users can update own scheduled videos"
  on public.scheduled_videos for update
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.shopee_accounts sa
      where sa.id = scheduled_videos.account_id
        and lower(nullif(sa.operator_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

drop policy if exists "Users can delete own scheduled videos" on public.scheduled_videos;
create policy "Users can delete own scheduled videos"
  on public.scheduled_videos for delete
  using (
    auth.uid() = user_id
    or (
      status = 'posted'
      and exists (
        select 1 from public.shopee_accounts sa
        where sa.id = scheduled_videos.account_id
          and lower(nullif(sa.operator_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

-- Policy untuk fb_ads_videos (hanya pemilik yang bisa baca/tulis)
drop policy if exists "Users can view own fb ads videos" on public.fb_ads_videos;
create policy "Users can view own fb ads videos"
  on public.fb_ads_videos for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own fb ads videos" on public.fb_ads_videos;
create policy "Users can insert own fb ads videos"
  on public.fb_ads_videos for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own fb ads videos" on public.fb_ads_videos;
create policy "Users can update own fb ads videos"
  on public.fb_ads_videos for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own fb ads videos" on public.fb_ads_videos;
create policy "Users can delete own fb ads videos"
  on public.fb_ads_videos for delete
  using (auth.uid() = user_id);

-- 4. Buat Storage Bucket Private untuk Video Shopee (Max 50MB per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'shopee-videos',
  'shopee-videos',
  false,
  52428800,
  array['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v', 'video/mpeg']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Policy Storage: User hanya bisa akses folder miliknya sendiri (<user_id>/...)
drop policy if exists "Users can upload own videos" on storage.objects;
create policy "Users can upload own videos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'shopee-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can view own videos" on storage.objects;
create policy "Users can view own videos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'shopee-videos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.scheduled_videos sv
        join public.shopee_accounts sa on sa.id = sv.account_id
        where sv.video_path = storage.objects.name
          and lower(nullif(sa.operator_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

drop policy if exists "Users can update own videos" on storage.objects;
create policy "Users can update own videos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'shopee-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own videos" on storage.objects;
create policy "Users can delete own videos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'shopee-videos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.scheduled_videos sv
        join public.shopee_accounts sa on sa.id = sv.account_id
        where sv.video_path = storage.objects.name
          and lower(nullif(sa.operator_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );
