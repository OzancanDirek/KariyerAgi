#!/usr/bin/env bash
# Yalnız up.sh'in başlattığı süreçleri kapatır.
for file in "${STACK_DIR:-/tmp/pathora-stack}"/*.pid; do [ -f "$file" ] && kill -- -"$(cat "$file")" 2>/dev/null; rm -f "$file"; done; exit 0
