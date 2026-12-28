#!/bin/sh
# Starts a private PostgreSQL in dev/.devdb and the backend on port 8095. Ctrl+C stops both.
# For testing on your own network only.
set -e
. "$(dirname "$0")/env.sh"
[ -d "$DATA" ] || initdb -D "$DATA" -U kupa --auth=trust -E UTF8 >/dev/null
# An earlier run that was killed can leave its database running. Reuse it.
pg_ctl -D "$DATA" status >/dev/null 2>&1 ||
  pg_ctl -D "$DATA" -l "$DATA/server.log" -o "-p $DBPORT -c listen_addresses=127.0.0.1 -k ''" -w start >/dev/null
trap 'pg_ctl -D "$DATA" stop >/dev/null' EXIT
# Closing the terminal must also run the trap above.
trap 'exit 130' INT TERM HUP
createdb -h 127.0.0.1 -p $DBPORT -U kupa kupa 2>/dev/null || true
cd "$DEV/.."
KUPA_DB_URL=jdbc:postgresql://127.0.0.1:$DBPORT/kupa ./mvnw -q spring-boot:run -Dspring-boot.run.arguments=--server.port=8095
