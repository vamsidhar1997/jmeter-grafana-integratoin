# API Smoke Test Plan

## Objective

Verify that two public sample API endpoints respond successfully and collect request-level timing, throughput, and error metrics using JMeter, Prometheus, and Grafana.

## Configured checks

| API | Method and endpoint | Authentication | Expected response |
| --- | --- | --- | --- |
| JSONPlaceholder | `GET /posts` | None | HTTP `200` |
| ReqRes | `GET /api/users?page=2` | None | HTTP `200` |

The API origins are configurable through `JSONPLACEHOLDER_URL` and `REQRES_URL`. The request paths and response assertions are defined in `jmeter/api-smoke-test.jmx`.

## Execution profile

- One to 100 virtual users, defaulting to one.
- Six sampler requests to each endpoint per user in a single iteration.
- HTTPS requests with a 10-second connect timeout and response timeout.
- Each request has an HTTP 200 response-code assertion.
- No request credentials are configured.

This is a bounded functional smoke test, not a sustained performance or capacity benchmark. The runner caps concurrency at 100; each user executes twelve sampler entries once. Do not raise the cap or add more sampler repetitions against shared public APIs without explicit permission from their operators.

## Metrics and results

JMeter records sample counts, response times, and failed assertions in the JTL and HTML report. Its Graphite Backend Listener sends interval metrics to the exporter; Prometheus stores the scraped series; Grafana displays live metrics and per-run trends.

The project does not collect API provider server-side CPU, memory, database, CDN, or network metrics. Response-time observations include the network path from the JMeter container and are not a substitute for provider-side telemetry.

## Interpreting outcomes

- A failed HTTP 200 assertion means the endpoint returned a different status or the request did not complete successfully.
- A timeout may indicate a network issue or a slow/unavailable endpoint; it does not identify which part of the end-to-end path caused it.
- Compare results only when the endpoint, request, network, and execution environment are consistent.
- JSONPlaceholder and ReqRes are shared external services; their availability, limits, and authentication requirements may change.
