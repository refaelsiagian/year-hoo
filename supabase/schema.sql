-- ============================================================
-- Skema Database Komunitas Year!hoo (Supabase PostgreSQL)
-- Jalankan seluruh script ini di SQL Editor dashboard Supabase
-- ============================================================

-- 1. Tabel Profil User (terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profil dapat dibaca publik" on public.profiles;
create policy "Profil dapat dibaca publik"
  on public.profiles for select
  using (true);

drop policy if exists "User dapat memperbarui nama dan avatar sendiri" on public.profiles;
create policy "User dapat memperbarui nama dan avatar sendiri"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- 2. Trigger otomatis buat profil saat user baru login pertama kali
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', 'Sahabat Year!hoo'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do update
  set
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill user yang sudah terlanjur login sebelum schema.sql dijalankan
insert into public.profiles (id, full_name, avatar_url)
select
  id,
  coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', 'Sahabat Year!hoo'),
  coalesce(raw_user_meta_data ->> 'avatar_url', raw_user_meta_data ->> 'picture')
from auth.users
on conflict (id) do nothing;

-- 3. Tabel Postingan Komunitas
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic text not null default 'Cerita' check (topic in ('Cerita', 'Hobi', 'Showcase', 'Info Admin')),
  content text not null check (char_length(content) between 1 and 1500),
  image_url text,
  quoted_product_id integer,
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);

alter table public.posts enable row level security;

drop policy if exists "Postingan dapat dibaca publik" on public.posts;
create policy "Postingan dapat dibaca publik"
  on public.posts for select
  using (true);

drop policy if exists "User login dapat membuat postingan" on public.posts;
create policy "User login dapat membuat postingan"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Pemilik atau Admin dapat menghapus postingan" on public.posts;
create policy "Pemilik atau Admin dapat menghapus postingan"
  on public.posts for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 4. Storage Bucket untuk Foto Komunitas
insert into storage.buckets (id, name, public)
values ('community-images', 'community-images', true)
on conflict (id) do nothing;

drop policy if exists "Foto komunitas dapat dilihat publik" on storage.objects;
create policy "Foto komunitas dapat dilihat publik"
  on storage.objects for select
  using (bucket_id = 'community-images');

drop policy if exists "User login dapat mengunggah foto ke folder sendiri" on storage.objects;
create policy "User login dapat mengunggah foto ke folder sendiri"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'community-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Pemilik atau Admin dapat menghapus foto komunitas" on storage.objects;
create policy "Pemilik atau Admin dapat menghapus foto komunitas"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'community-images'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'admin'
      )
    )
  );

-- 5. Hak akses role Supabase (anon & authenticated) pada tabel publik
grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant select on public.posts to anon, authenticated;
grant insert, delete on public.posts to authenticated;
