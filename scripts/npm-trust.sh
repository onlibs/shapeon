#!/bin/sh
# Lets .github/workflows/release.yml publish every @shapeon package through npm
# trusted publishing (OIDC), without a token. Run it once after the first version
# of a package is on npm (a new package's first version goes up by hand), and
# again when the repository moves: a package keeps one trusted repository.
#
# Needs npm >= 11.15 and 2FA. Run it in a real terminal: npm opens the browser
# for 2FA there. Its output is not captured, or npm hides the link it needs.
#   sh scripts/npm-trust.sh              every package
#   sh scripts/npm-trust.sh react mcp    only these
set -e
[ $# -gt 0 ] || set -- core react vue kit mcp
for p in "$@"; do
  echo "== @shapeon/$p"
  if npm trust github "@shapeon/$p" --repo onlibs/shapeon --file release.yml --allow-publish -y; then
    continue
  fi
  # Already trusted, or trusting another repository after a move: npm says which above.
  echo "Not set. See what @shapeon/$p trusts now, and revoke an old repository by its id:"
  echo "  npm trust list @shapeon/$p"
  echo "  npm trust revoke @shapeon/$p --id=<id>"
  echo "Then run this again."
  exit 1
done
