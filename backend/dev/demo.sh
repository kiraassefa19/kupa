#!/bin/sh
# Test data for a local backend started with run.sh.
#   demo.sh code   prints a new invite code, to create the first account in the app
#   demo.sh fill   adds demo members to the newest equb you created, until it is full
set -e
. "$(dirname "$0")/env.sh"
case "$1" in
  code)
    code=$(LC_ALL=C tr -dc 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' </dev/urandom | head -c 10)
    hash=$(printf %s "$code" | sha256sum | cut -d' ' -f1)
    sql <<SQL
insert into users(phone, name) values ('+251900000000', 'Demo collector') on conflict (phone) do nothing;
insert into equbs(name, amount_santim, period, size, status, collector_id)
  select 'Demo equb', 100000, 'MONTHLY', 100, 'FORMING', id from users u where u.phone = '+251900000000'
  and not exists (select 1 from equbs e where e.collector_id = u.id);
insert into memberships(equb_id, user_id, status)
  select id, collector_id, 'APPROVED' from equbs where name = 'Demo equb' on conflict do nothing;
insert into invites(equb_id, code_hash, expires_at)
  select id, '$hash', now() + interval '7 days' from equbs where name = 'Demo equb' limit 1;
SQL
    echo "Invite code: $code"
    ;;
  fill)
    sql <<'SQL'
do $$
declare
  target equbs%rowtype;
  missing int;
  member bigint;
begin
  select e.* into target from equbs e where e.status = 'FORMING' and e.name <> 'Demo equb' order by e.id desc limit 1;
  if not found then raise exception 'Create an equb in the app first (one that has not started)'; end if;
  select target.size - count(*) into missing from memberships where equb_id = target.id and status = 'APPROVED';
  for i in 1..missing loop
    insert into users(phone, name) values ('+25190' || lpad((target.id * 1000 + i)::text, 7, '0'), 'Demo ' || i)
      on conflict (phone) do update set name = excluded.name returning id into member;
    insert into memberships(equb_id, user_id, status) values (target.id, member, 'APPROVED')
      on conflict (equb_id, user_id) do update set status = 'APPROVED';
  end loop;
  raise notice '"%" now has all % members', target.name, target.size;
end $$;
SQL
    ;;
  *)
    echo "usage: $0 code | fill" >&2
    exit 1
    ;;
esac
