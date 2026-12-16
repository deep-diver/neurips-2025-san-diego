#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p tmp/indirect
node tools/emit-expo.mjs
"${CXX:-c++}" -std=c++20 -O3 -ffast-math -pthread tools/indirect.cpp -o tmp/indirect/bake
tmp/indirect/bake "${1:-384}"
node tools/pack-expo.mjs
