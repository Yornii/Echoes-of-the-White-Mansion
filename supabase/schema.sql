-- =============================================================================
-- Cosmos V1 MVP Database Schema (Supabase PostgreSQL + RLS + Triggers + Seed)
-- Run this script once in Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null,
  display_name text not null,
  avatar_url text,
  bio text not null default '',
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  grid_size text not null default 'md' check (grid_size in ('sm', 'md', 'lg')),
  created_at timestamptz not null default now()
);

-- 2. Elements (visual media items in Explore & Collections)
create table if not exists public.elements (
  id text primary key,
  uploader_id uuid references public.profiles(id) on delete set null,
  title text not null,
  category text not null default 'Featured',
  tags text[] not null default '{}',
  media_type text not null default 'image' check (media_type in ('image', 'carousel', 'video')),
  image_url text not null,
  thumb_url text,
  r2_key text,
  thumb_r2_key text,
  notes text not null default '',
  aspect_ratio double precision not null default 1.0,
  dominant_color text not null default '#e5e5e4',
  saved_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_elements_category on public.elements (category);
create index if not exists idx_elements_created_at on public.elements (created_at desc);
create index if not exists idx_elements_uploader_id on public.elements (uploader_id);
create index if not exists idx_elements_tags on public.elements using gin (tags);

-- 3. Collections (Profile default library + custom collections)
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null,
  name text not null,
  subtitle text,
  is_private boolean not null default false,
  is_profile boolean not null default false,
  cover_url text,
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create index if not exists idx_collections_owner on public.collections (owner_id);
create index if not exists idx_collections_public_created on public.collections (created_at desc)
  where is_private = false and is_profile = false;

-- 4. Collection <-> Element join table (Save-to-Cluster & Shift multi-save)
create table if not exists public.collection_elements (
  collection_id uuid not null references public.collections(id) on delete cascade,
  element_id text not null references public.elements(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (collection_id, element_id)
);

create index if not exists idx_collection_elements_element on public.collection_elements (element_id);

-- 5. Element Likes
create table if not exists public.element_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  element_id text not null references public.elements(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, element_id)
);

-- 6. Follows (follow collections or profiles)
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'collection')),
  target_id text not null,
  created_at timestamptz not null default now(),
  primary key (follower_id, target_type, target_id)
);

-- =============================================================================
-- Triggers
-- =============================================================================

-- Auto-create profile + default "Profile" collection on user sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_handle text;
  final_handle text;
  final_name text;
begin
  raw_handle := coalesce(
    nullif(trim(new.raw_user_meta_data->>'handle'), ''),
    split_part(new.email, '@', 1)
  );
  raw_handle := regexp_replace(lower(raw_handle), '[^a-z0-9._-]', '', 'g');
  if raw_handle = '' then
    raw_handle := 'user';
  end if;

  final_handle := raw_handle;
  if exists (select 1 from public.profiles where handle = final_handle) then
    final_handle := raw_handle || '_' || substr(new.id::text, 1, 4);
  end if;

  final_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    initcap(raw_handle)
  );

  insert into public.profiles (id, handle, display_name)
  values (new.id, final_handle, final_name)
  on conflict (id) do nothing;

  insert into public.collections (owner_id, slug, name, subtitle, is_private, is_profile)
  values (new.id, 'profile', 'Profile', 'Display on profile', false, true)
  on conflict (owner_id, slug) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep elements.saved_count synced when saving/unsaving
create or replace function public.sync_element_saved_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.elements set saved_count = saved_count + 1 where id = new.element_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.elements set saved_count = greatest(saved_count - 1, 0) where id = old.element_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists on_collection_element_insert on public.collection_elements;
create trigger on_collection_element_insert
  after insert on public.collection_elements
  for each row execute procedure public.sync_element_saved_count();

drop trigger if exists on_collection_element_delete on public.collection_elements;
create trigger on_collection_element_delete
  after delete on public.collection_elements
  for each row execute procedure public.sync_element_saved_count();

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.elements enable row level security;
alter table public.collections enable row level security;
alter table public.collection_elements enable row level security;
alter table public.element_likes enable row level security;
alter table public.follows enable row level security;

-- Profiles: public read, self update
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Elements: public read, authenticated insert, owner update/delete
drop policy if exists "Elements are viewable by everyone" on public.elements;
create policy "Elements are viewable by everyone"
  on public.elements for select using (true);

drop policy if exists "Authenticated users can upload elements" on public.elements;
create policy "Authenticated users can upload elements"
  on public.elements for insert with check (auth.uid() = uploader_id);

drop policy if exists "Uploaders can update own elements" on public.elements;
create policy "Uploaders can update own elements"
  on public.elements for update
  using (auth.uid() = uploader_id)
  with check (auth.uid() = uploader_id);

drop policy if exists "Uploaders can delete own elements" on public.elements;
create policy "Uploaders can delete own elements"
  on public.elements for delete using (auth.uid() = uploader_id);

-- Collections: public read if not private, owner full access
drop policy if exists "Public collections or owner collections are viewable" on public.collections;
create policy "Public collections or owner collections are viewable"
  on public.collections for select
  using (is_private = false or auth.uid() = owner_id);

drop policy if exists "Users can manage own collections" on public.collections;
create policy "Users can manage own collections"
  on public.collections for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Collection Elements: viewable if parent collection is viewable; owner can add/remove
