#!/usr/bin/env bash
set -euo pipefail
cd /opt/parazovet
umask 077
exec 8>.indexnow-lock
flock -n 8 || exit 0
release=$(sed -n 's/^RELEASE=//p' .env)
[[ $release =~ ^[a-z0-9-]+$ ]]
if [[ -s indexnow.json && -f indexnow.release && $(cat indexnow.release) == "$release" ]]; then exit 0; fi
if [[ -f indexnow.retry && $(find indexnow.retry -mmin -60 -print) ]]; then exit 0; fi
[[ $(docker inspect -f '{{.Config.Image}}' parazovet-web-1) == "parazovet:$release" ]]
touch indexnow.retry
input=/dev/null
if [[ -f indexnow.json ]]; then
  [[ -s indexnow.json ]]
  input=indexnow.json
fi
timeout 60 docker exec -i parazovet-web-1 node scripts/indexnow.mjs < "$input" > indexnow.tmp
[[ -s indexnow.tmp ]]
mv indexnow.tmp indexnow.json
echo "$release" > indexnow.release
rm -f indexnow.retry
