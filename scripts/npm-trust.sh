#!/bin/sh
# Lets .github/workflows/release.yml publish every @shapeon package through npm
# trusted publishing (OIDC), without a token. Run it once after the first version
# of the packages is on npm, and again when the repository moves: a package keeps
# one trusted repository, so the old one is revoked first.
#
# Needs npm >= 11.15 and 2FA. Run it in a real terminal, npm asks for 2FA there.
#   sh scripts/npm-trust.sh              every package
#   sh scripts/npm-trust.sh react vue    only these
set -e
[ $# -gt 0 ] || set -- core react vue kit
for p in "$@"; do
  echo "== @shapeon/$p"
  # npm's message goes to the screen when it fails, such as its 2FA link (EOTP).
  if ! list=$(npm trust list "@shapeon/$p" 2>&1); then
    echo "$list"
    case "$list" in
    *EOTP* | *one-time*) echo "npm wants 2FA: open the link above, approve, and run this again." ;;
    esac
    exit 1
  fi
  echo "$list"
  if echo "$list" | grep -q 'repository: onlibs/shapeon' && echo "$list" | grep -q 'file: release.yml'; then
    echo "Already trusts onlibs/shapeon: nothing to do."
    continue
  fi
  # A package trusts one repository: an old one, after a move, is revoked first.
  if ! echo "$list" | grep -q 'No trust configurations'; then
    printf 'It trusts another repository, above. Its id, to revoke it (Enter: stop): '
    read -r id || id=
    [ -n "$id" ] || exit 1
    npm trust revoke "@shapeon/$p" --id="$id"
  fi
  npm trust github "@shapeon/$p" --repo onlibs/shapeon --file release.yml --allow-publish -y
done
