# API Smoke Test Project Guide

## Purpose and configured checks

This repository runs low-volume API smoke checks with Apache JMeter, stores JMeter metrics in Prometheus, and displays live metrics and per-run reports in Grafana.

The current plan has twelve unauthenticated GET sampler entries: six requests to each endpoint per user, each asserting HTTP 200:

| API | Endpoint |
| --- | --- |
| JSONPlaceholder | `https://jsonplaceholder.typicode.com/posts` |
| ReqRes | `https://reqres.in/api/users?page=2` |

These are shared public services. The test defaults to one virtual user and is capped at 100 users, with one iteration per user; it is not a sustained or repeated load test. Review each provider's terms before changing the test scope.

## Architecture

```mermaid
flowchart LR
  O[Operator] -->|docker compose run| J[JMeter smoke test]
  J -->|HTTPS GET| A[JSONPlaceholder and ReqRes APIs]
  J -->|Graphite TCP 9109| X[Graphite exporter]
  P[Prometheus] -->|scrape HTTP 9108| X
  G[Grafana] -->|PromQL| P
  J -->|results.jtl| R[JMeter report]
  R -->|statistics.json + run window| S[Dashboard generator]
  S -->|Grafana dashboard API| G
```

JMeter uses a built-in Graphite Backend Listener. The exporter maps Graphite metric names to Prometheus metrics. Prometheus scrapes the exporter every two seconds; Grafana queries Prometheus.

There are two dashboard types:

- **JMeter Live Metrics** (`/d/jmeter-live`) shows metrics emitted during a run. It refreshes every five seconds. The exporter expires inactive samples after 30 seconds; Prometheus keeps samples it has already scraped according to its retention policy.
- **Per-run snapshots** use fixed summary values from that run's JMeter report, one transactions/sec point per per-transaction Throughput row (excluding the Total summary row), and Prometheus response-time samples restricted to the run's time window. Plotted times follow row order and are spread across the run.

The API providers do not send server-health metrics to this stack. It collects JMeter request/thread metrics and Prometheus process metrics only.

## Services and ports

| Service | Purpose | Host access |
| --- | --- | --- |
| `jmeter` | One-shot API smoke test and report/dashboard writer | Not published |
| `graphite-exporter` | Accepts JMeter Graphite metrics and exposes Prometheus metrics | `http://localhost:9108/metrics` |
| `prometheus` | Scrapes and stores time-series metrics | `http://localhost:9090` |
| `grafana` | Dashboards and Prometheus queries | `http://localhost:3001` |

JMeter sends Graphite metrics to the exporter on Docker-network TCP port `9109`. The exporter exposes HTTP port `9108`; Prometheus scrapes it every two seconds. Only the exporter's HTTP port is published to the host.

Grafana's local-development credentials default to `admin` / `admin`. For shared environments, configure `GRAFANA_ADMIN_USER` and `GRAFANA_ADMIN_PASSWORD`; do not use defaults outside local development.

## Repository map

| Path | Role |
| --- | --- |
| `docker-compose.yml` | Defines the monitoring stack and on-demand JMeter smoke-test service. |
| `prometheus/prometheus.yml` | Prometheus scrape jobs and intervals. |
| `prometheus/graphite-mapping.yml` | Converts Graphite paths into Prometheus metric names and labels. |
| `grafana/provisioning/datasources/prometheus.yml` | Provisions the Prometheus datasource. |
| `grafana/provisioning/datasources/jmeter-samples.yml` | Provisions the CSV-backed datasource for per-sample transactions/sec graphs. |
| `grafana/provisioning/dashboards/dashboard.yml` | Provisions the live dashboard into Grafana's `Performance` folder. |
| `grafana/dashboards/jmeter-live.json` | Live Prometheus-backed JMeter dashboard. |
| `grafana/dashboards/<run-id>.json` | Backup JSON for the unique per-run dashboard saved in Grafana. |
| `jmeter/api-smoke-test.jmx` | Defines the API GET checks, HTTP 200 assertions, and Graphite Backend Listener. |
| `jmeter/run-performance-test.sh` | Creates the run directory, invokes JMeter, and generates the report/dashboard. |
| `jmeter/user.properties` | Sets the JMeter report graph granularity to five seconds. |
| `jmeter/generate-grafana-dashboard.py` | Builds a per-run dashboard JSON backup and saves a deletable dashboard through Grafana's API. |
| `jmeter/Dockerfile` | Builds the JMeter image and adds Python for dashboard generation. |
| `jmeter/results/` | Raw JTL files and generated HTML reports, including historical runs. |
| `performance-report.md` | Current smoke-test scope and result interpretation limits. |

Historical reports and dashboards from previous tests are preserved and may retain their original target names. They are reference data, not the active test configuration.

## Requirements

- Docker Desktop with Docker Compose.
- Network access from the JMeter container to both configured HTTPS API origins.
- Permission to make the configured smoke-test requests.

The JMeter image is built from `justb4/jmeter:latest`; the test plan declares JMeter 5.6.3 format. Image tags for the other services are in `docker-compose.yml`.

## Start the monitoring stack

From the repository root in PowerShell:

```powershell
docker compose up -d
docker compose ps
```

Open Grafana at `http://localhost:3001`, Prometheus at `http://localhost:9090`, or the live dashboard at `http://localhost:3001/d/jmeter-live`.

The JMeter service is in the `smoke` Compose profile and runs only when invoked.

## Run the API smoke test

Compose defaults:

| Variable | Default | Meaning |
| --- | --- | --- |
| `JSONPLACEHOLDER_URL` | `https://jsonplaceholder.typicode.com` | Origin for the `/posts` request. |
| `REQRES_URL` | `https://reqres.in` | Origin for the `/api/users?page=2` request. |
| `THREADS` | `1` | Virtual users, limited to 1-100 by the runner. |
| `RAMPUP` | `1` | Thread start ramp-up in seconds. |

