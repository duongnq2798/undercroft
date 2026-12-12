#!/usr/bin/env bash
# Plays the full seed tour (lantern -> key -> token -> vault) as one explorer
# and records gas used, storage delta and tx hash for every transaction.
#
#   KEYHOME=path/to/keybase KEYPW=path/to/password-file \
#   REMOTE=https://rpc.onyx.testnets.gno.land:443 CHAIN=onyx-1 \
#   scripts/tour.sh <key-name> > measurements.tsv
#
# Needs gnokey on PATH. The password file never leaves your machine.
set -euo pipefail

WHO=${1:?key name}
REMOTE=${REMOTE:-tcp://127.0.0.1:26657}
CHAIN=${CHAIN:-dev}
KEYHOME=${KEYHOME:?keybase dir}
KEYPW=${KEYPW:?password file}
W=gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft
GAS_WANTED=${GAS_WANTED:-60000000}

# the foundry wants three pulls on three different blocks
WAIT=${WAIT:-6}

printf 'step\tcall\tgas_used\tstorage_bytes\ttx_hash\tfirst_line\n'
n=0
call() {
  local fn=$1; shift
  local out
  n=$((n + 1))
  out=$(printf '%s\n' "$(tr -d '\r' < "$KEYPW")" | gnokey maketx call -pkgpath "$W" -func "$fn" "$@" \
    -gas-fee "$(( GAS_WANTED / 1000 ))ugnot" -gas-wanted "$GAS_WANTED" -broadcast -chainid "$CHAIN" \
    -remote "$REMOTE" -home "$KEYHOME" -insecure-password-stdin "$WHO" 2>&1 || true)
  local gas storage hash first
  gas=$(sed -n 's/^GAS USED: *//p' <<<"$out")
  storage=$(sed -n 's/^STORAGE DELTA: *\([-0-9]*\).*/\1/p' <<<"$out" | head -1)
  hash=$(sed -n 's/^TX HASH: *//p' <<<"$out")
  first=$( (grep -m1 -E '^\(|Data:|OK!' <<<"$out" || true) | cut -c1-90 | tr '\t' ' ')
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$n" "$fn $*" "${gas:-ERR}" "${storage:-}" "${hash:-}" "$first"
}

call Enter
call Go -args e
call Do -args pull -args ""
sleep "$WAIT"; call Do -args pull -args ""
sleep "$WAIT"; call Do -args pull -args ""
call Go -args e
call Go -args e
call Return
call Go -args n
call Do -args shout -args "is anyone down here?"
call Go -args n
call Do -args answer -args "hole"
call Walk -args ss3e
call Return
call Go -args s
call Do -args pick -args ""
call Walk -args nw
call Do -args write -args "first gnome through the vault"
call SetHandle -args "Mason of the Grotto"
