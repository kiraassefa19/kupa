create table users (
  id             bigint generated always as identity primary key,
  phone          varchar(16) not null unique,
  name           varchar(100) not null,
  telegram_id    bigint unique,
  phone_verified boolean not null default false,
  created_at     timestamptz not null default now()
);
create table devices (
  id           bigint generated always as identity primary key,
  user_id      bigint not null references users,
  token_hash   varchar(64) not null unique,
  pin_hash     varchar(100),
  failed_tries int not null default 0
);
create table sessions (
  id         bigint generated always as identity primary key,
  user_id    bigint not null references users,
  device_id  bigint not null references devices on delete cascade,
  token_hash varchar(64) not null unique,
  expires_at timestamptz not null
);
create table login_requests (
  id           bigint generated always as identity primary key,
  start_code   varchar(64) not null unique,
  poll_hash    varchar(64) not null,
  chat_id      bigint,
  user_id      bigint references users,
  confirm_hash varchar(64),
  failed_tries int not null default 0,
  used         boolean not null default false,
  expires_at   timestamptz not null
);
create table equbs (
  id            bigint generated always as identity primary key,
  name          varchar(100) not null,
  amount_santim bigint not null check (amount_santim > 0),
  period        varchar(10) not null,
  size          int not null check (size between 2 and 100),
  status        varchar(10) not null,
  collector_id  bigint not null references users,
  created_at    timestamptz not null default now()
);
create table memberships (
  id             bigint generated always as identity primary key,
  equb_id        bigint not null references equbs,
  user_id        bigint not null references users,
  status         varchar(10) not null,
  received_round int,
  unique (equb_id, user_id)
);
create table invites (
  id         bigint generated always as identity primary key,
  equb_id    bigint not null references equbs,
  code_hash  varchar(64) not null unique,
  expires_at timestamptz not null,
  used_at    timestamptz
);
create table rounds (
  id       bigint generated always as identity primary key,
  equb_id  bigint not null references equbs,
  number   int not null,
  due_date date not null,
  status   varchar(10) not null,
  unique (equb_id, number)
);
create table payments (
  id            bigint generated always as identity primary key,
  round_id      bigint not null references rounds,
  user_id       bigint not null references users,
  amount_santim bigint not null,
  method        varchar(10) not null,
  reference     varchar(100),
  status        varchar(10) not null,
  created_at    timestamptz not null default now()
);
-- one live payment per member per round
create unique index payments_one_live on payments (round_id, user_id) where status in ('SUBMITTED', 'CONFIRMED');
create table payment_events (
  id         bigint generated always as identity primary key,
  payment_id bigint not null references payments,
  actor_id   bigint not null references users,
  action     varchar(10) not null,
  note       varchar(200),
  at         timestamptz not null default now()
);
create table draws (
  id           bigint generated always as identity primary key,
  round_id     bigint not null unique references rounds,
  eligible_ids varchar(1000) not null,
  winner_id    bigint not null references users,
  at           timestamptz not null default now()
);

-- history cannot be rewritten
create function reject_change() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name;
end $$;
create trigger payment_events_append_only before update or delete on payment_events
  for each row execute function reject_change();
create trigger draws_append_only before update or delete on draws
  for each row execute function reject_change();
