# API Smoke Testing and Monitoring

This project uses Apache JMeter to make low-volume API checks against JSONPlaceholder and ReqRes, Prometheus to collect JMeter metrics, and Grafana to display the live metrics and per-run results.

The configured checks are unauthenticated `GET` requests to:

| API | Endpoint | Expected status |
| --- | --- | --- |
| JSONPlaceholder | `https://jsonplaceholder.typicode.com/posts` | `200` |
| ReqRes | `https://reqres.in/api/users?page=2` | `200` |

The smoke-test plan defaults to one virtual user and supports up to 100. It has twelve sampler entries: six GETs per endpoint per user. A 100-user run sends 1,200 requests total. It is not configured for sustained load testing. Check each API provider's terms before changing the test scope.

## Quick Start

Start the monitoring services:

```powershell
docker compose up -d
```

Run the API smoke test:

```powershell
docker compose run --build --rm jmeter
```

Open Grafana at [http://localhost:3001](http://localhost:3001), Prometheus at [http://localhost:9090](http://localhost:9090), or the [JMeter Live Metrics dashboard](http://localhost:3001/d/jmeter-live).

Each run saves a unique JMeter report under `jmeter/results/<run-id>/report/`, a JSON backup under `grafana/dashboards/`, and a Grafana dashboard in the `Performance` folder. Run dashboards are saved to Grafana itself, so you can delete them from Grafana's dashboard list. Deleting a dashboard does not delete its JMeter report or JSON backup. Existing run reports are not overwritten.

## Project Guides

- [PROJECT_GUIDE.md](PROJECT_GUIDE.md) covers the project configuration, metrics, troubleshooting, and how to add API checks.
- [TECHNICAL_WORKFLOW.md](TECHNICAL_WORKFLOW.md) describes the end-to-end execution and data flow.
- [performance-report.md](performance-report.md) describes the smoke-test scope and interpretation limits.

Historical reports and dashboards from earlier website tests are retained for reference and are not rewritten by the API smoke-test workflow.
