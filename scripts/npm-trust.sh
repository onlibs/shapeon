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
[ $# -gt 0 ] || set -- core react vue
for p in "$@"; do
  echo "== @shapeon/$p"
  npm trust list "@shapeon/$p"
  printf 'Id to revoke (Enter: nothing to revoke): '
  read -r id
  if [ -n "$id" ]; then npm trust revoke "@shapeon/$p" --id="$id"; fi
  npm trust github "@shapeon/$p" --repo onlibs/shapeon --file release.yml --allow-publish -y
done
