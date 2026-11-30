#!/bin/bash
set -euo pipefail

JSONPLACEHOLDER_URL="${JSONPLACEHOLDER_URL:-https://jsonplaceholder.typicode.com}"
REQRES_URL="${REQRES_URL:-https://reqres.in}"
THREADS="${THREADS:-1}"
RAMPUP="${RAMPUP:-1}"

if ! [[ "$THREADS" =~ ^[1-9][0-9]{0,2}$ ]] || [ "$THREADS" -gt 100 ]; then
  echo "This API smoke-test configuration supports 1 to 100 virtual users." >&2
  exit 1
fi

RUN_ID="${RUN_ID:-${THREADS}-users-$(date -u +%Y%m%d-%H%M%S)-${RANDOM}${RANDOM}}"
RESULTS_DIR="/scripts/results/$RUN_ID"
mkdir -p /scripts/results
mkdir "$RESULTS_DIR"
export PATH="/opt/apache-jmeter-5.5/bin:$PATH"

case "$JSONPLACEHOLDER_URL" in
  https://*) jsonplaceholder_host="${JSONPLACEHOLDER_URL#https://}" ;;
  *) echo "JSONPLACEHOLDER_URL must use HTTPS." >&2; exit 1 ;;
esac
jsonplaceholder_host="${jsonplaceholder_host%%/*}"

case "$REQRES_URL" in
  https://*) reqres_host="${REQRES_URL#https://}" ;;
  *) echo "REQRES_URL must use HTTPS." >&2; exit 1 ;;
esac
reqres_host="${reqres_host%%/*}"

RUN_START_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

jmeter -n \
  -q /scripts/user.properties \
  -t /scripts/api-smoke-test.jmx \
  -Jjsonplaceholder_host="$jsonplaceholder_host" \
  -Jreqres_host="$reqres_host" \
  -Jthreads="$THREADS" \
  -Jramp_up="$RAMPUP" \
  -l "$RESULTS_DIR/results.jtl" \
  -e -o "$RESULTS_DIR/report"

RUN_END_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

python3 /scripts/generate-grafana-dashboard.py \
  "$RESULTS_DIR/report/statistics.json" \
  "/grafana-dashboards/$RUN_ID.json" \
  "$THREADS" \
  "$RUN_ID" \
  "$RUN_START_TIME" \
  "$RUN_END_TIME" \
  "$RESULTS_DIR/results.jtl"

ERROR_COUNT="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["Total"]["errorCount"])' "$RESULTS_DIR/report/statistics.json")"
if [ "$ERROR_COUNT" -gt 0 ]; then
  echo "API smoke test failed: $ERROR_COUNT of the requests failed. See $RESULTS_DIR/report/index.html." >&2
  echo "Dashboard JSON backup saved at /grafana-dashboards/$RUN_ID.json"
  exit 1
fi

echo "Results saved at $RESULTS_DIR"
echo "Dashboard JSON backup saved at /grafana-dashboards/$RUN_ID.json"
