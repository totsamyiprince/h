create table images (
  id uuid primary key default gen_random_uuid(),
  data bytea not null,
  created_at timestamptz not null default now()
);

create table players (
  steam_id text primary key check (steam_id ~ '^[0-9]{17}$'),
  nickname text not null,
  avatar_url text,
  name text check (length(name) <= 60),
  country text check (country ~ '^[A-Z]{2}$'),
  hltv_url text,
  photo_id uuid references images on delete set null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  steam_id text not null references players on delete cascade,
  expires_at timestamptz not null
);

create table steam_nonces (
  nonce text primary key,
  created_at timestamptz not null default now()
);

create table modes (
  id text primary key,
  starters int not null,
  substitutes int not null
);
insert into modes values ('5x5', 5, 2), ('2x2', 2, 1);

create table teams (
  id uuid primary key default gen_random_uuid(),
  mode text not null references modes,
  name text not null check (length(name) between 2 and 32),
  tag text not null check (length(tag) between 2 and 5),
  logo_id uuid references images on delete set null,
  captain_id text not null references players,
  invite_token text not null unique,
  created_at timestamptz not null default now(),
  disbanded_at timestamptz,
  unique (id, mode)
);
create unique index teams_active_name on teams (mode, lower(name)) where disbanded_at is null;

create table team_members (
  team_id uuid not null,
  mode text not null,
  steam_id text not null references players,
  joined_at timestamptz not null default now(),
  primary key (team_id, steam_id),
  constraint one_team_per_mode unique (steam_id, mode),
  foreign key (team_id, mode) references teams (id, mode)
);

-- Supabase открывает схему public через свой API. RLS без правил закрывает её: ходит только сервер сайта.
alter table images enable row level security;
alter table players enable row level security;
alter table sessions enable row level security;
alter table steam_nonces enable row level security;
alter table modes enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
