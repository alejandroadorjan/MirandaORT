#!/bin/sh
set -e

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
MIRA_BIN="$REPO_ROOT/mira"

if [ ! -f "$MIRA_BIN" ]; then
  echo "Interpreter not found at $MIRA_BIN. Run: npm run compile (or reinstall the package)" >&2
  exit 127
fi

export MIRALIB="$REPO_ROOT/miralib"
cd "$REPO_ROOT"
exec "$MIRA_BIN" "$@"
