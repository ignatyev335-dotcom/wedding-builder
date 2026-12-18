#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/parazovet
exec 9>.update-lock
flock -w 900 9
base=/var/backups/parazovet
install -d -m 700 "$base"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
tmp=$(mktemp -d "$base/.pending-XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
db() { docker compose exec -T db "$@"; }
# Never delete the last good copy to make room for a new one.
available=$(df -B1 --output=avail "$base" | tail -1)
size=$(db psql -U studio -d wedding_builder -Atc "SELECT pg_database_size(current_database())")
for volume in uploads media; do
  path=$(docker volume inspect -f '{{.Mountpoint}}' "parazovet_$volume")
  size=$((size + $(du -sb "$path" | cut -f1)))
done
(( available > size + 2147483648 )) || { echo "Insufficient backup space"; exit 1; }
db pg_dump -U studio -Fc wedding_builder >"$tmp/database.dump"
db pg_restore -l <"$tmp/database.dump" >/dev/null
for volume in uploads media; do
  path=$(docker volume inspect -f '{{.Mountpoint}}' "parazovet_$volume")
  tar -C "$path" -cf "$tmp/$volume.tar" .
  tar -tf "$tmp/$volume.tar" >/dev/null
done
(cd "$tmp" && sha256sum database.dump uploads.tar media.tar > SHA256SUMS)
mv -T "$tmp" "$base/$stamp"
trap - EXIT
# Only completed snapshots produced by this script.
find "$base" -mindepth 1 -maxdepth 1 -type d -regextype posix-extended \
  -regex '.*/[0-9]{8}T[0-9]{6}Z' -mmin +4320 -exec rm -rf -- {} +
echo "Backup complete: $stamp"

# Run inside the unprivileged application container, never follow host paths.
docker compose exec -T web node --input-type=module - < /opt/parazovet/prune-media.mjs
