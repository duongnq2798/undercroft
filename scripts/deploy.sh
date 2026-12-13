#!/usr/bin/env bash
# Deploys the Undercroft to a gno.land chain in dependency order and records
# gas used, storage delta and tx hash of every transaction.
#
#   KEYHOME=path/to/keybase KEYPW=path/to/password-file \
#   REMOTE=https://rpc.onyx.testnets.gno.land:443 CHAIN=onyx-1 \
#   scripts/deploy.sh > docs/measurements/onyx-deploy.tsv
#
#   REMOTE=https://rpc.gno.land:443 CHAIN=gnoland-1 \
#   scripts/deploy.sh > docs/measurements/mainnet-deploy.tsv
#
# Keys: "warden" owns the world and six seed rooms; "mason" (a second
# address) digs the Mushroom Grotto to show anyone can add a room.
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE=${REMOTE:?rpc url}
CHAIN=${CHAIN:?chain id}
KEYHOME=${KEYHOME:?keybase dir}
KEYPW=${KEYPW:?password file}
WARDEN=g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee
MASON=g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2
PAUSE=${PAUSE:-8} # let each block land before the next package imports it
MASON_SEND=${MASON_SEND:-25000000ugnot} # the grotto's storage deposit and gas; on an inert chain the deposit is charged at enable,
# so 1 GNOT was not enough on gnoland-1 (see README, "Limits, honestly")

pw() { printf '%s\n' "$(tr -d '\r' < "$KEYPW")"; }
row() { # label, gnokey output
  local gas storage hash
  gas=$(sed -n 's/^GAS USED: *//p' <<<"$2")
  storage=$(sed -n 's/^STORAGE DELTA: *\([-0-9]*\).*/\1/p' <<<"$2" | head -1)
  hash=$(sed -n 's/^TX HASH: *//p' <<<"$2")
  printf '%s\t%s\t%s\t%s\n' "$1" "${gas:-ERR}" "${storage:-}" "${hash:-}"
  if [[ -z "$hash" ]]; then echo "$2" >&2; exit 1; fi # no hash: the tx did not land
}
addpkg() { # key, dir, pkgpath, gas
  local out
  out=$(pw | gnokey maketx addpkg -pkgdir "$2" -pkgpath "$3" -gas-wanted "$4" -gas-fee "$(( $4 / 1000 ))ugnot" \
    -broadcast -chainid "$CHAIN" -remote "$REMOTE" -home "$KEYHOME" -insecure-password-stdin "$1" 2>&1 || true)
  row "addpkg $3" "$out"
  sleep "$PAUSE"
}

printf 'tx\tgas_used\tstorage_bytes\ttx_hash\n'
out=$(pw | gnokey maketx send -to "$MASON" -send "$MASON_SEND" -gas-wanted 2000000 -gas-fee 2000ugnot \
  -broadcast -chainid "$CHAIN" -remote "$REMOTE" -home "$KEYHOME" -insecure-password-stdin warden 2>&1 || true)
row "send $MASON_SEND to mason" "$out"

addpkg warden gno/p/atlas "gno.land/p/$WARDEN/undercroft/atlas" 60000000
addpkg warden gno/r/undercroft "gno.land/r/$WARDEN/undercroft" 200000000
for room in foundry door echo well scribe vault; do
  addpkg warden "gno/r/rooms/$room" "gno.land/r/$WARDEN/undercroft/rooms/$room" 80000000
done
addpkg mason gno/r/rooms/grotto "gno.land/r/$MASON/grotto" 80000000