Run the configured check:

```powershell
docker compose run --build --rm jmeter
```

Each virtual user executes all twelve samplers once, in tree order, with no scheduled time cutoff. The default run sends twelve requests total; a 100-user run sends 1,200.

To run with 100 users:

```powershell
docker compose run --build --rm -e THREADS=100 jmeter
```

This sends 1,200 requests total. The test finishes after all users complete their single iteration.

To use different authorized HTTPS API origins, pass an origin without a path, for example:

```powershell
docker compose run --build --rm `
  -e JSONPLACEHOLDER_URL=https://your-api.example `
  -e REQRES_URL=https://your-other-api.example `
  jmeter
```

The request paths remain those defined in the JMX plan. This plan uses HTTPS port 443.

## Test outputs

Each run gets a unique ID and creates:

```text
jmeter/results/<run-id>/
  results.jtl
  report/
    index.html
    statistics.json
```

- `results.jtl` contains raw JMeter sample data, including assertion failures.
- `report/index.html` is JMeter's browsable report.
- `report/statistics.json` provides aggregate values for dashboard summary cards.
- `grafana/dashboards/<run-id>.json` is a Grafana snapshot with summary cards, response-time and JMeter report-aligned throughput graphs, error count, and Prometheus process memory.

The runner records UTC start/end times. The per-run dashboard uses these times to show Prometheus samples from the smoke-test window. Existing result folders and dashboards are not reused or overwritten. It preserves the report and dashboard if requests fail, then exits with an error status.

## Metrics flow and useful queries

1. The JMeter Graphite Backend Listener sends thread and sampler metrics to `graphite-exporter:9109`.
2. The exporter maps and exposes them at `graphite-exporter:9108/metrics`.
3. Prometheus scrapes the exporter every two seconds and also scrapes its own service metrics.
4. Grafana's provisioned Prometheus datasource queries `http://prometheus:9090`.
5. The live dashboard queries `jmeter_*` series. Per-run summaries use `statistics.json`; response-time trends use Prometheus samples, while the Grafana transactions/sec graph uses each per-transaction row's Throughput value from `statistics.json`.

Useful PromQL checks:

```promql
up{job="jmeter"}
jmeter_active_threads
sum(jmeter_sampler_samples{sampler!="all"})
sum(jmeter_sampler_failures{sampler!="all"})
jmeter_sampler_response_time_p95_ms{sampler!="all"}
```

JMeter emits an aggregate sampler named `all`. Queries summing per-sampler samples or failures exclude that series to avoid counting the aggregate and its individual samplers twice.

## Add another API check

Edit `jmeter/api-smoke-test.jmx` and add a sampler under **Concurrent Users**, before the Backend Listener:

1. Add an HTTP Request sampler and give it a descriptive name. The sampler name becomes a metric label and appears in JMeter reports.
2. Set method, HTTPS, port `443`, request path, and query parameters.
3. Use the appropriate host property: `${__P(jsonplaceholder_host,jsonplaceholder.typicode.com)}` or `${__P(reqres_host,reqres.in)}`.
4. Add a Response Assertion for the expected status or response content. The existing checks assert HTTP 200.
5. Keep the 100-user maximum and one-iteration limit for shared public services; review provider terms before using any repeated or higher-volume test.

For JSON requests, use Body Data and an HTTP Header Manager with `Content-Type: application/json`. Do not store API keys, passwords, or bearer tokens in the JMX file. If an API requires authentication, configure credentials using a protected secret/environment mechanism and update the runner to pass them securely. No API credentials are currently configured.

For an additional API origin, add its environment variable to Compose, extract its host in the runner, pass it as a JMeter property, and reference that property in the sampler.

## Grafana, Prometheus, and troubleshooting

- After changing `prometheus/prometheus.yml`, restart Prometheus with `docker compose restart prometheus`.
- After changing `prometheus/graphite-mapping.yml`, recreate the exporter with `docker compose up -d graphite-exporter`.
- Per-run dashboards are saved through Grafana's API rather than file provisioning, so they can be deleted from Grafana's dashboard list. Deleting a dashboard does not delete its JMeter report or JSON backup. Only the live dashboard remains file-provisioned.
- Live dashboard panels and metric names are defined in `grafana/dashboards/jmeter-live.json` and `prometheus/graphite-mapping.yml`.

| Symptom | Checks |
| --- | --- |
| Grafana is unavailable | Run `docker compose ps` and inspect `docker compose logs grafana`; use host port `3001`. |
| Prometheus `jmeter` target is down | Check exporter and Prometheus logs. JMeter sends to exporter port `9109`; Prometheus scrapes exporter port `9108`. |
| No JMeter series appear | Run the smoke test and inspect `http://localhost:9108/metrics`; confirm the Backend Listener is enabled. |
| API assertion fails | Check the JTL/report for the response code, endpoint path, and provider availability/authentication requirements. |
| A run dashboard is missing | Check runner output and the generated JSON backup; dashboard API errors fail the run explicitly. |
| Live metrics disappear after the test | Exporter samples expire after 30 seconds without updates; Prometheus retains already-scraped history according to its retention policy. |

## Stop services and limitations

Stop containers while retaining named volumes:

```powershell
docker compose down
```

`docker compose down -v` also deletes Prometheus and Grafana named-volume data. JMeter reports and dashboard JSON files are bind-mounted into the repository and remain.

This project performs two low-volume public API checks. It is not an exhaustive API suite or a capacity benchmark. It does not collect API-provider CPU, memory, database, CDN, or network saturation metrics; that requires provider-side instrumentation. API response times include network latency between the JMeter container and each service.