drop policy if exists "Collection elements follow parent collection visibility" on public.collection_elements;
create policy "Collection elements follow parent collection visibility"
  on public.collection_elements for select
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id
        and (c.is_private = false or c.owner_id = auth.uid())
    )
  );

drop policy if exists "Owners can manage their collection elements" on public.collection_elements;
create policy "Owners can manage their collection elements"
  on public.collection_elements for all
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = auth.uid()
    )
  );

-- Element Likes: own likes readable & writable
drop policy if exists "Users can view own likes" on public.element_likes;
create policy "Users can view own likes"
  on public.element_likes for select using (auth.uid() = user_id);

drop policy if exists "Users can manage own likes" on public.element_likes;
create policy "Users can manage own likes"
  on public.element_likes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Follows: readable by all, writable by follower
drop policy if exists "Follows are viewable by everyone" on public.follows;
create policy "Follows are viewable by everyone"
  on public.follows for select using (true);

drop policy if exists "Users can manage own follows" on public.follows;
create policy "Users can manage own follows"
  on public.follows for all
  using (auth.uid() = follower_id)
  with check (auth.uid() = follower_id);

-- Grant least-privilege Data API access (RLS remains enforced on every table)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.elements, public.collections, public.collection_elements, public.follows to anon;
grant select, insert, update, delete on public.profiles, public.elements, public.collections, public.collection_elements, public.element_likes, public.follows to authenticated;

-- =============================================================================
-- Initial Curated Seed Elements (Idempotent)
-- =============================================================================

insert into public.elements (id, title, category, tags, media_type, image_url, aspect_ratio, dominant_color, saved_count)
values
  ('958087156', 'Sculptural Oak Lounge Chair', 'Interiors', array['chair','wood','minimal','furniture','object'], 'image', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=85', 1.0, '#d9ccb9', 51),
  ('958087157', 'Monolith Concrete Facade', 'Architecture', array['architecture','brutalist','shadow','concrete'], 'image', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=85', 0.74, '#cfd2d4', 128),
  ('958087158', 'Autumn Editorial Trench', 'Fashion', array['fashion','editorial','silhouette','coat'], 'carousel', 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85', 0.68, '#c4b8ad', 94),
  ('958087159', 'Fluid Chrome Kinetic Study', 'Motion', array['motion','chrome','3d','abstract','video'], 'video', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=85', 0.82, '#25282c', 213),
  ('958087160', 'Travertine Plinth & Ceramic', 'Interiors', array['ceramic','stone','interior','chair','warm'], 'image', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85', 1.15, '#ddd5ca', 77),
  ('958087161', 'Swiss Typographic Specimen', 'Typography', array['typography','poster','swiss','graphic','grid'], 'carousel', 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=900&q=85', 0.78, '#e6e2da', 64),
  ('958087162', 'Curved Bouclé Armchair', 'Interiors', array['chair','boucle','furniture','interior','soft'], 'image', 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85', 0.80, '#dfd9d0', 142),
  ('958087163', 'Morning Fog Over Pines', 'Nature', array['nature','fog','minimal','atmosphere'], 'image', 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=900&q=85', 1.25, '#b9c2c7', 89),
  ('958087164', 'Glass Pavilion Reflections', 'Architecture', array['architecture','glass','modern','light'], 'video', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85', 0.72, '#8d9ba6', 165),
  ('958087165', 'Studio Portrait in Amber', 'Portraiture', array['portrait','fashion','amber','film'], 'image', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85', 0.75, '#c9a98d', 112),
  ('958087166', 'Packaging System & Emboss', 'Branding', array['branding','packaging','minimal','graphic'], 'carousel', 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=900&q=85', 1.05, '#e4dfd9', 83),
  ('958087167', 'Minimalist Villa Courtyard', 'Architecture', array['architecture','courtyard','sunlight','minimal'], 'image', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85', 1.28, '#d5cdc3', 196),
  ('958087168', 'Runway Monochrome Look 04', 'Fashion', array['fashion','monochrome','editorial','tailoring'], 'image', 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85', 0.67, '#3a3938', 158),
  ('958087169', 'Tactile Interface Hardware', 'Technology', array['technology','industrial','interface','minimal'], 'image', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85', 0.92, '#d8d4ce', 204),
  ('958087170', 'Sunlit Plaster Gallery Wall', 'Art', array['art','plaster','gallery','shadow','minimal'], 'image', 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=85', 0.85, '#dedad2', 73),
  ('958087171', '35mm Cinema Frame Study', 'Cinema', array['cinema','film','35mm','motion','mood'], 'video', 'https://images.unsplash.com/photo-1504198453319-5ce911bafcde?auto=format&fit=crop&w=900&q=85', 1.35, '#3d454c', 187),
  ('958087172', 'Abstract Oil & Pigment', 'Art', array['art','painting','texture','color'], 'image', 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=900&q=85', 0.77, '#8f6b58', 119),
  ('958087173', 'Dining Chair in Walnut', 'Interiors', array['chair','walnut','craft','interior'], 'carousel', 'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=900&q=85', 0.84, '#cbbba9', 91),
  ('958087174', 'Minimal UI Spatial Canvas', 'Interfaces', array['interfaces','ui','design','grid'], 'image', 'https://images.unsplash.com/photo-1545235617-9465d2a55698?auto=format&fit=crop&w=900&q=85', 1.12, '#ecebe8', 132),
  ('958087175', 'Sculptural Paper Lamp', 'Graphic Design', array['light','object','warm','minimal'], 'image', 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=85', 0.74, '#e0d6c8', 105)
on conflict (id) do nothing;
