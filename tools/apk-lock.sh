#!/usr/bin/env bash
# Refresh tee/apk.lock to today's exact Alpine versions of the box's packages, on the pinned node base image.
# Alpine drops old package versions from its mirror, so a pinned build fails loudly from time to time: then run this,
# look at the diff (versions only; a new or missing package name is a reason to stop and read), commit, rebuild.
#   bash tools/apk-lock.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
BASE=$(grep -m1 '^FROM node@' tee/embedded/Dockerfile | cut -d' ' -f2)
WANT=$(sed -n 's/^# Wanted: //p; s/^# \(qemu-system-riscv32 .*\) (the rest.*/\1/p' tee/apk.lock | tr '\n' ' ')
[ -n "$WANT" ] || { echo "no '# Wanted:' line in tee/apk.lock"; exit 2; }
NEW=$(MSYS_NO_PATHCONV=1 docker run --rm --entrypoint sh "$BASE" -c "apk info -v 2>/dev/null | sort > /tmp/a; apk add --no-cache -q $WANT >/dev/null 2>&1; apk info -v 2>/dev/null | sort > /tmp/b; comm -13 /tmp/a /tmp/b" | sed -E 's/^(.+)-([^-]+-r[0-9]+)$/\1=\2/')
[ -n "$NEW" ] || { echo "the package install gave nothing"; exit 1; }
{ grep '^#' tee/apk.lock; printf '%s\n' "$NEW"; } > tee/apk.lock.new
mv tee/apk.lock.new tee/apk.lock
git diff --stat tee/apk.lock
git diff tee/apk.lock | grep '^[-+][a-z]' || true
