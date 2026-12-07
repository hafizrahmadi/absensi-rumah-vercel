#!/bin/sh
# Mulai server lokal pada database kosong (PGlite di memori), port 3111.
pkill -f "scripts/dev.js" 2>/dev/null; sleep .3
cd "$(dirname "$0")/.."
(LOCAL_PGLITE=memory PORT=${PORT:-3111} SESSION_SECRET=test-secret-test-secret-test-secret-12345 CRON_SECRET=dev-cron-secret ADMIN_PASSWORD=adminpass1 OMA_PASSWORD=omapass123 node scripts/dev.js > /tmp/dev.log 2>&1 &)
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do sleep .5; curl -s localhost:${PORT:-3111}/api/health >/dev/null && break; done
cat /tmp/dev.log
