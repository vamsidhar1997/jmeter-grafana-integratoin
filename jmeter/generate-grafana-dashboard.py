#!/usr/bin/env python3
import base64
import csv
import hashlib
import io
import json
import math
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


def format_number(value):
    return format(float(value), ".15g")


def format_run_timestamp(run_id):
    match = re.search(r"-users-(\d{8})-(\d{6})(?:-\d+)?$", run_id)
    if not match:
        return run_id

    timestamp = datetime.strptime("".join(match.groups()), "%Y%m%d%H%M%S")
    return timestamp.strftime("%Y-%m-%d %H:%M:%S UTC")


def parse_run_time(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def load_jtl_samples(jtl_path):
    with jtl_path.open("r", encoding="utf-8-sig", newline="") as jtl_file:
        reader = csv.DictReader(jtl_file)
        if not reader.fieldnames or not {"timeStamp", "elapsed"}.issubset(reader.fieldnames):
            raise ValueError("JTL must contain timeStamp and elapsed columns")

        samples = []
        for row in reader:
            if not row.get("timeStamp") or not row.get("elapsed"):
                continue
            timestamp_ms = int(row["timeStamp"])
            elapsed_ms = int(row["elapsed"])
            if elapsed_ms < 0:
                raise ValueError("JTL sample elapsed time cannot be negative")
            samples.append({
                "timestamp_ms": timestamp_ms,
                "elapsed_ms": elapsed_ms,
                "response_code": row.get("responseCode", ""),
                "response_message": row.get("responseMessage", ""),
                "label": row.get("label", ""),
                "thread_name": row.get("threadName", ""),
                "success": row.get("success", ""),
                "bytes": row.get("bytes", ""),
                "sent_bytes": row.get("sentBytes", ""),
                "active_threads": row.get("grpThreads", ""),
                "total_threads": row.get("allThreads", ""),
                "latency_ms": row.get("Latency", ""),
                "connect_ms": row.get("Connect", ""),
            })

    if not samples:
        raise ValueError("JTL contains no sample rows")
    return samples


def make_statistics_throughput_csv_content(statistics, start_ms, end_ms):
    if end_ms <= start_ms:
        raise ValueError("Run end time must be after run start time")

    throughput_rows = sorted(
        (
            (name, row["throughput"])
            for name, row in statistics.items()
            if name != "Total"
        ),
        key=lambda row: row[0],
    )
    if not throughput_rows:
        raise ValueError("JMeter report has no per-transaction throughput rows")

    timeline_duration_ms = max(end_ms - start_ms, len(throughput_rows))
    output = io.StringIO(newline="")
    writer = csv.writer(output)
    writer.writerow(["Time", "Transactions/sec"])
    for row_index, (_, throughput) in enumerate(throughput_rows):
        if (
            isinstance(throughput, bool)
            or not isinstance(throughput, (int, float))
            or not math.isfinite(float(throughput))
        ):
            raise ValueError("JMeter report contains an invalid throughput value")
        timestamp_ms = start_ms + round(
            (row_index + 0.5) * timeline_duration_ms / len(throughput_rows)
        )
        timestamp = datetime.fromtimestamp(
            timestamp_ms / 1000, timezone.utc
        ).isoformat(timespec="milliseconds").replace("+00:00", "Z")
        writer.writerow([timestamp, format_number(throughput)])
    return output.getvalue(), start_ms, start_ms + timeline_duration_ms


def make_stat_panel(panel_id, title, description, value, unit, legend, x, color):
    return {
        "datasource": {"type": "prometheus", "uid": "prometheus"},
        "description": description,
        "fieldConfig": {
            "defaults": {
                "color": {"mode": "thresholds"},
                "thresholds": {"mode": "absolute", "steps": [{"color": color, "value": None}]},
                "unit": unit,
            },
            "overrides": [],
        },
        "gridPos": {"h": 6, "w": 4, "x": x, "y": 0},
        "id": panel_id,
        "options": {
            "colorMode": "background",
            "graphMode": "area",
            "justifyMode": "center",
            "reduceOptions": {
                "calcs": ["lastNotNull"],
            },
            "textMode": "value_and_name",
        },
        "targets": [{
            "expr": "vector({})".format(format_number(value)),
            "legendFormat": legend,
            "refId": "A",
        }],
        "title": title,
        "type": "stat",
    }


def make_timeseries_panel(panel_id, title, unit, x, y, width, height, targets, description=""):
    return {
        "datasource": {"type": "prometheus", "uid": "prometheus"},
        "description": description,
        "fieldConfig": {
            "defaults": {"color": {"mode": "palette-classic"}, "unit": unit},
            "overrides": [],
        },
        "gridPos": {"h": height, "w": width, "x": x, "y": y},
        "id": panel_id,
        "options": {
            "legend": {"displayMode": "list", "placement": "bottom"},
            "tooltip": {"mode": "single", "sort": "none"},
        },
        "targets": targets,
        "title": title,
        "type": "timeseries",
    }


def publish_grafana_dashboard(dashboard, overwrite=False):
    grafana_url = os.environ.get("GRAFANA_URL", "http://grafana:3000").rstrip("/")
    username = os.environ.get("GRAFANA_USER", "admin")
    password = os.environ.get("GRAFANA_PASSWORD", "admin")
    credentials = base64.b64encode("{}:{}".format(username, password).encode("utf-8")).decode("ascii")
    payload = json.dumps({
        "dashboard": dashboard,
        "folderUid": "ag36seo524phca",
        "overwrite": overwrite,
    }).encode("utf-8")
    request = urllib.request.Request(
        grafana_url + "/api/dashboards/db",
        data=payload,
        headers={
            "Authorization": "Basic {}".format(credentials),
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        result = json.loads(response.read().decode("utf-8"))
    print("Saved deletable Grafana dashboard: {}".format(result["url"]))


def main():
    if len(sys.argv) not in (8, 9) or (len(sys.argv) == 9 and sys.argv[8] != "--overwrite"):
        raise SystemExit(
            "Usage: generate-grafana-dashboard.py statistics.json output.json threads run_id "
            "run_start_utc run_end_utc results.jtl [--overwrite]"
        )

    statistics_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])
    threads = int(sys.argv[3])
    run_id = sys.argv[4]
    run_start = parse_run_time(sys.argv[5])
    run_end = parse_run_time(sys.argv[6])
    jtl_path = Path(sys.argv[7])
    overwrite = len(sys.argv) == 9
    if run_end < run_start:
        raise ValueError("Run end time must be on or after run start time")

    statistics = json.loads(statistics_path.read_text(encoding="utf-8"))
    total = statistics["Total"]
    sample_count = int(total["sampleCount"])
    error_count = int(total["errorCount"])
    success_rate = (sample_count - error_count) / sample_count if sample_count else 0
    samples = load_jtl_samples(jtl_path)
    if len(samples) != sample_count:
        raise ValueError(
            "JTL sample count ({}) does not match report sample count ({})".format(
                len(samples), sample_count
            )
        )

    run_start_ms = min(sample["timestamp_ms"] for sample in samples)
    run_end_ms = max(
        sample["timestamp_ms"] + sample["elapsed_ms"] for sample in samples
    )
    run_duration = (run_end_ms - run_start_ms) / 1000
    if run_duration <= 0:
        raise ValueError("JTL sample duration must be greater than zero")
    jtl_throughput = sample_count / run_duration
    if not math.isclose(jtl_throughput, float(total["throughput"]), rel_tol=0.01):
        raise ValueError(
            "JTL throughput ({:.6f}) does not match report throughput ({:.6f})".format(
                jtl_throughput, float(total["throughput"])
            )
        )
    throughput_csv, chart_start_ms, chart_end_ms = (
        make_statistics_throughput_csv_content(
            statistics, run_start_ms, run_end_ms
        )
    )
    run_start_ms = min(run_start_ms, chart_start_ms)
    run_end_ms = max(run_end_ms, chart_end_ms)

    card_specs = [
        ("Virtual Users", "Configured JMeter thread count.", threads, "short", "Concurrent users", "blue"),
        ("JMeter Samples", "Total samples reported by JMeter.", sample_count, "short", "Samples", "green"),
        ("Success Rate", "Successful samples divided by total samples.", success_rate, "percentunit", "Success rate", "green"),
        ("Throughput", "Average requests per second reported by JMeter.", total["throughput"], "reqps", "Throughput", "green"),
        ("Average Response Time", "Mean response time across all samples.", total["meanResTime"], "ms", "Average", "green"),
    ]
    panels = [
        make_stat_panel(
            panel_id,
            title,
            description,
            value,
            unit,
            legend,
            (panel_id - 1) * 4,
            color,
        )
        for panel_id, (title, description, value, unit, legend, color) in enumerate(card_specs, start=1)
    ]
    throughput_panel = make_timeseries_panel(
        7,
        "Transactions Per Second",
        "short",
        12,
        6,
        12,
        8,
        [{
            "csvContent": throughput_csv,
            "refId": "A",
            "scenarioId": "csv_content",
        }],
        "Each per-transaction row in statistics.json is plotted once using its Throughput value; the Total summary row is excluded. X positions follow row order and are spread across the run duration.",
    )
    throughput_panel["datasource"] = {
        "type": "grafana-testdata-datasource",
        "uid": "jmeter-samples",
    }
    throughput_panel["fieldConfig"]["defaults"]["custom"] = {
        "axisLabel": "Transactions/sec",
        "drawStyle": "line",
        "lineInterpolation": "linear",
        "lineWidth": 2,
        "pointSize": 5,
        "showPoints": "always",
        "spanNulls": True,
    }
    throughput_panel["maxDataPoints"] = 10000
    throughput_panel["options"]["legend"]["showLegend"] = False

    panels.extend([
        make_timeseries_panel(
            6,
            "{}-User Response Time Trend".format(threads),
            "ms",
            0,
            6,
            12,
            8,
            [
                {
                    "expr": 'jmeter_sampler_response_time_ms{sampler="all"}',
                    "legendFormat": "Mean latency",
                    "refId": "A",
                },
                {
                    "expr": 'jmeter_sampler_response_time_p95_ms{sampler="all"}',
                    "legendFormat": "p95 latency",
                    "refId": "B",
                },
                {
                    "expr": 'jmeter_sampler_response_time_p99_ms{sampler="all"}',
                    "legendFormat": "p99 latency",
                    "refId": "C",
                },
            ],
            "Aggregate per-interval response-time samples stored by Prometheus for this run.",
        ),
        throughput_panel,
        {
            "datasource": {"type": "prometheus", "uid": "prometheus"},
            "description": "Failed JMeter samples.",
            "fieldConfig": {
                "defaults": {
                    "color": {"mode": "thresholds"},
                    "thresholds": {
                        "mode": "absolute",
                        "steps": [{"color": "green", "value": None}, {"color": "red", "value": 1}],
                    },
                    "unit": "short",
                },
                "overrides": [],
            },
            "gridPos": {"h": 8, "w": 12, "x": 0, "y": 14},
            "id": 8,
            "options": {
                "colorMode": "background",
                "graphMode": "area",
                "justifyMode": "center",
                "reduceOptions": {"calcs": ["lastNotNull"]},
                "textMode": "value_and_name",
            },
            "targets": [{"expr": "vector({})".format(error_count), "legendFormat": "Errors", "refId": "A"}],
            "title": "Error Count",
            "type": "stat",
        },
        make_timeseries_panel(
            9,
            "Prometheus Memory Usage",
            "bytes",
            12,
            14,
            12,
            8,
            [{
                "expr": "process_resident_memory_bytes",
                "legendFormat": "Prometheus resident memory",
                "refId": "A",
            }],
            "Prometheus process memory sampled during this run; this is not QA server memory.",
        ),
    ])

    dashboard_uid = "jm-" + hashlib.sha256(run_id.encode("utf-8")).hexdigest()[:24]
    dashboard = {
        "annotations": {"list": []},
        "description": (
            "JMeter performance summary for run {}. Summary values are fixed from statistics.json; "
            "transactions-per-second points represent each per-transaction statistics row, while response-time "
            "and Prometheus memory panels use samples from this run's time window."
        ).format(run_id),
        "editable": True,
        "graphTooltip": 0,
        "id": None,
        "links": [],
        "panels": panels,
        "refresh": "",
        "schemaVersion": 39,
        "tags": ["performance", "jmeter", "{}-users".format(threads), "snapshot"],
        "templating": {"list": []},
        "time": {
            "from": datetime.fromtimestamp(run_start_ms / 1000, timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
            "to": datetime.fromtimestamp(run_end_ms / 1000, timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
        },
        "timezone": "browser",
        "title": "API Smoke Test Summary - {} Users - {}".format(
            threads, format_run_timestamp(run_id)
        ),
        "uid": dashboard_uid,
        "version": 1,
        "weekStart": "",
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    if output_path.exists() and not overwrite:
        raise FileExistsError("Refusing to overwrite dashboard: {}".format(output_path))

    with output_path.open("w" if overwrite else "x", encoding="utf-8") as dashboard_file:
        json.dump(dashboard, dashboard_file, indent=2)
        dashboard_file.write("\n")

    print("Saved dashboard backup: {}".format(output_path))
    publish_grafana_dashboard(dashboard, overwrite=overwrite)


if __name__ == "__main__":
    main()
