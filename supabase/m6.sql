-- 益事完整数据库脚本（M1–M6）
-- 在 Supabase SQL Editor 中以 postgres 角色执行；可重复运行。
-- 内容：用户资料、学习视频、收藏、举报、游戏投稿、绿色软件工具库与存储策略。

create extension if not exists pgcrypto;

drop table if exists public.game_scores cascade;

grant usage on schema public to anon, authenticated;

-- 1) 用户资料
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists nickname text;
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2) 学习视频
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'adult' check (category in ('elder', 'kid', 'adult')),
  intro text,
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  plays integer not null default 0,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.videos add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.videos add column if not exists title text;
alter table public.videos add column if not exists category text default 'adult';
alter table public.videos add column if not exists intro text;
alter table public.videos add column if not exists storage_path text;
alter table public.videos add column if not exists status text default 'pending';
alter table public.videos add column if not exists plays integer not null default 0;
alter table public.videos add column if not exists likes integer not null default 0;
alter table public.videos add column if not exists created_at timestamptz not null default now();
alter table public.videos alter column plays set default 0;
alter table public.videos alter column likes set default 0;
alter table public.videos alter column status set default 'pending';
alter table public.videos alter column created_at set default now();
alter table public.videos enable row level security;
grant select on public.videos to anon, authenticated;
grant insert, update on public.videos to authenticated;

create index if not exists videos_status_created_idx on public.videos (status, created_at desc);
create index if not exists videos_user_idx on public.videos (user_id);

drop policy if exists "videos_select_public_or_own" on public.videos;
create policy "videos_select_public_or_own" on public.videos
  for select to anon, authenticated
  using (
    status = 'approved'
    or auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

drop policy if exists "videos_insert_own" on public.videos;
create policy "videos_insert_own" on public.videos
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "videos_admin_update" on public.videos;
create policy "videos_admin_update" on public.videos
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 播放量与点赞量自增（防止客户端直接改计数）
create or replace function public.inc_plays(v uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.videos set plays = plays + 1 where id = v;
$$;

create or replace function public.inc_likes(v uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.videos set likes = likes + 1 where id = v;
$$;

revoke all on function public.inc_plays(uuid) from public;
revoke all on function public.inc_likes(uuid) from public;
grant execute on function public.inc_plays(uuid) to anon, authenticated;
grant execute on function public.inc_likes(uuid) to anon, authenticated;

-- 3) 视频收藏
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
alter table public.favorites add column if not exists created_at timestamptz not null default now();
alter table public.favorites enable row level security;
grant select, insert, delete on public.favorites to authenticated;

drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own" on public.favorites
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own" on public.favorites
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own" on public.favorites
  for delete to authenticated
  using (auth.uid() = user_id);

-- 4) 举报
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null default 'video' check (target_type in ('video', 'game', 'software')),
  target_id uuid not null,
  reason text not null,
  reporter uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);
alter table public.reports add column if not exists target_type text not null default 'video';
alter table public.reports add column if not exists target_id uuid;
alter table public.reports add column if not exists reason text;
alter table public.reports add column if not exists reporter uuid references auth.users(id) on delete cascade;
alter table public.reports add column if not exists status text not null default 'pending';
alter table public.reports add column if not exists created_at timestamptz not null default now();
alter table public.reports enable row level security;
grant select, insert on public.reports to authenticated;

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert to authenticated
  with check (auth.uid() = reporter);

drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin" on public.reports
  for select to authenticated
  using (
    auth.uid() = reporter
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

-- 5) 游戏投稿与排行榜
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default '其他',
  intro text,
  game_url text not null,
  heat integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.games add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.games add column if not exists name text;
alter table public.games add column if not exists category text default '其他';
alter table public.games add column if not exists intro text;
alter table public.games add column if not exists game_url text;
alter table public.games add column if not exists heat integer not null default 0;
alter table public.games add column if not exists status text default 'pending';
alter table public.games add column if not exists created_at timestamptz not null default now();
alter table public.games alter column heat set default 0;
alter table public.games alter column status set default 'pending';
alter table public.games alter column created_at set default now();
alter table public.games enable row level security;
grant select on public.games to anon, authenticated;
grant insert, update on public.games to authenticated;

create index if not exists games_status_heat_idx on public.games (status, heat desc);
create index if not exists games_user_idx on public.games (user_id);

drop policy if exists "games_select_public_or_own" on public.games;
create policy "games_select_public_or_own" on public.games
  for select to anon, authenticated
  using (
    status = 'approved'
    or auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

drop policy if exists "games_insert_own" on public.games;
create policy "games_insert_own" on public.games
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "games_admin_update" on public.games;
create policy "games_admin_update" on public.games
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 6) 官方软件链接
create table if not exists public.software_links (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  official_url text not null,
  created_at timestamptz not null default now()
);
alter table public.software_links alter column id set default gen_random_uuid();
alter table public.software_links alter column created_at set default now();
alter table public.software_links enable row level security;
grant select on public.software_links to anon, authenticated;
grant insert, update, delete on public.software_links to authenticated;

drop policy if exists "software_links_read" on public.software_links;
create policy "software_links_read" on public.software_links
  for select to anon, authenticated using (true);

drop policy if exists "software_links_admin_write" on public.software_links;
create policy "software_links_admin_write" on public.software_links
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 7) 软件投递
create table if not exists public.software_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  official_url text,
  file_hash text not null,
  storage_path text not null,
  ai_advice text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.software_submissions alter column id set default gen_random_uuid();
alter table public.software_submissions alter column created_at set default now();
alter table public.software_submissions enable row level security;
grant select, insert, update on public.software_submissions to authenticated;

drop policy if exists "software_submissions_insert_own" on public.software_submissions;
create policy "software_submissions_insert_own" on public.software_submissions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "software_submissions_select_own_or_admin" on public.software_submissions;
create policy "software_submissions_select_own_or_admin" on public.software_submissions
  for select to authenticated
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

drop policy if exists "software_submissions_admin_update" on public.software_submissions;
create policy "software_submissions_admin_update" on public.software_submissions
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- 8) 存储桶：学习视频（公开读取）与软件安装包（私有）
insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;
update storage.buckets set public = true where id = 'videos';

insert into storage.buckets (id, name, public)
values ('software-private', 'software-private', false)
on conflict (id) do nothing;

drop policy if exists "videos_storage_upload_own" on storage.objects;
create policy "videos_storage_upload_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "videos_storage_delete_own_or_admin" on storage.objects;
create policy "videos_storage_delete_own_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'videos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
    )
  );

drop policy if exists "software_private_upload_own" on storage.objects;
create policy "software_private_upload_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'software-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "software_private_read_own_or_admin" on storage.objects;
create policy "software_private_read_own_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'software-private'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
    )
  );

drop policy if exists "software_private_admin_delete" on storage.objects;
create policy "software_private_admin_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'software-private'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

-- 9) 可选：首次运行时放入几个官方入口；已有链接则跳过
do $$
begin
  if not exists (select 1 from public.software_links) then
    insert into public.software_links (name, official_url) values
      ('中央网信办违法和不良信息举报中心', 'https://www.12377.cn/'),
      ('12321 网络不良与垃圾信息举报受理中心', 'https://www.12321.cn/'),
      ('中国互联网联合辟谣平台', 'https://www.piyao.org.cn/'),
      ('国家应急管理部', 'https://www.mem.gov.cn/'),
      ('中国疾病预防控制中心', 'https://www.chinacdc.cn/');
  end if;
end $$;
