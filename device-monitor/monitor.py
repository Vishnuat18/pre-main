"""
Device health monitor.

Reads CPU, RAM, disk and temperature, then sends the values to the backend.

Install:
    pip install psutil requests

Run one time:
    python monitor.py --device-id 1

Run every 60 seconds:
    python monitor.py --device-id 1 --interval 60
"""

import argparse
import json
import platform
import time
from datetime import datetime

import psutil
import requests

DEFAULT_API = "http://localhost:8080/api"


def read_temperature():
    """Return the CPU temperature in Celsius, or None when the OS does not show it."""
    try:
        if hasattr(psutil, "sensors_temperatures"):
            sensors = psutil.sensors_temperatures()
            if sensors:
                for entries in sensors.values():
                    for entry in entries:
                        if entry.current:
                            return round(float(entry.current), 1)
    except Exception:
        pass
    return None


def collect():
    disk_root = "C:\\" if platform.system() == "Windows" else "/"
    return {
        "cpuUsage": round(psutil.cpu_percent(interval=1.0), 1),
        "ramUsage": round(psutil.virtual_memory().percent, 1),
        "diskUsage": round(psutil.disk_usage(disk_root).percent, 1),
        "temperature": read_temperature(),
    }


def send(api_url, device_id, values):
    url = f"{api_url.rstrip('/')}/devices/{device_id}/readings"
    response = requests.post(url, json=values, timeout=10)
    response.raise_for_status()
    return response.json()


def main():
    parser = argparse.ArgumentParser(description="Send device health readings to the backend")
    parser.add_argument("--device-id", type=int, required=True, help="Device id in the system")
    parser.add_argument("--api", default=DEFAULT_API, help="Backend API base URL")
    parser.add_argument("--interval", type=int, default=0, help="Seconds between readings, 0 = one time")
    parser.add_argument("--once", action="store_true", help="Send one reading and stop")
    args = parser.parse_args()

    while True:
        values = collect()
        try:
            result = send(args.api, args.device_id, values)
            print(f"[{datetime.now().strftime('%H:%M:%S')}] sent: {json.dumps(values)} -> reading #{result.get('id')}")
        except requests.RequestException as error:
            print(f"[{datetime.now().strftime('%H:%M:%S')}] error: {error}")

        if args.once or args.interval <= 0:
            break
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
