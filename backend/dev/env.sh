# Shared by the local test scripts.
DEV=$(cd "$(dirname "$0")" && pwd)
DATA="$DEV/.devdb"
PGBIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)
[ -n "$PGBIN" ] && PATH="$PGBIN:$PATH"
DBPORT=54330
sql() { psql -h 127.0.0.1 -p $DBPORT -U kupa -d kupa -v ON_ERROR_STOP=1 -qtA "$@"; }
