#!/bin/bash
# CC0 models from public download links, acquired only when re-baking actors.
set -eu
cd "$(dirname "$0")/.."
mkdir -p tmp/people
function download_model() {
 local target="tmp/people/$1.glb"
 if [[ ! -s "$target" ]]; then
  curl -fLsS --max-time 150 "$2" -o "$target.partial"
  [[ $(head -c 4 "$target.partial") == glTF ]]
  mv "$target.partial" "$target"
  echo "Downloaded $1"
  sleep 2
 fi
}
while read -r name slug;do
 download_model "$name" "https://www.innerscene.com/api/library/$slug/download"
done <<'URLS'
sit-jordan sit-down-and-stand-up-jordan-3d-person-animated-c679779d
sit-maya sit-down-and-stand-up-maya-3d-person-animated-2fc646b4
sit-sam sit-down-and-stand-up-sam-3d-person-animated-66ca6c29
sit-harper sit-down-and-stand-up-harper-3d-person-animated-a5e90c16
URLS
while read -r model;do
 download_model "$model" "https://mint.gg/free-3d-models/download/$model"
done < <(node -e "for(const [name] of require('./content/guests.json'))console.log(name)")
