# Technical Workflow

This document describes how an API smoke-test run moves through the Docker services, how its metrics and reports are produced, and how to inspect the results.

## End-to-End Flow

![Visual workflow of the API smoke test](./technical-workflow.svg)

JMeter makes API requests, records response measurements, and produces report files. Prometheus stores the metrics it scrapes, while Grafana queries those stored metrics and displays dashboards. The API providers do not send server-health metrics to this stack.

## Run Lifecycle

### 1. Start the monitoring services

From the repository root:

```powershell
docker compose up -d
docker compose ps
```

This starts Prometheus, the Graphite exporter, and Grafana. JMeter is a one-shot service in the `smoke` profile; it runs only when invoked.

### 2. Start a test

Run the default one-user smoke test:

```powershell
docker compose run --build --rm jmeter
```

Compose supplies the API origins through `JSONPLACEHOLDER_URL` and `REQRES_URL`. The plan contains six `GET /posts` samplers and six `GET /api/users?page=2` samplers; each expects HTTP 200. This is a bounded one-iteration run, not a sustained load test.

The runner supports up to 100 users for a single iteration. Each user executes all twelve samplers, for 1,200 requests total at the maximum.

### 3. Execute the JMeter plan

`jmeter/run-performance-test.sh` creates a unique run ID and result directory, records the run start time, and invokes JMeter in non-GUI mode with the values from the environment. The plan in `jmeter/api-smoke-test.jmx` makes six GET requests to each API per user and asserts HTTP 200. The runner accepts `THREADS` from 1 to 100.

While the test is running, the built-in Graphite Backend Listener sends JMeter thread and sampler metrics to `graphite-exporter:9109` on the Docker network.

### 4. Collect and store metrics

The Graphite exporter applies the mappings in `prometheus/graphite-mapping.yml` and exposes Prometheus-format metrics on port `9108`. Prometheus scrapes that endpoint every two seconds, according to `prometheus/prometheus.yml`, and stores the samples in its time-series database.

The exporter expires inactive samples after 30 seconds. Prometheus retains samples it already scraped according to its storage retention policy. The API providers' CPU, memory, database, and CDN metrics are not collected by this workflow.

### 5. Generate the JMeter report

JMeter writes raw sample data to:

```text
jmeter/results/<run-id>/results.jtl
```

The JMeter command also generates an HTML report:

```text
jmeter/results/<run-id>/report/index.html
jmeter/results/<run-id>/report/statistics.json
```

The HTML report is useful for detailed analysis. The dashboard generator reads the `Total` values in `statistics.json` for its run summary cards.

### 6. Build and save a per-run dashboard

After JMeter finishes, the runner records the end time and calls `jmeter/generate-grafana-dashboard.py` with the report path, dashboard path, user count, run ID, UTC run times, and raw JTL file. If any requests fail, it preserves the report/dashboard and exits with an error status.

The generator writes a new dashboard JSON to:

```text
grafana/dashboards/<run-id>.json
```

It uses fixed values from the JMeter report for summary cards and error count. The response-time trend queries the aggregate mean, p95, and p99 Prometheus series. The transactions/sec graph plots one point per per-transaction Throughput row in `statistics.json`, excluding the separate Total summary row. Values match the report column; x positions follow row order and are spread across the run duration, so timestamps are approximate. The dashboard also includes Prometheus process memory, which is not API-provider server memory.

The generator saves the dashboard through Grafana's dashboard API in the `Performance` folder. Run dashboards are not file-provisioned, so they can be deleted from Grafana's dashboard list. Deleting a dashboard leaves the JMeter report and JSON backup intact. Each run gets a unique dashboard; existing run dashboards and result directories are not overwritten.

## Verify and View Results

- Check service status with `docker compose ps`.
- Check the exporter endpoint at `http://localhost:9108/metrics`.
- Check Prometheus targets at `http://localhost:9090/targets`; the `jmeter` target should be `UP` while the exporter is available.
- View live JMeter metrics in Grafana at `http://localhost:3001/d/jmeter-live`.
- Open the run's HTML report at `jmeter/results/<run-id>/report/index.html`.
- Open the per-run Grafana dashboard from Grafana's `Performance` folder.

The live dashboard is intended for observing an active test. A per-run dashboard is intended for reviewing that specific run's fixed report summaries and stored metric trends.

## Main Workflow Files

| File | Workflow responsibility |
| --- | --- |
| `docker-compose.yml` | Starts monitoring services and defines the on-demand JMeter container. |
| `jmeter/run-performance-test.sh` | Creates the run directory, starts JMeter, records run times, and calls the dashboard generator. |
| `jmeter/user.properties` | Sets the five-second granularity used by JMeter report graphs. |
| `jmeter/api-smoke-test.jmx` | Defines the API GET checks, response assertions, and the Graphite Backend Listener. |
| `prometheus/graphite-mapping.yml` | Maps Graphite metric paths to Prometheus metric names and labels. |
| `prometheus/prometheus.yml` | Defines Prometheus scrape targets and intervals. |
| `grafana/provisioning/datasources/jmeter-samples.yml` | Provisions the CSV-backed TestData source for transactions/sec graphs. |
| `jmeter/generate-grafana-dashboard.py` | Creates the per-run dashboard JSON backup, plots one transactions/sec point per per-transaction Throughput row, and saves a deletable dashboard through Grafana's API. |
| `grafana/dashboards/jmeter-live.json` | Defines the live Prometheus-backed JMeter dashboard. |
