#!/usr/bin/env bash
set -euo pipefail
cd /opt/parazovet
umask 077
exec 9>.update-lock
flock -n 9 || exit 0
repo=https://github.com/ignatyev335-dotcom/wedding-builder
api=https://api.github.com/repos/ignatyev335-dotcom/wedding-builder
auth=/opt/parazovet/github-read.header
github() {
  curl -sS --proto '=https' --proto-redir '=https' -H "@$auth" "$@"
}
head_sha() {
  if [[ -f $auth ]]; then
    github -f --max-time 25 -H 'Accept: application/vnd.github.sha' "$api/commits/vps-ready"
  else
    timeout 25 git ls-remote "$repo.git" refs/heads/vps-ready | cut -f1
  fi
}
previous=$(sed -n 's/^RELEASE=//p' .env)
[[ $previous =~ ^[a-z0-9-]+$ ]]
probe() {
  for attempt in {1..20}; do
    if timeout 8 docker exec "$1" node -e "fetch('http://127.0.0.1:3000/create').then(r=>process.exit(r.ok?0:1))" 2>/dev/null; then return 0; fi
    sleep 1
  done
  return 1
}
restore() {
  echo "Restoring $previous"
  RELEASE=$previous docker compose up -d --no-deps web
  probe parazovet-web-1
}
# Recover an interrupted switch before checking the network.
if [[ $(docker inspect -f '{{.Config.Image}}' parazovet-web-1 2>/dev/null || true) != "parazovet:$previous" ]]; then restore; fi
target=$(head_sha)
[[ $target =~ ^[0-9a-f]{40}$ ]]
[[ $target != "$previous" ]] || exit 0
if ! docker image inspect "parazovet:$target" >/dev/null 2>&1; then
  file=$(mktemp)
  trap 'rm -f "$file"' EXIT
  if [[ -f $auth ]]; then
    code=$(github --max-time 25 -o "$file" -w '%{http_code}' "$api/releases/tags/vps-$target")
    [[ $code != 404 ]] || exit 0
    [[ $code == 200 ]]
    id=$(python3 -c 'import json,sys; asset, = [a for a in json.load(sys.stdin)["assets"] if a["name"]=="site.tar.gz.age"]; print(asset["id"])' < "$file")
    [[ $id =~ ^[0-9]+$ ]]
    github -fL --max-time 600 -H 'Accept: application/octet-stream' -o "$file" "$api/releases/assets/$id"
  else
    code=$(curl -sSL --proto '=https' --max-time 600 -o "$file" -w '%{http_code}' "$repo/releases/download/vps-$target/site.tar.gz.age")
    [[ $code != 404 ]] || exit 0
    [[ $code == 200 ]]
  fi
  age -d -i release.key "$file" | gzip -d | docker load
  docker image inspect "parazovet:$target" >/dev/null
fi
schema() {
  docker run --rm --network none "parazovet:$1" sh -ec 'find prisma -type f | sort | xargs sha256sum'
}
before=$(schema "$previous")
after=$(schema "$target")
if [[ $before != "$after" ]]; then echo "Database change requires review"; exit 1; fi
export RELEASE=$target
docker rm -f parazovet-preview >/dev/null 2>&1 || true
docker compose run -d --no-deps --name parazovet-preview web
ok=0
probe parazovet-preview && ok=1
docker rm -f parazovet-preview
[[ $ok == 1 && $(head_sha) == "$target" ]] || exit 1
if docker compose up -d --no-deps web && probe parazovet-web-1 && sed -i "s/^RELEASE=.*/RELEASE=$target/" .env; then
  echo "Active $target"
else
  restore
  exit 1
fi
while read -r tag; do
  if [[ $tag =~ ^[0-9a-f]{40}$ && $tag != "$previous" && $tag != "$target" ]]; then
    docker image rm "parazovet:$tag" || true
  fi
done < <(docker image ls parazovet --format '{{.Tag}}')
